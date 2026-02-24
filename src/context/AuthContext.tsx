import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, orderBy, serverTimestamp, addDoc, arrayUnion, arrayRemove, increment, where, deleteDoc, writeBatch, getDocsFromServer, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject, uploadBytesResumable } from 'firebase/storage';
import { app, auth, db, storage } from '../lib/firebase';
import { showSuccess, showError } from '../utils/toast';
import { getFunctions, httpsCallable, HttpsCallableResult } from 'firebase/functions';
import { getMessaging, getToken, onMessage, deleteToken } from 'firebase/messaging';
import { runTransaction, FirebaseError } from 'firebase/firestore';
import { normalizeTimestamp } from '../utils/dateUtils';
import { CompanyFolder, FolderPath, CompanyFile } from '../types/companyFiles';
import { compressProfileImage } from '../utils/imageCompression';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  department: string | null;
  position: string | null;
  admissionDate: string | null;
  birthday: string | null;
  behavioralProfile: string | null;
  teamsEmail: string | null;
  photoURL: string | null;
  onboarded: boolean;
  managerUid?: string | null;
  twoFactorEnabled?: boolean;
  sessionTimeoutMinutes?: number;
  emailNotificationsEnabled?: boolean;
  pushNotificationsEnabled?: boolean;
  messagingToken?: string | null;
  role: string;
  aboutMe: string | null;
  storagePath?: string | null; // NOVO: Caminho no Storage para a foto de perfil
  hierarchyLevel?: number | null; // NOVO: Nível hierárquico no organograma (1=C-Level, 2=Gerente, etc)
  orgLevel?: string | null; // NOVO: Nível hierárquico para posicionamento no organograma (ex: "Diretor(a)", "Coordenador(a)")
  // SECURITY FIX: Privacy settings
  hideEmail?: boolean; // NOVO: Ocultar email do diretório público
  hideBirthday?: boolean; // NOVO: Ocultar aniversário do diretório público
}

// SECURITY FIX: Public user profile interface (sanitized version)
// This interface contains only fields that are safe to expose to all authenticated users
export interface PublicUserProfile {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  email?: string | null; // Only if hideEmail is false
  birthday?: string | null; // MM-DD format only, omitted if hideBirthday is true
  department: string | null;
  position: string | null;
  role: string;
  managerUid?: string | null;
  aboutMe: string | null;
  hierarchyLevel?: number | null;
  orgLevel?: string | null;
  onboarded: boolean;
}

export type ReactionType = 'like' | 'clap' | 'love' | 'idea' | 'laugh';

export interface Post {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  authorPosition: string | null; // Adicionado para resolver o erro de TypeScript
  content: string;
  timestamp: number;
  imageUrl?: string | null;
  documentUrl?: string | null;
  fileName?: string | null;
  likeCount: number;
  commentCount: number;
  reactions: Record<ReactionType, number>;
  userReactions?: Record<string, ReactionType>; // NOVO: Mapa de userId -> reactionType
  editedAt?: number;
  storagePath?: string | null; // NOVO: Caminho no Storage para o arquivo principal do post
}

export interface Comment {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  content: string;
  timestamp: number;
  likeCount?: number; // New
  parentId?: string; // New
  replyToAuthorName?: string; // New
  fileStoragePath?: string | null; // NOVO: Caminho no Storage para o arquivo anexado ao comentário
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string | null;
  location?: string | null;
  type: 'event' | 'holiday';
  createdBy: string;
  createdAt: number;
  imageUrl?: string | null;
  eventImageStoragePath?: string | null; // NOVO: Caminho no Storage para a imagem do conteúdo do evento
  bannerImageUrl?: string | null;
  bannerImageStoragePath?: string | null; // NOVO: Caminho no Storage para a imagem do banner do evento
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  bannerButtonText?: string | null;
  bannerButtonLink?: string | null;
  bannerHeight?: number | null;
}

interface BannerConfig {
  imageUrl: string | null;
  title: string | null;
  subtitle: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  bannerHeight: number | null;
  bannerImageStoragePath?: string | null; // NOVO: Caminho no Storage para a imagem do banner
}

export interface ScheduledBanner {
  id: string;
  bannerConfig: {
    imageUrl: string | null;
    title: string | null;
    subtitle: string | null;
    buttonText: string | null;
    buttonLink: string | null;
    bannerHeight: number | null;
    bannerImageStoragePath?: string | null; // NOVO: Caminho no Storage para a imagem do banner agendado
  };
  scheduledAt: number;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  createdByUid: string;
  createdByName: string;
  createdAt: number;
  originalImageStoragePath?: string | null; // Caminho da imagem no Storage, se for nova
}

interface HRRequest {
  id: string;
  requesterUid: string;
  requesterName: string;
  requesterEmail: string;
  type: 'overtime' | 'vacation';
  status: 'pending' | 'approved' | 'rejected' | 'feedback_required';
  details: {
    date?: string;
    hours?: number;
    startDate?: string;
    endDate?: string;
    reason: string;
  };
  managerUid: string | null;
  managerFeedback?: string | null;
  createdAt: number;
}

interface HRRequestReply {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  content: string;
  fileUrl?: string | null;
  fileName?: string | null;
  timestamp: number;
  fileStoragePath?: string | null; // NOVO: Caminho no Storage para o arquivo anexado à resposta
}

export interface Notification {
  id: string;
  recipientUid: string;
  type: 'hr_request' | 'post_comment' | 'event_reminder' | 'general' | 'post_reaction' | 'comment_reaction' | 'new_report' | 'new_comment_report' | 'new_announcement' | 'role_change';
  message: string;
  link?: string;
  read: boolean;
  timestamp: number;
}

export interface PrivateFile {
  id: string;
  userId: string;
  fileName: string;
  fileUrl?: string; // SECURITY FIX: Optional - generated on-demand, not stored
  fileSize: number;
  uploadedAt: number;
  fileType: string;
  storagePath: string; // NOVO: Caminho no Storage
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorUid: string;
  authorName: string;
  createdAt: number;
  bannerImageUrl?: string | null;
  bannerImageStoragePath?: string | null; // NOVO: Caminho no Storage para a imagem de banner do comunicado
  documentUrl?: string | null;
  documentStoragePath?: string | null;    // NOVO: Caminho no Storage para o arquivo anexado ao comunicado
  fileName?: string | null;
  editedAt?: number;
}

interface UserDevice {
  id: string;
  userId: string;
  deviceName: string;
  userAgent: string;
  ipAddress: string;
  lastLogin: number;
  isTrusted: boolean;
}

export interface Report {
  id: string;
  type: 'post' | 'comment';
  itemId: string;
  itemAuthorUid: string;
  itemAuthorName: string;
  itemContentSnapshot: string;
  reporterUid: string;
  reporterName: string;
  reporterEmail: string;
  reason: string;
  additionalInfo?: string;
  timestamp: number;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  postId?: string;
}

interface CloudFunctionSuccessResponse {
  success: boolean;
  message: string;
}

interface Verify2FACodeResponse {
  isValid: boolean;
  message: string;
}

interface AssignRemoveTeamData {
  userUid: string;
  managerUid: string;
}

interface DeleteFileData {
  fileId: string;
}

interface UploadFileData {
  fileName: string;
  fileType: string;
  base64: string;
}

interface AuthContextType {
  currentUser: User | null;
  userRole: string | null;
  userProfile: UserProfile | null;
  loadingAuth: boolean;
  is2FAVerified: boolean;
  set2FAVerified: (verified: boolean) => void;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  uploadProfilePicture: (file: File, targetUid?: string) => Promise<void>;
  deleteProfilePicture: (uid: string, storagePath?: string | null) => Promise<void>; // NOVO
  getAllUserProfiles: () => Promise<PublicUserProfile[]>; // SECURITY FIX: Returns sanitized profiles
  updateAnyUserProfile: (uid: string, data: Partial<UserProfile>) => Promise<void>;
  updateUserRole: (uid: string, role: string) => Promise<void>;
  updateUserManager: (uid: string, newManagerUid: string | null) => Promise<void>;
  deleteUserProfile: (uid: string) => Promise<void>;
  createPost: (content: string, file?: File | null, fileType?: 'image' | 'document' | null, onProgress?: (progress: number) => void) => Promise<Post>;
  getPosts: () => Promise<Post[]>;
  getPostById: (postId: string) => Promise<Post | null>;
  subscribeToPosts: (callback: (posts: Post[]) => void) => () => void;
  deletePost: (postId: string, imageUrl?: string | null, documentUrl?: string | null) => Promise<void>;
  updatePost: (
    postId: string,
    updatedContent: string,
    newFile?: File | null,
    newFileType?: 'image' | 'document' | null,
    removeExistingImage?: boolean,
    removeExistingDocument?: boolean,
    onProgress?: (progress: number) => void
  ) => Promise<void>;
  reportPost: (
    postId: string,
    reason: string,
    additionalInfo?: string
  ) => Promise<void>;
  reportComment: (
    postId: string,
    commentId: string,
    reason: string,
    additionalInfo?: string
  ) => Promise<void>;
  getReports: () => Promise<Report[]>;
  updateReportStatus: (reportId: string, status: Report['status']) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  toggleReaction: (postId: string, reactionType: ReactionType) => Promise<{ newLikeCount: number; newReactions: Record<ReactionType, number>; userReaction: ReactionType | null }>;
  getUserReaction: (postId: string, userId: string) => Promise<ReactionType | null>;
  getUsersForReaction: (postId: string, reactionType: ReactionType) => Promise<UserProfile[]>;
  addCommentToPost: (postId: string, content: string, parentId?: string, replyToAuthorName?: string) => Promise<{ newComment: Comment; newCommentCount: number }>;
  getCommentsForPost: (postId: string) => Promise<Comment[]>;
  deleteComment: (postId: string, commentId: string) => Promise<{ deletedCommentId: string; newCommentCount: number }>;
  toggleCommentReaction: (postId: string, commentId: string) => Promise<{ newLikeCount: number; userReaction: 'heart' | null }>;
  getCommentReaction: (postId: string, commentId: string, userId: string) => Promise<'heart' | null>;
  createEvent: (eventData: Omit<Event, 'id' | 'createdBy' | 'createdAt'>, eventImageFile?: File | null, bannerImageFile?: File | null) => Promise<void>;
  updateEvent: (eventId: string, eventData: Partial<Omit<Event, 'id' | 'createdBy' | 'createdAt'>>, eventImageFile?: File | null, bannerImageFile?: File | null, removeEventImage?: boolean, removeBannerImage?: boolean) => Promise<void>;
  getEvents: () => Promise<Event[]>;
  getEventById: (id: string) => Promise<Event | null>;
  deleteEvent: (id: string) => Promise<void>;
  saveBannerConfig: (data: {
    title: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
    bannerHeight: number | null;
    file?: File | null;
    removeExistingImage?: boolean;
  }) => Promise<void>;
  getBannerConfig: () => Promise<BannerConfig | null>;
  deleteBannerImage: () => Promise<void>;
  getUserDisplayName: (uid: string) => Promise<string | null>;
  submitOvertimeRequest: (data: { date: string; hours: number; reason: string }) => Promise<void>;
  submitVacationRequest: (data: { startDate: string; endDate: string; reason: string }) => Promise<void>;
  getManagers: () => Promise<PublicUserProfile[]>; // SECURITY FIX: Returns sanitized profiles
  createInAppNotification: (recipientUid: string, type: Notification['type'], message: string, link?: string) => Promise<void>;
  getUsersByRole: (role: string) => Promise<PublicUserProfile[]>; // SECURITY FIX: Returns sanitized profiles
  send2FACodeEmail: () => Promise<void>; // SECURE: No parameters - fetches from Firestore
  verify2FACode: (code: string) => Promise<boolean>; // SECURE: Only code parameter
  logout: () => Promise<void>; // SECURITY FIX: Logout with 2FA claim cleanup
  sendTestEmail: () => Promise<void>; // SECURE: No parameters - fetches from Firestore
  uploadPrivateFile: (file: File, onProgress?: (progress: number) => void) => Promise<void>;
  getPrivateFiles: (uid?: string) => Promise<PrivateFile[]>;
  getPrivateFileUrl: (fileId: string) => Promise<string>; // SECURITY FIX: Generate temporary URL
  deletePrivateFile: (fileId: string) => Promise<void>;
  createAnnouncement: (title: string, content: string, bannerImageFile?: File | null, documentFile?: File | null) => Promise<void>;
  getAnnouncements: () => Promise<Announcement[]>;
  updateAnnouncement: (announcementId: string, updatedData: Partial<Omit<Announcement, 'id' | 'authorUid' | 'authorName' | 'createdAt'>>, newBannerImageFile?: File | null, newDocumentFile?: File | null, removeExistingBannerImage?: boolean, removeExistingDocument?: boolean) => Promise<void>;
  deleteAnnouncement: (announcementId: string) => Promise<void>;
  uploadCompanyFile: (file: File, folderId: string | null, onProgress?: (progress: number) => void) => Promise<void>;
  getCompanyFiles: (folderId: string | null) => Promise<CompanyFile[]>;
  getCompanyFileUrl: (fileId: string) => Promise<string>; // SECURITY FIX: Generate secure URL for company file
  deleteCompanyFile: (fileId: string) => Promise<void>;
  createFolder: (name: string, parentId: string | null, isPrivate?: boolean, authorizedUsers?: string[]) => Promise<string>;
  renameFolder: (folderId: string, newName: string) => Promise<void>;
  updateFolderPermissions: (folderId: string, isPrivate: boolean, authorizedUsers: string[]) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolders: (parentId: string | null) => Promise<CompanyFolder[]>;
  getFolderPath: (folderId: string | null) => Promise<FolderPath[]>;
  addDevice: (userId: string, isTrusted: boolean) => Promise<void>;
  getDevices: (userId: string) => Promise<UserDevice[]>;
  removeDevice: (deviceId: string) => Promise<void>;
  triggerImageCompression: () => Promise<void>;
  getUserProfileByUid: (uid: string) => Promise<UserProfile | null>;
  getHRRequestsForUser: (uid: string) => Promise<HRRequest[]>;
  getHRRequestsForManager: (managerUid: string) => Promise<HRRequest[]>;
  getAllHRRequests: () => Promise<HRRequest[]>;
  updateHRRequestStatus: (requestId: string, status: HRRequest['status'], managerFeedback?: string) => Promise<void>;
  addReplyToHRRequest: (requestId: string, content: string, file?: File | null) => Promise<void>;
  getRepliesForHRRequest: (requestId: string) => Promise<HRRequestReply[]>;
  requestNotificationPermissionAndGetToken: () => Promise<string | null>;
  deleteMessagingToken: () => Promise<void>;
  sendPushNotification: (type: string, recipientUid: string, contextId?: string) => Promise<void>; // SECURE: Uses templates
  getNotificationsForUser: (uid: string) => Promise<Notification[]>;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  getUnreadNotificationsCount: (uid: string) => Promise<number>;
  markAllNotificationsAsRead: (uid: string) => Promise<void>;
  forceTokenRefreshAndLogClaims: () => Promise<void>;
  testNotificationSystem: () => Promise<void>;
  testSocialFeedPermissions: () => Promise<void>;
  testUserPermissions: () => Promise<void>;
  migratePosts: () => Promise<void>;
  assignUserToMyTeam: (userUid: string, managerUid: string) => Promise<void>;
  removeUserFromMyTeam: (userUid: string, managerUid: string) => Promise<void>;
  isUserAncestor: (potentialAncestorUid: string, potentialDescendantUid: string, allUsers: UserProfile[]) => boolean;
  scheduleBannerChange: (
    bannerData: Omit<ScheduledBanner['bannerConfig'], 'imageUrl'> & { file?: File | null },
    scheduledAt: number,
    currentBannerImageUrl?: string | null,
  ) => Promise<void>;
  getScheduledBannerChanges: () => Promise<ScheduledBanner[]>;
  cancelScheduledBannerChange: (scheduledBannerId: string) => Promise<void>;
  // Scheduled Posts
  createScheduledPost: (content: string, scheduledDate: number, file?: File | null, fileType?: 'image' | 'document' | null) => Promise<void>;
  getScheduledPosts: () => Promise<any[]>;
  cancelScheduledPost: (postId: string) => Promise<void>;
  checkAndCreateBirthdayPosts: () => Promise<number>;
  publishScheduledPosts: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const getDeviceId = () => {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [is2FAVerified, set2FAVerified] = useState(false);

  // Região explícita (us-central1) - evita problemas de CORS e conectividade
  const functions = getFunctions(app, 'us-central1');
  const sendHRRequestEmailCallable = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'sendHRRequestEmail');
  const callSend2FACodeEmail = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'send2FACodeEmail');
  const callVerify2FACode = httpsCallable<any, Verify2FACodeResponse>(functions, 'verify2FACode');
  const callSendTestEmail = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'sendTestEmail');
  const callTriggerImageCompression = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'triggerImageCompression');
  const sendHRRequestStatusEmailCallable = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'sendHRRequestStatusEmail');
  const callSendPushNotification = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'sendPushNotification');
  const callCreateInAppNotificationSecure = httpsCallable<any, CloudFunctionSuccessResponse>(functions, 'createInAppNotificationSecure');
  const callAssignUserToManagerTeam = httpsCallable<AssignRemoveTeamData, CloudFunctionSuccessResponse>(functions, 'assignUserToManagerTeam');
  const callRemoveUserFromManagerTeam = httpsCallable<AssignRemoveTeamData, CloudFunctionSuccessResponse>(functions, 'removeUserFromManagerTeam');
  const callDeletePrivateFile = httpsCallable<DeleteFileData, CloudFunctionSuccessResponse>(functions, 'deletePrivateFileCallable');
  const callDeleteCompanyFile = httpsCallable<DeleteFileData, CloudFunctionSuccessResponse>(functions, 'deleteCompanyFileCallable');
  const callGetCompanyFoldersSecure = httpsCallable<{ parentId: string | null }, any[]>(functions, 'getCompanyFoldersSecure');
  const callGetCompanyFilesSecure = httpsCallable<{ folderId: string | null }, any[]>(functions, 'getCompanyFilesSecure');

  // --- NEW CALLABLE FUNCTIONS FOR SECURE DATA RETRIEVAL (Issue 2) ---
  const callGetAllPublicUserProfiles = httpsCallable<void, UserProfile[]>(functions, 'getAllPublicUserProfilesCallable');
  const callGetManagers = httpsCallable<void, UserProfile[]>(functions, 'getManagersCallable');
  const callGetUsersByRole = httpsCallable<{ role: string }, UserProfile[]>(functions, 'getUsersByRoleCallable');
  const callGetUsersForReaction = httpsCallable<{ postId: string, reactionType: string }, UserProfile[]>(functions, 'getUsersForReactionCallable');
  // --- END NEW CALLABLE FUNCTIONS FOR SECURE DATA RETRIEVAL ---

  // --- NEW CALLABLE FUNCTION FOR PRIVATE FILE UPLOAD (Issue 4) ---
  const callUploadPrivateFile = httpsCallable<UploadFileData, CloudFunctionSuccessResponse>(functions, 'uploadPrivateFileCallable');
  // --- END NEW CALLABLE FUNCTION FOR PRIVATE FILE UPLOAD ---

  // --- NEW CALLABLE FUNCTION FOR FORCE UPDATE CUSTOM CLAIM ---
  const callForceUpdateCustomClaim = httpsCallable<void, { success: boolean; message: string; role: string }>(functions, 'forceUpdateCustomClaim');
  const callPublishScheduledPosts = httpsCallable<void, { success: boolean; message: string; publishedCount: number }>(functions, 'publishScheduledPostsCallable');
  // --- END NEW CALLABLE FUNCTION FOR FORCE UPDATE CUSTOM CLAIM ---

  // --- SECURITY FIX: PRIVILEGE ESCALATION PREVENTION ---
  const callUpdateUserRoleSecure = httpsCallable<{ targetUid: string; newRole: string }, CloudFunctionSuccessResponse>(functions, 'updateUserRoleSecure');
  const callUpdateUserManagerSecure = httpsCallable<{ targetUid: string; newManagerUid: string | null }, CloudFunctionSuccessResponse>(functions, 'updateUserManagerSecure');
  // --- END SECURITY FIX ---

  // --- SECURITY FIX: IDOR PREVENTION FOR PRIVATE FILES ---
  const callGetPrivateFiles = httpsCallable<{ targetUid?: string }, PrivateFile[]>(functions, 'getPrivateFilesCallable');
  // --- END SECURITY FIX ---

  // --- SECURITY FIX: PRIVATE FILE URL GENERATION ---
  const callGetPrivateFileUrl = httpsCallable<{ fileId: string }, { url: string }>(functions, 'getPrivateFileUrlCallable');
  // --- END SECURITY FIX ---

  // --- SECURITY FIX: BYPASSABLE 2FA - SERVER-SIDE VALIDATION ---
  const callVerify2FACodeSecure = httpsCallable<{ code: string }, { isValid: boolean; message: string; requiresTokenRefresh?: boolean }>(functions, 'verify2FACodeSecure');
  const callClear2FAVerifiedClaim = httpsCallable<void, { success: boolean; message: string }>(functions, 'clear2FAVerifiedClaim');
  // --- END SECURITY FIX ---

  // --- SECURITY FIX: COMPANY FILE URL GENERATION ---
  const callGetCompanyFileUrl = httpsCallable<{ fileId: string }, { url: string }>(functions, 'getCompanyFileUrlSecure');
  // --- END SECURITY FIX ---

  const addDevice = async (userId: string, isTrusted: boolean) => {
    const deviceId = getDeviceId();
    const deviceRef = doc(db, "userDevices", deviceId);
    
    const userAgent = navigator.userAgent;
    let deviceName = "Dispositivo Desconhecido";

    if (userAgent.includes("Windows")) {
      deviceName = "Windows PC";
    } else if (userAgent.includes("Mac")) {
      deviceName = "Mac";
    } else if (userAgent.includes("Linux")) {
      deviceName = "Linux PC";
    } else if (userAgent.includes("Android")) {
      deviceName = "Android Phone";
    } else if (userAgent.includes("iPhone")) {
      deviceName = "iPhone";
    } else if (userAgent.includes("iPad")) {
      deviceName = "iPad";
    } else if (userAgent.includes("CrOS")) {
      deviceName = "Chromebook";
    }

    if (userAgent.includes("Chrome") && !userAgent.includes("Chromium")) {
      deviceName += " (Chrome)";
    } else if (userAgent.includes("Firefox")) {
      deviceName += " (Firefox)";
      } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
      deviceName += " (Safari)";
    } else if (userAgent.includes("Edge")) {
      deviceName += " (Edge)";
    }

    const ipAddress = "N/A";

    console.log("AuthContext: Attempting to add/update device for user:", userId);
    console.log("AuthContext: Device ID:", deviceId);
    console.log("AuthContext: Device Name:", deviceName);
    console.log("AuthContext: User Agent:", userAgent);
    console.log("AuthContext: Is Trusted:", isTrusted);

    try {
      await setDoc(deviceRef, {
        userId,
        deviceId,
        deviceName,
        userAgent,
        ipAddress,
        lastLogin: Date.now(),
        isTrusted,
      }, { merge: true });
      console.log("AuthContext: Dispositivo registrado/atualizado com sucesso:", deviceName);
    } catch (error) {
      console.error("AuthContext: Erro ao registrar dispositivo:", error);
      showError("Erro ao registrar dispositivo. Por favor, tente novamente.");
    }
  };

  const getDevices = async (userId: string): Promise<UserDevice[]> => {
    try {
      const q = query(collection(db, "userDevices"), where("userId", "==", userId), orderBy("lastLogin", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserDevice));
    } catch (error) {
      console.error("Erro ao buscar dispositivos:", error);
      throw error;
    }
  };

  const removeDevice = async (deviceId: string) => {
    if (!currentUser) {
      showError("Você precisa estar logado para remover dispositivos.");
      return;
    }
    try {
      const deviceRef = doc(db, "userDevices", deviceId);
      const deviceSnap = await getDoc(deviceRef);

      if (!deviceSnap.exists()) {
        showError("Dispositivo não encontrado.");
        throw new Error("Dispositivo não encontrado.");
      }
      const deviceData = deviceSnap.data();
      if (deviceData?.userId !== currentUser.uid) {
        showError("Permissão negada. Você não pode remover o dispositivo de outro usuário.");
        throw new Error("Permissão negada.");
      }

      await deleteDoc(deviceRef);
      showSuccess("Dispositivo removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover dispositivo:", error);
      showError("Falha ao remover dispositivo.");
      throw error;
    }
  };

  const requestNotificationPermissionAndGetToken = async (): Promise<string | null> => {
    if (!currentUser) {
      console.warn("FCM: Usuário não autenticado. Não é possível obter o token de notificação.");
      return null;
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      console.warn("FCM: Notificações ou Service Worker não suportados neste navegador.");
      showError("Notificações push não são suportadas neste navegador.");
      return null;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        console.log("FCM: Permissão de notificação concedida.");
        const messaging = getMessaging();
        const currentToken = await getToken(messaging, { vapidKey: import.meta.env.VITE_VAPID_KEY }); 
        return currentToken;
      } else {
        console.warn("FCM: Permissão de notificação negada.");
        showError("Permissão de notificação negada. As notificações push não funcionarão.");
        return null;
      }
    } catch (error) {
      console.error("FCM: Erro ao obter token de notificação:", error);
      showError("Erro ao obter token de notificação. Verifique as configurações do navegador.");
      return null;
    }
  };

  const deleteMessagingToken = async () => {
    if (!currentUser?.uid || !userProfile?.messagingToken) {
      console.warn("FCM: Não há token para remover ou usuário não autenticado.");
      return;
    }
    try {
      const messaging = getMessaging();
      await deleteToken(messaging); 
      await updateUserProfile({ messagingToken: null });
      showSuccess("Token de notificação removido com sucesso.");
    } catch (error) {
      console.error("FCM: Erro ao remover token de notificação:", error);
      showError("Falha ao remover token de notificação.");
    }
  };

  // SECURE: Refactored to use notification types and templates
  const sendPushNotification = async (type: string, recipientUid: string, contextId?: string) => {
    try {
      const result = await callSendPushNotification({ type, recipientUid, contextId });
      if (!result.data.success) {
        console.error("FCM: Erro da Cloud Function ao enviar notificação push:", result.data.message);
      }
    } catch (error) {
      console.error("FCM: Erro ao chamar Cloud Function sendPushNotification:", error);
    }
  };

  const migratePosts = async () => {
    if (!currentUser || userRole !== "admin") {
      showError("Apenas administradores podem executar a migração.");
      return;
    }

    try {
      console.log("migratePosts: Iniciando migração de posts");
      
      // Busca todos os posts
      const postsQuery = query(collection(db, "posts"));
      const postsSnapshot = await getDocs(postsQuery);
      
      console.log("migratePosts: Posts encontrados:", postsSnapshot.size);
      
      let migratedCount = 0;
      
      for (const postDoc of postsSnapshot.docs) {
        const postData = postDoc.data();
        
        // Verifica se já tem o campo userReactions
        if (postData.userReactions) {
          console.log("migratePosts: Post já migrado:", postDoc.id);
          continue;
        }
        
        console.log("migratePosts: Migrando post:", postDoc.id);
        
        // Busca reações da subcoleção
        const reactionsQuery = query(collection(db, "posts", postDoc.id, "reactions"));
        const reactionsSnapshot = await getDocs(reactionsQuery);
        
        const userReactions: Record<string, ReactionType> = {};
        
        reactionsSnapshot.docs.forEach(reactionDoc => {
          const reactionData = reactionDoc.data();
          userReactions[reactionDoc.id] = reactionData.reactionType;
        });
        
        // Atualiza o post com o campo userReactions
        await updateDoc(doc(db, "posts", postDoc.id), {
          userReactions: userReactions
        });
        
        migratedCount++;
        console.log("migratePosts: Post migrado:", postDoc.id, "Reações:", Object.keys(userReactions).length);
      }
      
      showSuccess(`Migração concluída! ${migratedCount} posts migrados.`);
      console.log("migratePosts: Migração concluída:", migratedCount, "posts migrados");
    } catch (error) {
      console.error("Erro na migração de posts:", error);
      showError("Erro na migração de posts.");
    }
  };

  const testSocialFeedPermissions = async () => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para testar permissões.");
      return;
    }

    try {
      console.log("testSocialFeedPermissions: Iniciando teste de permissões do feed social");
      console.log("testSocialFeedPermissions: Usuário:", currentUser.uid, "Papel:", userRole, "Email:", currentUser.email);
      
      // Força atualização do token
      const tokenResult = await currentUser.getIdTokenResult(true);
      console.log("testSocialFeedPermissions: Token atualizado, claims:", tokenResult.claims);
      
      // Teste 1: Criar um post de teste
      console.log("testSocialFeedPermissions: Teste 1 - Criando post de teste");
      const testPost = await createPost(`Teste de permissões - ${new Date().toLocaleTimeString()}`);
      console.log("testSocialFeedPermissions: Post criado com sucesso:", testPost.id);
      
      // Aguarda um pouco para garantir que o post foi criado
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Teste 2: Reagir ao post
      console.log("testSocialFeedPermissions: Teste 2 - Reagindo ao post");
      const reactionResult = await toggleReaction(testPost.id, 'like');
      console.log("testSocialFeedPermissions: Reação adicionada:", reactionResult);
      
      // Teste 3: Verificar se a reação foi salva
      console.log("testSocialFeedPermissions: Teste 3 - Verificando reação salva");
      const savedReaction = await getUserReaction(testPost.id, currentUser.uid);
      console.log("testSocialFeedPermissions: Reação salva:", savedReaction);
      
      // Teste 4: Comentar no post
      console.log("testSocialFeedPermissions: Teste 4 - Comentando no post");
      const commentResult = await addCommentToPost(testPost.id, "Comentário de teste");
      console.log("testSocialFeedPermissions: Comentário adicionado:", commentResult);
      
      // Teste 5: Remover a reação
      console.log("testSocialFeedPermissions: Teste 5 - Removendo reação");
      const removeReactionResult = await toggleReaction(testPost.id, 'like');
      console.log("testSocialFeedPermissions: Reação removida:", removeReactionResult);
      
      // Teste 6: Excluir o post de teste
      console.log("testSocialFeedPermissions: Teste 6 - Excluindo post de teste");
      await deletePost(testPost.id, testPost.imageUrl, testPost.documentUrl);
      console.log("testSocialFeedPermissions: Post excluído com sucesso");
      
      showSuccess("Todos os testes de permissão do feed social passaram!");
    } catch (error) {
      console.error("testSocialFeedPermissions: Erro no teste:", error);
      showError(`Erro no teste de permissões: ${error.message}`);
    }
  };

  const testUserPermissions = async () => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para testar permissões.");
      return;
    }

    try {
      console.log("testUserPermissions: Iniciando teste de permissões do usuário");
      console.log("testUserPermissions: Usuário:", currentUser.uid, "Papel:", userRole, "Email:", currentUser.email);
      
      // Força atualização do token
      const tokenResult = await currentUser.getIdTokenResult(true);
      console.log("testUserPermissions: Token atualizado");
      console.log("testUserPermissions: Claims:", tokenResult.claims);
      console.log("testUserPermissions: Role no token:", tokenResult.claims.role);
      console.log("testUserPermissions: Role no estado:", userRole);
      
      // Testa leitura de posts
      console.log("testUserPermissions: Testando leitura de posts");
      const posts = await getPosts();
      console.log("testUserPermissions: Posts lidos:", posts.length);
      
      showSuccess(`Teste de permissões concluído! Role: ${tokenResult.claims.role || 'undefined'}`);
    } catch (error) {
      console.error("testUserPermissions: Erro no teste:", error);
      showError(`Erro no teste de permissões: ${error.message}`);
    }
  };

  const testNotificationSystem = async () => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para testar notificações.");
      return;
    }

    try {
      console.log("testNotificationSystem: Iniciando teste de notificação");
      
      // Busca todos os administradores
      const admins = await getUsersByRole("admin");
      console.log("testNotificationSystem: Administradores encontrados:", admins.length);
      
      for (const admin of admins) {
        console.log("testNotificationSystem: Criando notificação de teste para:", admin.displayName, admin.uid);
        await createInAppNotification(
          admin.uid,
          'general',
          '', // message not used - template will generate
          '/',
          undefined, // no contextId
          { message: `Teste de notificação enviado por ${userProfile.displayName || currentUser.email} às ${new Date().toLocaleTimeString()}` }
        );
      }
      
      showSuccess("Notificações de teste enviadas para todos os administradores!");
    } catch (error) {
      console.error("Erro ao testar sistema de notificações:", error);
      showError("Erro ao testar sistema de notificações.");
    }
  };

  // SECURITY FIX: Refactored to use secure Cloud Function with predefined templates
  const createInAppNotification = async (
    recipientUid: string, 
    type: Notification['type'], 
    message: string, 
    link?: string,
    contextId?: string,
    customData?: Record<string, any>
  ) => {
    try {
      console.log("createInAppNotification: Usando Cloud Function segura");
      console.log("createInAppNotification: recipientUid:", recipientUid, "tipo:", type);
      
      // SECURITY: Use Cloud Function instead of direct Firestore write
      const result = await callCreateInAppNotificationSecure({
        type,
        recipientUid,
        contextId,
        customData: customData || {}
      });
      
      if (result.data.success) {
        console.log("createInAppNotification: Notificação criada com sucesso via Cloud Function");
      } else {
        console.error("createInAppNotification: Falha ao criar notificação:", result.data.message);
        throw new Error(result.data.message);
      }
    } catch (error: any) {
      console.error("Erro ao criar notificação no aplicativo:", error);
      // Don't throw - notification failure shouldn't break the main flow
      // Just log the error for monitoring
    }
  };

  const getNotificationsForUser = async (uid: string): Promise<Notification[]> => {
    try {
      const q = query(collection(db, "notifications"), where("recipientUid", "==", uid), orderBy("timestamp", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
    } catch (error) {
      console.error("Erro ao buscar notificações do usuário:", error);
      return [];
    }
  };

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, "notifications", notificationId), { read: true });
    } catch (error) {
      console.error("Erro ao marcar notificação como lida:", error);
    }
  };

  const getUnreadNotificationsCount = async (uid: string): Promise<number> => {
    try {
      const q = query(collection(db, "notifications"), where("recipientUid", "==", uid), where("read", "==", false));
      const querySnapshot = await getDocs(q);
      return querySnapshot.size;
    } catch (error) {
      console.error("Erro ao buscar contagem de notificações não lidas:", error);
      return 0;
    }
  };

  const markAllNotificationsAsRead = async (uid: string) => {
    if (!currentUser || currentUser.uid !== uid) {
      showError("Permissão negada para marcar notificações.");
      return;
    }
    try {
      const q = query(collection(db, "notifications"), where("recipientUid", "==", uid), where("read", "==", false));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        showSuccess("Nenhuma notificação não lida para marcar.");
        return;
      }

      const batch = writeBatch(db);
      querySnapshot.docs.forEach((notificationDoc) => {
        batch.update(notificationDoc.ref, { read: true });
      });
      await batch.commit();
      showSuccess("Todas as notificações marcadas como lidas!");
    } catch (error) {
      console.error("Erro ao marcar todas as notificações como lidas:", error);
      showError("Falha ao marcar todas as notificações como lidas.");
    }
  };

  const forceTokenRefreshAndLogClaims = async () => {
    if (!currentUser) {
      console.log("forceTokenRefreshAndLogClaims: Nenhum usuário logado.");
      showError("Nenhum usuário logado para atualizar o token.");
      return;
    }
    try {
      console.log("forceTokenRefreshAndLogClaims: Chamando Cloud Function para atualizar custom claim...");
      
      // Chama a Cloud Function para forçar a atualização do custom claim
      const result = await callForceUpdateCustomClaim();
      console.log("forceTokenRefreshAndLogClaims: Cloud Function executada:", result.data);
      
      // Aguarda um pouco para garantir que o claim foi propagado
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Agora força a atualização do token
      console.log("forceTokenRefreshAndLogClaims: Forçando atualização do token de ID...");
      const idTokenResult = await currentUser.getIdTokenResult(true);
      console.log("forceTokenRefreshAndLogClaims: Token de ID atualizado com sucesso.");
      console.log("forceTokenRefreshAndLogClaims: Custom Claims recebidos:", idTokenResult.claims);
      console.log("forceTokenRefreshAndLogClaims: Papel atual do usuário (userRole state):", userRole);
      console.log("forceTokenRefreshAndLogClaims: Role no token:", idTokenResult.claims.role);
      
      showSuccess(`Token atualizado! Role: ${idTokenResult.claims.role || 'undefined'}`);
    } catch (error) {
      console.error("forceTokenRefreshAndLogClaims: Erro ao forçar atualização do token:", error);
      showError("Falha ao forçar atualização do token.");
    }
  };

  const isUserAncestor = (potentialAncestorUid: string, potentialDescendantUid: string, allUsers: UserProfile[]): boolean => {
    if (potentialAncestorUid === potentialDescendantUid) return true;

    const userMap = new Map<string, UserProfile>();
    allUsers.forEach(user => userMap.set(user.uid, user));

    let current = userMap.get(potentialDescendantUid);
    while (current && current.managerUid) {
      if (current.managerUid === potentialAncestorUid) {
        return true;
      }
      current = userMap.get(current.managerUid);
    }
    return false;
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      try {
        console.log("AuthContext: onAuthStateChanged triggered.");
        setCurrentUser(user);
        if (user) {
          console.log("AuthContext: User is logged in. UID:", user.uid);

          const idTokenResult = await user.getIdTokenResult(true);
          const userRoleFromClaims = idTokenResult.claims.role as string || "user";
          console.log("AuthContext: User role from ID token claims:", userRoleFromClaims);
          setUserRole(userRoleFromClaims);

          // SECURITY FIX: Verificar claim 2FA
          const twoFactorVerifiedClaim = idTokenResult.claims.twoFactorVerified === true;
          console.log("AuthContext: 2FA verified claim:", twoFactorVerifiedClaim);

          const docRef = doc(db, "userProfiles", user.uid);
          const docSnap = await getDoc(docRef); 
          if (docSnap.exists()) {
            const rawProfileData = docSnap.data();
            console.log("AuthContext: Raw user profile data from Firestore (full object):", JSON.stringify(rawProfileData, null, 2)); 
            console.log("AuthContext: Checking for 'role' in rawProfileData:", rawProfileData.role);

            const profileData: UserProfile = {
              uid: user.uid,
              email: rawProfileData.email || user.email || "",
              displayName: rawProfileData.displayName || user.displayName || null,
              department: rawProfileData.department || null,
              position: rawProfileData.position || null,
              admissionDate: rawProfileData.admissionDate || null,
              birthday: rawProfileData.birthday || null,
              behavioralProfile: rawProfileData.behavioralProfile || null,
              teamsEmail: rawProfileData.teamsEmail || null,
              photoURL: rawProfileData.photoURL || user.photoURL || null,
              onboarded: rawProfileData.onboarded ?? false,
              managerUid: rawProfileData.managerUid || null,
              twoFactorEnabled: rawProfileData.twoFactorEnabled ?? false,
              sessionTimeoutMinutes: rawProfileData.sessionTimeoutMinutes || 60,
              emailNotificationsEnabled: rawProfileData.emailNotificationsEnabled ?? true,
              pushNotificationsEnabled: rawProfileData.pushNotificationsEnabled ?? false,
              messagingToken: rawProfileData.messagingToken || null,
              role: userRoleFromClaims,
              aboutMe: rawProfileData.aboutMe || null,
              storagePath: rawProfileData.storagePath || null,
              orgLevel: rawProfileData.orgLevel || null, // NOVO: Campo para nível hierárquico
            };

            console.log("AuthContext: Processed user profile data:", profileData);
            console.log("AuthContext: profileData.role (after default):", profileData.role); 
            setUserProfile(profileData);
            
            // SECURITY FIX: Validar 2FA baseado no claim, não apenas no estado local
            if (profileData.twoFactorEnabled) {
              // Se 2FA está habilitado, verificar claim
              if (twoFactorVerifiedClaim) {
                console.log("AuthContext: 2FA habilitado e claim verificado");
                set2FAVerified(true);
              } else {
                console.log("AuthContext: 2FA habilitado mas claim não verificado");
                set2FAVerified(false);
              }
            } else {
              // Se 2FA não está habilitado, permitir acesso
              console.log("AuthContext: 2FA não habilitado");
              set2FAVerified(true);
            }
          } else {
            console.log("AuthContext: No user profile found for UID:", user.uid, ". Creating basic profile.");
            
            // Cria perfil básico MÍNIMO para permitir onboarding
            const basicProfile: UserProfile = {
              uid: user.uid,
              email: user.email || "",
              displayName: user.displayName || null,
              department: null,
              position: null,
              admissionDate: null,
              birthday: null,
              behavioralProfile: null,
              teamsEmail: null,
              photoURL: user.photoURL || null,
              onboarded: false, // CRÍTICO: false para forçar onboarding
              role: userRoleFromClaims,
              twoFactorEnabled: false,
              sessionTimeoutMinutes: 60,
              emailNotificationsEnabled: true,
              pushNotificationsEnabled: false,
              aboutMe: null,
              storagePath: null,
              orgLevel: null,
            };
            
            try {
              console.log("AuthContext: Attempting to create basic profile in Firestore...");
              await setDoc(docRef, basicProfile);
              console.log("✅ AuthContext: Basic profile created successfully in Firestore!");
            } catch (profileError: any) {
              console.warn("⚠️ AuthContext: Could not create profile in Firestore (will be created during onboarding):", profileError.code);
              console.log("ℹ️ AuthContext: This is expected for new users. Profile will be created when user completes onboarding.");
              // NÃO mostra erro ao usuário - deixa o onboarding criar o perfil
            }
            
            // Define o perfil localmente independente do resultado
            setUserProfile(basicProfile);
            set2FAVerified(true);
          }
          await addDevice(user.uid, false);
        } else {
          console.log("AuthContext: User is logged out.");
          setUserProfile(null);
          setUserRole(null);
          set2FAVerified(false);
        }
      } catch (error) {
        console.error("AuthContext: Erro no onAuthStateChanged:", error);
        // Em caso de erro, ainda definimos os estados básicos
        setUserProfile(null);
        setUserRole(null);
        set2FAVerified(false);
      } finally {
        // Sempre define loadingAuth como false, mesmo em caso de erro
        setLoadingAuth(false);
        console.log("AuthContext: setLoadingAuth(false)");
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser && userProfile?.pushNotificationsEnabled && userProfile?.messagingToken) {
      const messaging = getMessaging();
      const unsubscribe = onMessage(messaging, (payload) => {
        console.log('FCM: Mensagem em primeiro plano recebida:', payload);
        const message = `${payload.notification?.title || "Nova Notificação"}${payload.notification?.body ? `: ${payload.notification.body}` : ''}`;
        showSuccess(message);
      });
      return () => unsubscribe();
    }
  }, [currentUser, userProfile?.pushNotificationsEnabled, userProfile?.messagingToken]);

  // Listen for role changes and force token refresh
  useEffect(() => {
    if (!currentUser || !userProfile) return;

    const docRef = doc(db, "userProfiles", currentUser.uid);
    const unsubscribe = onSnapshot(docRef, async (docSnap) => {
      if (!docSnap.exists()) return;

      const data = docSnap.data();
      const roleInFirestore = data.role;
      const roleUpdatedAt = data.roleUpdatedAt;

      // Check if role in Firestore differs from current token claims
      if (roleInFirestore && roleInFirestore !== userRole) {
        console.log("AuthContext: Role change detected!", {
          currentRole: userRole,
          newRole: roleInFirestore,
          roleUpdatedAt
        });

        try {
          // Force token refresh to get new custom claims
          const idTokenResult = await currentUser.getIdTokenResult(true);
          const newRoleFromClaims = idTokenResult.claims.role as string || "user";
          
          console.log("AuthContext: Token refreshed. New role from claims:", newRoleFromClaims);
          
          // Update local state
          setUserRole(newRoleFromClaims);
          setUserProfile(prev => prev ? { ...prev, role: newRoleFromClaims } : null);
          
          showSuccess(`Seu cargo foi atualizado para ${newRoleFromClaims}. Recarregando a página...`);
          
          // Reload page after a short delay to apply all changes
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } catch (error) {
          console.error("AuthContext: Error refreshing token after role change:", error);
          showError("Erro ao atualizar permissões. Por favor, faça logout e login novamente.");
        }
      }
    });

    return () => unsubscribe();
  }, [currentUser, userProfile, userRole]);

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!currentUser) {
      showError("Nenhum usuário logado.");
      return;
    }
    const docRef = doc(db, "userProfiles", currentUser.uid);
    try {
      const isCurrentUserAdmin = userRole === "admin";
      const sanitizedData: Partial<UserProfile> = {} as Partial<UserProfile>;

      for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
          const value = (data as any)[key];
          if (!isCurrentUserAdmin) {
            // Prevent non-admins from changing these fields directly
            // EXCETO onboarded que pode ser definido durante o onboarding
            if (['role', 'managerUid'].includes(key)) {
              console.warn(`Attempted to update restricted field '${key}' by non-admin user ${currentUser.uid}. Ignoring.`);
              continue;
            }
            // Permite onboarded apenas se estiver mudando de false para true (completando onboarding)
            if (key === 'onboarded' && value === true && userProfile?.onboarded === false) {
              (sanitizedData as any)[key] = value;
            } else if (key === 'onboarded' && value !== true) {
              console.warn(`Attempted to set onboarded to ${value} by non-admin user ${currentUser.uid}. Ignoring.`);
              continue;
            }
            // Special handling for twoFactorEnabled: only allow if it's the current user and it's part of the 2FA flow
            else if (key === 'twoFactorEnabled' && currentUser.uid === userProfile?.uid) {
              (sanitizedData as any)[key] = value;
            } else if (key === 'twoFactorEnabled' && currentUser.uid !== userProfile?.uid) {
              console.warn(`Attempted to update restricted field 'twoFactorEnabled' for another user by non-admin user ${currentUser.uid}. Ignoring.`);
              continue;
            } else if (key !== 'onboarded') {
              (sanitizedData as any)[key] = value;
            }
          } else {
            // Admins can update all fields
            (sanitizedData as any)[key] = value;
          }
        }
      }

      if (Object.keys(sanitizedData).length === 0) {
        console.warn("No valid fields to update after sanitization.");
        return;
      }

      const isRoleUpdate = isCurrentUserAdmin && 'role' in sanitizedData && sanitizedData.role !== undefined && sanitizedData.role !== userProfile?.role;

      // Usa setDoc com merge para criar o documento se não existir
      // Isso é crítico para o onboarding de novos usuários
      await setDoc(docRef, sanitizedData, { merge: true });
      console.log("AuthContext: Profile updated/created successfully with merge.");
      
      setUserProfile((prev) => (prev ? { ...prev, ...sanitizedData } : null));
      if ('displayName' in sanitizedData || 'photoURL' in sanitizedData) {
        await updateProfile(currentUser, {
          displayName: (sanitizedData.displayName as string) || currentUser.displayName,
          photoURL: (sanitizedData.photoURL as string) || currentUser.photoURL,
        });
      }

      if (isRoleUpdate) {
        await currentUser.getIdToken(true);
        console.log("AuthContext: User role updated, forced ID token refresh.");
      }

      showSuccess("Perfil atualizado com sucesso!");
    } catch (error: any) {
      console.error("❌ Erro ao atualizar perfil:", error);
      
      // Tratamento específico por tipo de erro
      if (error.code === 'permission-denied') {
        showError("Erro de permissão. Verifique as regras do Firestore.");
        console.error("💡 Dica: Atualize as regras do Firestore para permitir create/update do próprio perfil.");
      } else if (error.code === 'unavailable') {
        showError("Erro de conexão. Verifique sua internet e tente novamente.");
      } else if (error.code === 'not-found') {
        showError("Perfil não encontrado. Tentando criar...");
        // Tenta criar o perfil se não existir
        try {
          await setDoc(docRef, sanitizedData, { merge: true });
          showSuccess("Perfil criado com sucesso!");
          return;
        } catch (retryError) {
          console.error("❌ Falha ao criar perfil:", retryError);
          showError("Não foi possível criar o perfil. Entre em contato com o suporte.");
        }
      } else {
        showError(`Falha ao atualizar perfil: ${error.message || 'Erro desconhecido'}`);
      }
      
      throw error;
    }
  };

  const uploadProfilePicture = async (file: File, targetUid?: string) => {
    if (!currentUser) {
      showError("Você precisa estar logado para atualizar a foto.");
      return;
    }
    const uidToUpdate = targetUid || currentUser.uid;

    if (uidToUpdate !== currentUser.uid && userRole !== "admin") {
      showError("Permissão negada. Você não pode atualizar a foto de perfil de outro usuário.");
      throw new Error("Permissão negada.");
    }

    const storagePath = `profilePictures/${uidToUpdate}/${Date.now()}_${file.name}`;
    const fileRef = ref(storage, storagePath);
    try {
      // Delete old profile picture if it exists
      const userProfileToUpdate = await getUserProfileByUid(uidToUpdate);
      if (userProfileToUpdate?.storagePath) {
        const oldFileRef = ref(storage, userProfileToUpdate.storagePath);
        await deleteObject(oldFileRef).catch((err) => console.warn("Could not delete old profile picture from storage:", err));
      }

      const snapshot = await uploadBytes(fileRef, file);
      const photoURL = await getDownloadURL(snapshot.ref);

      if (uidToUpdate === currentUser.uid) {
        await updateUserProfile({ photoURL, storagePath });
      } else {
        await updateAnyUserProfile(uidToUpdate, { photoURL, storagePath });
      }
    } catch (error) {
      console.error("Erro ao fazer upload da foto:", error);
      showError("Falha ao fazer upload da foto.");
      throw error;
    }
  };

  const deleteProfilePicture = async (uid: string, storagePath?: string | null) => {
    if (!currentUser || (uid !== currentUser.uid && userRole !== "admin")) {
      showError("Permissão negada. Você não pode excluir a foto de perfil de outro usuário.");
      return;
    }
    try {
      const profileRef = doc(db, "userProfiles", uid);
      const profileSnap = await getDoc(profileRef);
      const profileData = profileSnap.data() as UserProfile;

      const pathToDelete = storagePath || profileData?.storagePath;

      if (pathToDelete) {
        const fileRef = ref(storage, pathToDelete);
        await deleteObject(fileRef).catch((err) => console.warn("Could not delete profile picture from storage:", err));
      }

      await updateDoc(profileRef, { photoURL: null, storagePath: null });
      showSuccess("Foto de perfil removida com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir foto de perfil:", error);
      showError("Falha ao excluir foto de perfil.");
      throw error;
    }
  };

  // --- SECURITY FIX: Sanitization helper functions ---
  
  /**
   * Sanitizes birthday to MM-DD format (without year) for privacy protection
   * @param birthday - ISO date string (YYYY-MM-DD)
   * @param hideBirthday - User privacy flag
   * @returns MM-DD formatted string or undefined
   */
  const sanitizeBirthday = (birthday: string | null | undefined, hideBirthday: boolean | undefined): string | undefined => {
    // If user opted out or birthday is missing, return undefined
    if (hideBirthday || !birthday) {
      return undefined;
    }

    try {
      const birthDate = new Date(birthday);
      
      // Check if date is valid
      if (isNaN(birthDate.getTime())) {
        console.warn('sanitizeBirthday: Invalid date string:', birthday);
        return undefined;
      }

      // Format as MM-DD only (no year)
      const month = String(birthDate.getMonth() + 1).padStart(2, '0');
      const day = String(birthDate.getDate()).padStart(2, '0');
      return `${month}-${day}`;
    } catch (error) {
      console.error('sanitizeBirthday: Error sanitizing birthday:', error);
      return undefined;
    }
  };

  /**
   * Sanitizes a user profile by removing sensitive fields and respecting privacy settings
   * @param profile - Full UserProfile from Firestore
   * @returns PublicUserProfile with only safe fields
   */
  const sanitizeUserProfile = (profile: UserProfile): PublicUserProfile => {
    try {
      // Sanitize birthday (MM-DD format, no year)
      const sanitizedBirthday = sanitizeBirthday(profile.birthday, profile.hideBirthday);

      // Respect email privacy flag
      const sanitizedEmail = profile.hideEmail ? undefined : profile.email;

      // Return only public fields
      return {
        uid: profile.uid,
        displayName: profile.displayName,
        photoURL: profile.photoURL,
        email: sanitizedEmail,
        birthday: sanitizedBirthday,
        department: profile.department,
        position: profile.position,
        role: profile.role,
        managerUid: profile.managerUid,
        aboutMe: profile.aboutMe,
        hierarchyLevel: profile.hierarchyLevel,
        orgLevel: profile.orgLevel,
        onboarded: profile.onboarded,
      };
    } catch (error) {
      console.error('sanitizeUserProfile: Error sanitizing profile:', error);
      // Return minimal safe profile on error
      return {
        uid: profile.uid,
        displayName: profile.displayName || 'Unknown User',
        photoURL: null,
        department: null,
        position: null,
        role: profile.role || 'user',
        managerUid: null,
        aboutMe: null,
        hierarchyLevel: null,
        orgLevel: null,
        onboarded: profile.onboarded || false,
      };
    }
  };

  // --- END SECURITY FIX ---

  // --- OPTIMIZED: Direct Firestore query with caching ---
  let userProfilesCache: { data: PublicUserProfile[]; timestamp: number } | null = null;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  const getAllUserProfiles = async (): Promise<PublicUserProfile[]> => {
    try {
      // Check cache first
      const now = Date.now();
      if (userProfilesCache && (now - userProfilesCache.timestamp) < CACHE_DURATION) {
        console.log("getAllUserProfiles: Retornando dados do cache");
        return userProfilesCache.data;
      }

      console.log("getAllUserProfiles: Buscando dados do Firestore");
      const querySnapshot = await getDocs(collection(db, 'userProfiles'));
      const profiles: UserProfile[] = querySnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      } as UserProfile));

      // SECURITY FIX: Apply sanitization to all profiles
      const sanitizedProfiles = profiles.map(sanitizeUserProfile);

      // Update cache with sanitized profiles
      userProfilesCache = {
        data: sanitizedProfiles,
        timestamp: now
      };

      console.log(`getAllUserProfiles: ${sanitizedProfiles.length} perfis sanitizados carregados e armazenados em cache`);
      return sanitizedProfiles;
    } catch (error: any) {
      console.error("Erro ao buscar todos os perfis de usuário:", error);
      const errorMessage = error.message || "Erro ao carregar perfis de usuário.";
      showError(errorMessage);
      throw error;
    }
  };
  // --- END OPTIMIZED ---

  const getUserProfileByUid = async (uid: string): Promise<UserProfile | null> => {
    try {
      const docRef = doc(db, "userProfiles", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const profile = { uid: docSnap.id, ...docSnap.data() } as UserProfile;
        // Return full profile only if owner or admin (Firestore rules also enforce this)
        if (currentUser?.uid === uid || userRole === "admin") {
          return profile;
        } else {
          // For other users, return a sanitized version (Firestore rules should also limit fields)
          const { behavioralProfile, admissionDate, birthday, teamsEmail, managerUid, twoFactorEnabled, sessionTimeoutMinutes, emailNotificationsEnabled, pushNotificationsEnabled, messagingToken, role, storagePath, ...publicProfile } = profile;
          return publicProfile as UserProfile;
        }
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar perfil por UID:", error);
      throw error;
    }
  };

  const updateAnyUserProfile = async (uid: string, data: Partial<UserProfile>) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem editar outros perfis.");
      return;
    }

    // SECURITY FIX: Prevent changing role and managerUid through this function
    // These fields must be changed through secure Cloud Functions only
    if (data.role !== undefined || data.managerUid !== undefined || data.email !== undefined) {
      showError("Campos sensíveis (role, managerUid, email) não podem ser alterados diretamente. Use as funções específicas.");
      console.error("Tentativa de alterar campos sensíveis bloqueada:", { uid, data });
      return;
    }

    const docRef = doc(db, "userProfiles", uid);
    try {
      await updateDoc(docRef, data);
      showSuccess("Perfil do usuário atualizado com sucesso!");
    }
    catch (error) {
      console.error("Erro ao atualizar perfil de outro usuário:", error);
      showError("Falha ao atualizar perfil do usuário.");
      throw error;
    }
  };

  const updateUserRole = async (uid: string, role: string) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem alterar papéis.");
      return;
    }

    // SECURITY FIX: Use secure Cloud Function instead of direct Firestore write
    try {
      console.log(`updateUserRole: Chamando Cloud Function segura para alterar role de ${uid} para ${role}`);
      
      const result = await callUpdateUserRoleSecure({ targetUid: uid, newRole: role });
      
      if (result.data.success) {
        // Create notification for the user about role change
        await createInAppNotification(
          uid,
          'role_change',
          '', // message not used - template will generate
          '/',
          undefined, // no contextId
          { newRole: role }
        );
        
        showSuccess(`Papel do usuário atualizado para ${role}. O usuário será notificado para atualizar a página.`);
      } else {
        showError(result.data.message || "Falha ao atualizar papel do usuário.");
      }
    } catch (error: any) {
      console.error("Erro ao atualizar papel do usuário:", error);
      showError(error.message || "Falha ao atualizar papel do usuário.");
      throw error;
    }
  };

  // SECURITY FIX: New secure function to update user manager
  const updateUserManager = async (uid: string, newManagerUid: string | null) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem alterar gestores.");
      return;
    }

    try {
      console.log(`updateUserManager: Chamando Cloud Function segura para alterar gestor de ${uid} para ${newManagerUid || 'null'}`);
      
      const result = await callUpdateUserManagerSecure({ targetUid: uid, newManagerUid });
      
      if (result.data.success) {
        showSuccess("Gestor do usuário atualizado com sucesso!");
      } else {
        showError(result.data.message || "Falha ao atualizar gestor do usuário.");
      }
    } catch (error: any) {
      console.error("Erro ao atualizar gestor do usuário:", error);
      showError(error.message || "Falha ao atualizar gestor do usuário.");
      throw error;
    }
  };

  const deleteUserProfile = async (uid: string) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem excluir perfis.");
      return;
    }
    const docRef = doc(db, "userProfiles", uid);
    try {
      // Delete profile picture from storage if exists
      const userProfileToDelete = await getUserProfileByUid(uid);
      if (userProfileToDelete?.storagePath) {
        const fileRef = ref(storage, userProfileToDelete.storagePath);
        await deleteObject(fileRef).catch((err) => console.warn("Could not delete profile picture from storage during user deletion:", err));
      }

      await deleteDoc(docRef);
      showSuccess("Perfil do usuário excluído com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir perfil do usuário:", error);
      showError("Falha ao excluir perfil do usuário.");
      throw error;
    }
  };

  const createPost = async (content: string, file?: File | null, fileType?: 'image' | 'document' | null, onProgress?: (progress: number) => void): Promise<Post> => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para criar um post.");
      throw new Error("Usuário não autenticado.");
    }

    console.log("createPost: Iniciando criação de post", { userId: currentUser.uid, userRole, contentLength: content.length, hasFile: !!file });

    let imageUrl: string | null = null;
    let documentUrl: string | null = null;
    let fileName: string | null = null;
    let storagePath: string | null = null;

    if (file) {
      console.log("createPost: Fazendo upload do arquivo", { fileName: file.name, fileSize: file.size, fileType });
      const uploadedFile: File = file;
      storagePath = `socialFeed/${currentUser.uid}/${Date.now()}_${file.name}`;
      const fileRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(fileRef, uploadedFile);

      await new Promise<void>((resolve, reject) => {
        uploadTask.on('state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress?.(progress);
          },
          (error) => {
            console.error("Erro no upload do arquivo:", error);
            showError("Falha ao fazer upload do arquivo.");
            reject(error);
          },
          async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            console.log("createPost: Upload concluído", { downloadURL });
            if (fileType === 'image') {
              imageUrl = downloadURL;
            } else if (fileType === 'document') {
              documentUrl = downloadURL;
              fileName = uploadedFile.name;
            }
            resolve();
          }
        );
      });
    }

    try {
      const newPostData = {
        authorUid: currentUser.uid,
        authorName: userProfile.displayName || currentUser.email?.split('@')[0],
        authorPhotoURL: userProfile.photoURL || currentUser.photoURL,
        authorPosition: userProfile.position || null,
        content,
        timestamp: Date.now(),
        imageUrl,
        documentUrl,
        fileName,
        storagePath,
        likeCount: 0,
        commentCount: 0,
        reactions: { like: 0, clap: 0, love: 0, idea: 0, laugh: 0 } as Record<ReactionType, number>,
        userReactions: {}, // NOVO: Inicializa o campo userReactions
      };
      
      console.log("createPost: Criando post no Firestore");
      const docRef = await addDoc(collection(db, "posts"), newPostData);
      console.log("createPost: Post criado com ID:", docRef.id);
      
      showSuccess("Post criado com sucesso!");
      return { id: docRef.id, ...newPostData } as Post;
    } catch (error) {
      console.error("Erro ao criar post:", error);
      showError("Falha ao criar post. Verifique suas permissões.");
      throw error;
    }
  };

  const getPosts = async (): Promise<Post[]> => {
    try {
      const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Post[];
    } catch (error) {
      console.error("Erro ao buscar posts:", error);
      throw error;
    }
  };

  const getPostById = async (postId: string): Promise<Post | null> => {
    try {
      const docRef = doc(db, "posts", postId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Post;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar post por ID:", error);
      throw error;
    }
  };

  const subscribeToPosts = (callback: (posts: Post[]) => void) => {
    const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const posts = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Post[];
      callback(posts);
    }, (error) => {
      console.error("Erro ao subscrever a posts:", error);
      showError("Erro ao carregar posts em tempo real.");
    });
    return unsubscribe;
  };

  const deletePost = async (postId: string, imageUrl?: string | null, documentUrl?: string | null): Promise<void> => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para excluir um post.");
      throw new Error("Usuário não autenticado.");
    }

    try {
      const postRef = doc(db, "posts", postId);
      const postSnap = await getDoc(postRef);
      
      if (!postSnap.exists()) {
        showError("Post não encontrado.");
        throw new Error("Post not found.");
      }

      const postData = postSnap.data() as Post;

      if (postData.authorUid !== currentUser.uid && userRole !== "admin") {
        showError("Você não tem permissão para excluir este post.");
        throw new Error("Permissão negada.");
      }

      // Delete storage files if they exist (with graceful error handling)
      // Priority: storagePath > URL parsing > skip if neither exists
      try {
        if (postData.storagePath) {
          // New posts with storagePath field
          const fileRef = ref(storage, postData.storagePath);
          await deleteObject(fileRef);
        } else if (postData.imageUrl) {
          // Old posts with imageUrl but no storagePath
          const imagePathMatch = postData.imageUrl.match(/socialFeed%2F(.*?)\?/);
          const imagePath = imagePathMatch ? `socialFeed/${decodeURIComponent(imagePathMatch[1])}` : null;
          if (imagePath) {
            const fileRef = ref(storage, imagePath);
            await deleteObject(fileRef);
          }
        } else if (postData.documentUrl) {
          // Old posts with documentUrl but no storagePath
          const documentPathMatch = postData.documentUrl.match(/socialFeed%2F(.*?)\?/);
          const documentPath = documentPathMatch ? `socialFeed/${decodeURIComponent(documentPathMatch[1])}` : null;
          if (documentPath) {
            const fileRef = ref(storage, documentPath);
            await deleteObject(fileRef);
          }
        }
        // If none of the above exist, it's a text-only post - no files to delete
      } catch (storageError: any) {
        // Gracefully handle storage errors (file not found, permission denied, etc.)
        // Don't fail the entire delete operation if storage cleanup fails
        console.warn("Could not delete file from storage (non-critical):", storageError.message || storageError);
      }

      // Delete comments and their files
      try {
        const commentsQuery = query(collection(db, "posts", postId, "comments"));
        const commentsSnapshot = await getDocs(commentsQuery);
        const deleteCommentPromises = commentsSnapshot.docs.map(async (commentDoc) => {
          const commentData = commentDoc.data() as Comment;
          if (commentData.fileStoragePath) {
            try {
              const commentFileRef = ref(storage, commentData.fileStoragePath);
              await deleteObject(commentFileRef);
            } catch (err) {
              console.warn("Could not delete comment file from storage:", err);
            }
          }
          return deleteDoc(commentDoc.ref);
        });
        await Promise.all(deleteCommentPromises);
      } catch (commentsError) {
        console.warn("Error deleting comments:", commentsError);
        // Continue with post deletion even if comments fail
      }

      // Delete reactions
      try {
        const reactionsQuery = query(collection(db, "posts", postId, "reactions"));
        const reactionsSnapshot = await getDocs(reactionsQuery);
        const deleteReactionPromises = reactionsSnapshot.docs.map(reactionDoc => deleteDoc(reactionDoc.ref));
        await Promise.all(deleteReactionPromises);
      } catch (reactionsError) {
        console.warn("Error deleting reactions:", reactionsError);
        // Continue with post deletion even if reactions fail
      }

      // Delete the post document itself
      await deleteDoc(postRef);
      showSuccess("Post excluído com sucesso!");
    } catch (error: any) {
      console.error("Erro ao excluir post:", error);
      showError(`Falha ao excluir post: ${error.message || "Erro desconhecido"}`);
      throw error;
    }
  };

  const updatePost = async (
    postId: string,
    updatedContent: string,
    newFile?: File | null,
    newFileType?: 'image' | 'document' | null,
    removeExistingImage?: boolean,
    removeExistingDocument?: boolean,
    onProgress?: (progress: number) => void
  ) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para editar um post.");
      throw new Error("Usuário não autenticado.");
    }

    const postRef = doc(db, "posts", postId);
    const postSnap = await getDoc(postRef);
    const postData = postSnap.data() as Post;

    if (!postData || (postData.authorUid !== currentUser.uid && userRole !== "admin")) {
      showError("Você não tem permissão para editar este post.");
      throw new Error("Permissão negada.");
    }

    let imageUrl: string | null | undefined = postData.imageUrl;
    let documentUrl: string | null | undefined = postData.documentUrl;
    let fileName: string | null | undefined = postData.fileName;
    let storagePath: string | null | undefined = postData.storagePath;

    // Handle existing image removal
    if (removeExistingImage && postData.imageUrl) {
      const oldImageRef = ref(storage, postData.storagePath || postData.imageUrl);
      await deleteObject(oldImageRef).catch((err) => console.warn("Não foi possível excluir a imagem antiga do Storage:", err));
      imageUrl = null;
      storagePath = null; // Clear storagePath if image is removed
    }
    // Handle existing document removal
    if (removeExistingDocument && postData.documentUrl) {
      const oldDocumentRef = ref(storage, postData.storagePath || postData.documentUrl);
      await deleteObject(oldDocumentRef).catch((err) => console.warn("Não foi possível excluir o documento antigo do Storage:", err));
      documentUrl = null;
      fileName = null;
      storagePath = null; // Clear storagePath if document is removed
    }

    // Handle new file upload
    if (newFile) {
      const uploadedNewFile: File = newFile;
      // Delete existing file if a new one is uploaded
      if (postData.imageUrl && !removeExistingImage) {
        const oldImageRef = ref(storage, postData.storagePath || postData.imageUrl);
        await deleteObject(oldImageRef).catch((err) => console.warn("Não foi possível excluir a imagem antiga do Storage ao fazer upload de uma nova:", err));
      }
      if (postData.documentUrl && !removeExistingDocument) {
        const oldDocumentRef = ref(storage, postData.storagePath || postData.documentUrl);
        await deleteObject(oldDocumentRef).catch((err) => console.warn("Não foi possível excluir o documento antigo do Storage ao fazer upload de um novo:", err));
      }

      storagePath = `socialFeed/${currentUser.uid}/${Date.now()}_${uploadedNewFile.name}`;
      const fileRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(fileRef, uploadedNewFile);

      await new Promise<void>((resolve, reject) => {
        uploadTask.on('state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress?.(progress);
          },
          (error) => {
            console.error("Erro no upload do arquivo para edição:", error);
            showError("Falha ao fazer upload do arquivo para edição.");
            reject(error);
          },
          async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            if (newFileType === 'image') {
              imageUrl = downloadURL;
              documentUrl = null;
              fileName = null;
            } else if (newFileType === 'document') {
              documentUrl = downloadURL;
              fileName = uploadedNewFile.name;
              imageUrl = null;
            }
            resolve();
          }
        );
      });
    }

    try {
      await updateDoc(postRef, {
        content: updatedContent,
        imageUrl: imageUrl,
        documentUrl: documentUrl,
        fileName: fileName,
        storagePath: storagePath,
        editedAt: Date.now(),
      });
      showSuccess("Post atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar post:", error);
      showError("Falha ao atualizar post.");
      throw error;
    }
  };

  const reportPost = async (postId: string, reason: string, additionalInfo?: string) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para denunciar um post.");
      return;
    }

    try {
      console.log("reportPost: Iniciando denúncia do post", postId);
      
      const postRef = doc(db, "posts", postId);
      const postSnap = await getDoc(postRef);

      if (!postSnap.exists()) {
        showError("Post não encontrado para denúncia.");
        return;
      }

      const postData = postSnap.data() as Post;

      const newReport: Omit<Report, 'id'> = {
        type: 'post',
        itemId: postId,
        itemAuthorUid: postData.authorUid,
        itemAuthorName: postData.authorName || "Desconhecido",
        itemContentSnapshot: postData.content,
        reporterUid: currentUser.uid,
        reporterName: userProfile.displayName || currentUser.email?.split('@')[0] || "Desconhecido",
        reporterEmail: currentUser.email || "email@desconhecido.com",
        reason: reason,
        additionalInfo: additionalInfo || null,
        timestamp: Date.now(),
        status: 'pending',
      };

      console.log("reportPost: Criando relatório:", newReport);
      await addDoc(collection(db, "reports"), newReport);
      showSuccess("Post denunciado com sucesso! Agradecemos sua contribuição.");

      console.log("reportPost: Buscando administradores...");
      const admins = await getUsersByRole("admin");
      console.log("reportPost: Administradores encontrados:", admins.length);
      
      for (const admin of admins) {
        if (admin.uid !== currentUser.uid) {
          try {
            console.log("reportPost: Criando notificação para admin:", admin.uid, admin.displayName);
            await createInAppNotification(
              admin.uid,
              'new_report',
              '', // message not used - template will generate
              `/admin/reports`,
              postId, // contextId
              { reportType: 'post' }
            );
            console.log("reportPost: Notificação criada com sucesso para:", admin.displayName);
            
            if (admin.pushNotificationsEnabled && admin.messagingToken) {
              console.log("reportPost: Enviando push notification para:", admin.displayName);
              await sendPushNotification('NEW_REPORT', admin.uid, postId); // SECURE: Uses template
            }
          } catch (notificationError) {
            console.error("Erro ao enviar notificação de denúncia de post para admin:", admin.displayName, notificationError);
          }
        }
      }

    } catch (error) {
      console.error("Erro ao denunciar post:", error);
      showError("Falha ao denunciar post.");
      throw error;
    }
  };

  const reportComment = async (postId: string, commentId: string, reason: string, additionalInfo?: string) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para denunciar um comentário.");
      return;
    }

    try {
      const commentRef = doc(db, "posts", postId, "comments", commentId);
      const commentSnap = await getDoc(commentRef);

      if (!commentSnap.exists()) {
        showError("Comentário não encontrado para denúncia.");
        return;
      }

      const commentData = commentSnap.data() as Comment;

      const newReport: Omit<Report, 'id'> = {
        type: 'comment',
        itemId: commentId,
        itemAuthorUid: commentData.authorUid,
        itemAuthorName: commentData.authorName || "Desconhecido",
        itemContentSnapshot: commentData.content,
        reporterUid: currentUser.uid,
        reporterName: userProfile.displayName || currentUser.email?.split('@')[0] || "Desconhecido",
        reporterEmail: currentUser.email || "email@desconhecido.com",
        reason: reason,
        additionalInfo: additionalInfo || null,
        timestamp: Date.now(),
        status: 'pending',
        postId: postId,
      };

      await addDoc(collection(db, "reports"), newReport);
      showSuccess("Comentário denunciado com sucesso! Agradecemos sua contribuição.");

      const admins = await getUsersByRole("admin");
      for (const admin of admins) {
        if (admin.uid !== currentUser.uid) {
          try {
            await createInAppNotification(
              admin.uid,
              'new_comment_report',
              '', // message not used - template will generate
              `/admin/reports`,
              postId, // contextId
              { reportType: 'comment' }
            );
            if (admin.pushNotificationsEnabled && admin.messagingToken) {
              await sendPushNotification('NEW_REPORT', admin.uid, commentId); // SECURE: Uses template
            }
          } catch (notificationError) {
            console.error("Erro ao enviar notificação de denúncia de comentário para admin:", notificationError);
          }
        }
      }

    } catch (error) {
      console.error("Erro ao denunciar comentário:", error);
      showError("Falha ao denunciar comentário.");
      throw error;
    }
  };

  const getReports = async (): Promise<Report[]> => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem ver as denúncias.");
      return [];
    }
    try {
      const q = query(collection(db, "reports"), orderBy("timestamp", "desc"));
      const querySnapshot = await getDocs(q);
      const fetchedReports = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Report));
      return fetchedReports;
    } catch (error) {
      console.error("Erro ao buscar denúncias:", error);
      throw error;
    }
  };

  const updateReportStatus = async (reportId: string, status: Report['status']) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem atualizar o status da denúncia.");
      return;
    }
    try {
      const reportRef = doc(db, "reports", reportId);
      await updateDoc(reportRef, { status });
      showSuccess("Status da denúncia atualizado!");

      const reportDoc = await getDoc(reportRef);
      const reportData = reportDoc.data() as Report;
      if (reportData?.reporterUid) {
        try {
          await createInAppNotification(
            reportData.reporterUid,
            'general',
            '', // message not used - template will generate
            `/social-feed/${reportData.type === 'post' ? reportData.itemId : reportData.postId}`,
            reportId, // contextId
            { message: `O status da sua denúncia para o ${reportData.type === 'post' ? 'post' : 'comentário'} de ${reportData.itemAuthorName} foi atualizado para: ${status}.` }
          );
        } catch (notificationError) {
          console.error("Erro ao enviar notificação de status de denúncia para denunciante:", notificationError);
        }
      }

    } catch (error) {
      console.error("Erro ao atualizar status da denúncia:", error);
      showError("Falha ao atualizar status da denúncia.");
      throw error;
    }
  };

  const deleteReport = async (reportId: string) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem excluir denúncias.");
      return;
    }
    try {
      await deleteDoc(doc(db, "reports", reportId));
      showSuccess("Denúncia excluída com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir denúncia:", error);
      showError("Falha ao excluir denúncia.");
      throw error;
    }
  };

  const toggleReaction = async (postId: string, reactionType: ReactionType) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para reagir.");
      return { 
        newLikeCount: 0, 
        newReactions: { like: 0, clap: 0, love: 0, idea: 0, laugh: 0 } as Record<ReactionType, number>, 
        userReaction: null 
      };
    }

    console.log("toggleReaction: Iniciando reação", { 
      postId, 
      reactionType, 
      userId: currentUser.uid, 
      userRole,
      userEmail: currentUser.email 
    });

    try {
      // Força atualização do token para garantir que as claims estão atualizadas
      await currentUser.getIdTokenResult(true);
      console.log("toggleReaction: Token atualizado");

      // Método simplificado: apenas atualiza o documento principal
      const postRef = doc(db, "posts", postId);
      
      let newLikeCount = 0;
      let newReactions: Record<ReactionType, number> = { like: 0, clap: 0, love: 0, idea: 0, laugh: 0 };
      let userReaction: ReactionType | null = null;
      let postAuthorUid: string | null = null;

      console.log("toggleReaction: Usando método simplificado");
      
      // Busca o post atual
      const postDoc = await getDoc(postRef);
      if (!postDoc.exists()) {
        throw new Error("Post não encontrado.");
      }

      const postData = postDoc.data() as Post;
      postAuthorUid = postData.authorUid;
      newLikeCount = postData.likeCount || 0;
      newReactions = { ...postData.reactions } || { like: 0, clap: 0, love: 0, idea: 0, laugh: 0 };
      
      // Busca reações do usuário no campo userReactions do post
      const userReactions = { ...postData.userReactions } || {};
      const existingReaction = userReactions[currentUser.uid] as ReactionType | undefined;

      console.log("toggleReaction: Estado atual", { 
        postAuthorUid, 
        currentLikeCount: newLikeCount, 
        currentReactions: newReactions,
        existingReaction,
        userReactionsCount: Object.keys(userReactions).length
      });

      if (existingReaction === reactionType) {
        // Remove a reação
        console.log("toggleReaction: Removendo reação existente");
        delete userReactions[currentUser.uid];
        newLikeCount = Math.max(0, newLikeCount - 1);
        newReactions[reactionType] = Math.max(0, (newReactions[reactionType] || 0) - 1);
        userReaction = null;
      } else if (existingReaction) {
        // Altera a reação existente
        console.log("toggleReaction: Alterando reação existente");
        userReactions[currentUser.uid] = reactionType;
        newReactions[existingReaction] = Math.max(0, (newReactions[existingReaction] || 0) - 1);
        newReactions[reactionType] = (newReactions[reactionType] || 0) + 1;
        userReaction = reactionType;
      } else {
        // Adiciona nova reação
        console.log("toggleReaction: Criando nova reação");
        userReactions[currentUser.uid] = reactionType;
        newLikeCount += 1;
        newReactions[reactionType] = (newReactions[reactionType] || 0) + 1;
        userReaction = reactionType;
      }

      console.log("toggleReaction: Novos dados", { 
        newLikeCount, 
        newReactions, 
        userReactionsCount: Object.keys(userReactions).length,
        userReaction 
      });

      // Atualiza o post com os novos dados
      try {
        console.log("toggleReaction: Tentando updateDoc");
        await updateDoc(postRef, { 
          likeCount: newLikeCount, 
          reactions: newReactions,
          userReactions: userReactions
        });
        console.log("toggleReaction: Post atualizado com sucesso via updateDoc");
      } catch (updateError) {
        console.error("toggleReaction: Erro ao atualizar post com updateDoc:", updateError);
        console.log("toggleReaction: Tentando método alternativo com setDoc");
        
        // Método alternativo: recria o documento se necessário
        const updatedPostData = {
          ...postData,
          likeCount: newLikeCount,
          reactions: newReactions,
          userReactions: userReactions
        };
        
        try {
          await setDoc(postRef, updatedPostData, { merge: true });
          console.log("toggleReaction: Post atualizado com sucesso via setDoc");
        } catch (setDocError) {
          console.error("toggleReaction: Erro ao atualizar post com setDoc:", setDocError);
          throw setDocError;
        }
      }

      // Notificação para o autor do post
      if (postAuthorUid && currentUser.uid !== postAuthorUid && userReaction) {
        try {
          console.log("toggleReaction: Enviando notificação para o autor do post");
          await createInAppNotification(
            postAuthorUid,
            'post_reaction',
            '', // message not used - template will generate
            `/social-feed/${postId}`,
            postId, // contextId
            { reactionType: userReaction }
          );
        } catch (notificationError) {
          console.warn("toggleReaction: Erro ao enviar notificação (não crítico):", notificationError);
        }
      }

      console.log("toggleReaction: Operação concluída com sucesso", { newLikeCount, newReactions, userReaction });
      return { newLikeCount, newReactions, userReaction };
    } catch (error) {
      console.error("toggleReaction: Erro geral:", error);
      showError("Falha ao reagir ao post. Tente novamente.");
      throw error;
    }
  };

  const getUserReaction = async (postId: string, userId: string): Promise<ReactionType | null> => {
    try {
      console.log("getUserReaction: Buscando reação do usuário", { postId, userId });
      
      // Método alternativo: busca no campo userReactions do post
      const postDoc = await getDoc(doc(db, "posts", postId));
      if (postDoc.exists()) {
        const postData = postDoc.data();
        const userReactions = postData.userReactions || {};
        const reaction = userReactions[userId] as ReactionType | undefined;
        console.log("getUserReaction: Reação encontrada", reaction);
        return reaction || null;
      }
      
      console.log("getUserReaction: Post não encontrado");
      return null;
    } catch (error) {
      console.error("Erro ao buscar reação do usuário:", error);
      return null;
    }
  };

  // --- MODIFIED TO USE CALLABLE FUNCTION (Issue 2) ---
  const getUsersForReaction = async (postId: string, reactionType: ReactionType): Promise<UserProfile[]> => {
    try {
      console.log("getUsersForReaction: Buscando usuários para reação", { postId, reactionType });
      
      // Tenta usar a Cloud Function primeiro
      try {
        const result = await callGetUsersForReaction({ postId, reactionType });
        console.log("getUsersForReaction: Resultado da Cloud Function", result.data.length);
        return result.data;
      } catch (cloudFunctionError) {
        console.warn("getUsersForReaction: Cloud Function falhou, usando método alternativo", cloudFunctionError);
      }
      
      // Método alternativo: busca no campo userReactions do post
      const postDoc = await getDoc(doc(db, "posts", postId));
      if (!postDoc.exists()) {
        console.log("getUsersForReaction: Post não encontrado");
        return [];
      }
      
      const postData = postDoc.data();
      const userReactions = postData.userReactions || {};
      
      // Filtra usuários que têm a reação específica
      const userIds = Object.keys(userReactions).filter(userId => userReactions[userId] === reactionType);
      console.log("getUsersForReaction: IDs de usuários encontrados", userIds);
      
      if (userIds.length === 0) {
        return [];
      }
      
      // Busca os perfis dos usuários
      const userProfiles: UserProfile[] = [];
      for (const userId of userIds) {
        try {
          const userProfile = await getUserProfileByUid(userId);
          if (userProfile) {
            userProfiles.push(userProfile);
          }
        } catch (error) {
          console.warn("getUsersForReaction: Erro ao buscar perfil do usuário", userId, error);
        }
      }
      
      console.log("getUsersForReaction: Perfis encontrados", userProfiles.length);
      return userProfiles;
    } catch (error: any) {
      console.error(`Erro ao buscar usuários para a reação ${reactionType} no post ${postId}:`, error);
      showError(error.message || "Erro ao carregar lista de reagentes.");
      return [];
    }
  };
  // --- END MODIFIED ---

  const addCommentToPost = async (postId: string, content: string, parentId?: string, replyToAuthorName?: string): Promise<{ newComment: Comment; newCommentCount: number }> => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para comentar.");
      throw new Error("Usuário não autenticado.");
    }
    
    console.log("addCommentToPost: Iniciando comentário", { postId, userId: currentUser.uid, userRole, contentLength: content.length });
    
    try {
      const newCommentData = {
        authorUid: currentUser.uid,
        authorName: userProfile.displayName || currentUser.email?.split('@')[0],
        authorPhotoURL: userProfile.photoURL || currentUser.photoURL,
        content,
        timestamp: Date.now(),
        likeCount: 0,
        parentId: parentId || null,
        replyToAuthorName: replyToAuthorName || null,
      };
      
      console.log("addCommentToPost: Criando comentário no Firestore");
      const commentDocRef = await addDoc(collection(db, "posts", postId, "comments"), newCommentData);
      console.log("addCommentToPost: Comentário criado com ID:", commentDocRef.id);
      
      console.log("addCommentToPost: Atualizando contador de comentários do post");
      const postRef = doc(db, "posts", postId);
      const postDoc = await getDoc(postRef);
      const currentCommentCount = (postDoc.data()?.commentCount || 0) + 1;
      await updateDoc(postRef, {
        commentCount: currentCommentCount,
      });
      console.log("addCommentToPost: Contador atualizado para:", currentCommentCount);
      
      showSuccess("Comentário adicionado!");

      const newComment: Comment = { id: commentDocRef.id, ...newCommentData };

      const postData = postDoc.data() as Post;

      // Notificação para o autor do post
      if (postData && postData.authorUid !== currentUser.uid) {
        try {
          console.log("addCommentToPost: Enviando notificação para o autor do post");
          await createInAppNotification(
            postData.authorUid,
            'post_comment',
            '', // message not used - template will generate
            `/social-feed/${postId}`,
            postId // contextId
          );
          const postAuthorProfile = await getUserProfileByUid(postData.authorUid);
          if (postAuthorProfile?.pushNotificationsEnabled && postAuthorProfile?.messagingToken) {
            await sendPushNotification('NEW_COMMENT', postData.authorUid, postId); // SECURE: Uses template
          }
        } catch (notificationError) {
          console.error("Erro ao enviar notificação de comentário para autor do post:", notificationError);
        }
      }

      // Notificação para o autor do comentário pai (se for uma resposta)
      if (parentId) {
        console.log("addCommentToPost: Enviando notificação para o autor do comentário pai");
        const parentCommentDoc = await getDoc(doc(db, "posts", postId, "comments", parentId));
        const parentCommentData = parentCommentDoc.data() as Comment;
        if (parentCommentData && parentCommentData.authorUid !== currentUser.uid && parentCommentData.authorUid !== postData.authorUid) {
          try {
            await createInAppNotification(
              parentCommentData.authorUid,
              'post_comment',
              '', // message not used - template will generate
              `/social-feed/${postId}`,
              postId // contextId
            );
            const parentCommentAuthorProfile = await getUserProfileByUid(parentCommentData.authorUid);
            if (parentCommentAuthorProfile?.pushNotificationsEnabled && parentCommentAuthorProfile?.messagingToken) {
              await sendPushNotification('NEW_REPLY', parentCommentData.authorUid, postId); // SECURE: Uses template
            }
          } catch (notificationError) {
            console.error("Erro ao enviar notificação de resposta a comentário:", notificationError);
          }
        }
      }
      
      console.log("addCommentToPost: Operação concluída com sucesso");
      return { newComment, newCommentCount: currentCommentCount };

    } catch (error) {
      console.error("Erro ao adicionar comentário:", error);
      showError("Falha ao adicionar comentário. Verifique suas permissões.");
      throw error;
    }
  };

  const getCommentsForPost = async (postId: string): Promise<Comment[]> => {
    try {
      const q = query(collection(db, "posts", postId, "comments"), orderBy("timestamp", "asc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Comment[];
    } catch (error) {
      console.error("Erro ao buscar comentários:", error);
      throw error;
    }
  };

  const deleteComment = async (postId: string, commentId: string): Promise<{ deletedCommentId: string; newCommentCount: number }> => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para excluir um comentário.");
      throw new Error("Usuário não autenticado.");
    }
    try {
      const commentRef = doc(db, "posts", postId, "comments", commentId);
      const commentSnap = await getDoc(commentRef);
      const commentData = commentSnap.data();

      if (!commentData || (commentData.authorUid !== currentUser.uid && userRole !== "admin")) {
        showError("Você não tem permissão para excluir este comentário.");
        throw new Error("Permissão negada.");
      }

      // Delete comment reactions first
      const commentReactionsQuery = query(collection(db, "posts", postId, "comments", commentId, "commentReactions"));
      const commentReactionsSnapshot = await getDocs(commentReactionsQuery);
      const deleteCommentReactionPromises = commentReactionsSnapshot.docs.map(reactionDoc => deleteDoc(reactionDoc.ref));
      await Promise.all(deleteCommentReactionPromises);

      await deleteDoc(commentRef);
      const postRef = doc(db, "posts", postId);
      const postDoc = await getDoc(postRef);
      const currentCommentCount = Math.max(0, (postDoc.data()?.commentCount || 0) - 1);
      await updateDoc(postRef, {
        commentCount: currentCommentCount,
      });
      showSuccess("Comentário excluído!");
      return { deletedCommentId: commentId, newCommentCount: currentCommentCount };
    } catch (error) {
      console.error("Erro ao excluir comentário:", error);
      showError("Falha ao excluir comentário.");
      throw error;
    }
  };

  const toggleCommentReaction = async (postId: string, commentId: string) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para reagir a um comentário.");
      return { newLikeCount: 0, userReaction: null };
    }

    const commentRef = doc(db, "posts", postId, "comments", commentId);
    const userReactionRef = doc(db, "posts", postId, "comments", commentId, "commentReactions", currentUser.uid);

    let newLikeCount = 0;
    let userReaction: 'heart' | null = null;
    let commentAuthorUid: string | null = null;

    try {
      await runTransaction(db, async (transaction) => {
        const commentDoc = await transaction.get(commentRef);
        const userReactionDoc = await transaction.get(userReactionRef);

        if (!commentDoc.exists()) {
          throw new Error("Comentário não encontrado.");
        }

        const commentData = commentDoc.data() as Comment;
        commentAuthorUid = commentData.authorUid;
        newLikeCount = commentData.likeCount || 0;

        if (userReactionDoc.exists()) {
          transaction.delete(userReactionRef);
          newLikeCount = Math.max(0, newLikeCount - 1);
          userReaction = null;
        } else {
          transaction.set(userReactionRef, { userId: currentUser.uid, reactionType: 'heart', timestamp: Date.now() });
          newLikeCount += 1;
          userReaction = 'heart';
        }

        transaction.update(commentRef, { likeCount: newLikeCount });
      });

      if (commentAuthorUid && currentUser.uid !== commentAuthorUid) {
        try {
          await createInAppNotification(
            commentAuthorUid,
            'comment_reaction',
            '', // message not used - template will generate
            `/social-feed/${postId}`,
            postId // contextId
          );
          const commentAuthorProfile = await getUserProfileByUid(commentAuthorUid);
          if (commentAuthorProfile?.pushNotificationsEnabled && commentAuthorProfile?.messagingToken) {
            await sendPushNotification('NEW_REACTION', commentAuthorUid, postId); // SECURE: Uses template
          }
        } catch (notificationError) {
          console.error("Erro ao enviar notificação de reação de comentário:", notificationError);
        }
      }

      return { newLikeCount, userReaction };
    } catch (error) {
      console.error("Erro ao alternar reação do comentário:", error);
      showError("Falha ao reagir ao comentário.");
      throw error;
    }
  };

  const getCommentReaction = async (postId: string, commentId: string, userId: string): Promise<'heart' | null> => {
    try {
      const reactionDoc = await getDoc(doc(db, "posts", postId, "comments", commentId, "commentReactions", userId));
      if (reactionDoc.exists()) {
        return reactionDoc.data()?.reactionType as 'heart';
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar reação do usuário ao comentário:", error);
      return null;
    }
  };

  const createEvent = async (eventData: Omit<Event, 'id' | 'createdBy' | 'createdAt'>, eventImageFile?: File | null, bannerImageFile?: File | null) => {
    if (!currentUser || !userProfile || (userRole !== "admin" && userRole !== "manager")) {
      showError("Permissão negada. Apenas administradores ou gestores podem criar eventos.");
      return;
    }

    let eventImageUrl: string | null = null;
    let bannerImageUrl: string | null = null;
    let eventImageStoragePath: string | null = null;
    let bannerImageStoragePath: string | null = null;

    try {
      if (eventImageFile) {
        eventImageStoragePath = `eventImages/${Date.now()}_${eventImageFile.name}`;
        const eventImageRef = ref(storage, eventImageStoragePath);
        const eventImageSnapshot = await uploadBytes(eventImageRef, eventImageFile);
        eventImageUrl = await getDownloadURL(eventImageSnapshot.ref);
      }

      if (bannerImageFile) {
        bannerImageStoragePath = `eventBanners/${Date.now()}_${bannerImageFile.name}`;
        const bannerImageRef = ref(storage, bannerImageStoragePath);
        const bannerImageSnapshot = await uploadBytes(bannerImageRef, bannerImageFile);
        bannerImageUrl = await getDownloadURL(bannerImageSnapshot.ref);
      }

      await addDoc(collection(db, "events"), {
        ...eventData,
        createdBy: currentUser.uid,
        createdAt: Date.now(),
        imageUrl: eventImageUrl,
        eventImageStoragePath: eventImageStoragePath,
        bannerImageUrl: bannerImageUrl,
        bannerImageStoragePath: bannerImageStoragePath,
      });
      showSuccess("Evento adicionado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar evento:", error);
      showError("Falha ao criar evento.");
      throw error;
    }
  };

  const updateEvent = async (eventId: string, eventData: Partial<Omit<Event, 'id' | 'createdBy' | 'createdAt'>>, eventImageFile?: File | null, bannerImageFile?: File | null, removeEventImage?: boolean, removeBannerImage?: boolean) => {
    if (!currentUser || (userRole !== "admin" && userRole !== "manager")) {
      showError("Permissão negada. Apenas administradores ou gestores podem atualizar eventos.");
      return;
    }

    const eventRef = doc(db, "events", eventId);
    const currentEventSnap = await getDoc(eventRef);
    const currentEvent = currentEventSnap.data() as Event;

    let updatedEventData: Partial<Event> = { ...eventData };

    let eventImageUrl: string | null | undefined = currentEvent.imageUrl;
    let bannerImageUrl: string | null | undefined = currentEvent.bannerImageUrl;
    let eventImageStoragePath: string | null | undefined = currentEvent.eventImageStoragePath;
    let bannerImageStoragePath: string | null | undefined = currentEvent.bannerImageStoragePath;

    try {
      // Handle event content image
      if (removeEventImage && currentEvent?.eventImageStoragePath) {
        const imageRef = ref(storage, currentEvent.eventImageStoragePath);
        await deleteObject(imageRef).catch((err) => console.warn("Could not delete old event image from storage:", err));
        eventImageUrl = null;
        eventImageStoragePath = null;
      } else if (eventImageFile) {
        if (currentEvent?.eventImageStoragePath) {
          const oldImageRef = ref(storage, currentEvent.eventImageStoragePath);
          await deleteObject(oldImageRef).catch((err) => console.warn("Could not delete old event image from storage:", err));
        }
        eventImageStoragePath = `eventImages/${eventId}_${Date.now()}_${eventImageFile.name}`;
        const eventImageRef = ref(storage, eventImageStoragePath);
        const eventImageSnapshot = await uploadBytes(eventImageRef, eventImageFile);
        eventImageUrl = await getDownloadURL(eventImageSnapshot.ref);
      }

      // Handle event banner image
      if (removeBannerImage && currentEvent?.bannerImageStoragePath) {
        const bannerRef = ref(storage, currentEvent.bannerImageStoragePath);
        await deleteObject(bannerRef).catch((err) => console.warn("Could not delete old banner image from storage:", err));
        bannerImageUrl = null;
        bannerImageStoragePath = null;
      } else if (bannerImageFile) {
        if (currentEvent?.bannerImageStoragePath) {
          const oldBannerRef = ref(storage, currentEvent.bannerImageStoragePath);
          await deleteObject(oldBannerRef).catch((err) => console.warn("Could not delete old banner image from storage:", err));
        }
        bannerImageStoragePath = `eventBanners/${eventId}_${Date.now()}_${bannerImageFile.name}`;
        const bannerImageRef = ref(storage, bannerImageStoragePath);
        const bannerImageSnapshot = await uploadBytes(bannerImageRef, bannerImageFile);
        bannerImageUrl = await getDownloadURL(bannerImageSnapshot.ref);
      }

      await updateDoc(eventRef, {
        ...updatedEventData,
        imageUrl: eventImageUrl,
        eventImageStoragePath: eventImageStoragePath,
        bannerImageUrl: bannerImageUrl,
        bannerImageStoragePath: bannerImageStoragePath,
      });
      showSuccess("Evento atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar evento:", error);
      showError("Falha ao atualizar evento.");
      throw error;
    }
  };

  const getEvents = async (): Promise<Event[]> => {
    try {
      const q = query(collection(db, "events"), orderBy("date", "asc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Event[];
    } catch (error) {
      console.error("Erro ao buscar eventos:", error);
      throw error;
    }
  };

  const getEventById = async (id: string): Promise<Event | null> => {
    try {
      const docRef = doc(db, "events", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Event;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar evento por ID:", error);
      throw error;
    }
  };

  const deleteEvent = async (id: string) => {
    if (!currentUser || (userRole !== "admin" && userRole !== "manager")) {
      showError("Permissão negada. Apenas administradores ou gestores podem excluir eventos.");
      return;
    }
    try {
      const eventRef = doc(db, "events", id);
      const eventSnap = await getDoc(eventRef);
      const eventData = eventSnap.data() as Event;

      if (eventData?.eventImageStoragePath) {
        const imageRef = ref(storage, eventData.eventImageStoragePath);
        await deleteObject(imageRef).catch((err) => console.warn("Could not delete event image from storage:", err));
      }
      if (eventData?.bannerImageStoragePath) {
        const bannerRef = ref(storage, eventData.bannerImageStoragePath);
        await deleteObject(bannerRef).catch((err) => console.warn("Could not delete event banner image from storage:", err));
      }

      await deleteDoc(eventRef);
      showSuccess("Evento excluído com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir evento:", error);
      showError("Falha ao excluir evento.");
      throw error;
    }
  };

  const saveBannerConfig = async (data: {
    title: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
    bannerHeight: number | null;
    file?: File | null;
    removeExistingImage?: boolean;
  }) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem configurar o banner.");
      return;
    }

    const bannerConfigRef = doc(db, "appConfig", "banner");
    let imageUrl: string | null | undefined = undefined;
    let bannerImageStoragePath: string | null | undefined = undefined;

    try {
      if (data.removeExistingImage) {
        const currentConfig = await getBannerConfig();
        if (currentConfig?.bannerImageStoragePath) {
          const imageRef = ref(storage, currentConfig.bannerImageStoragePath);
          try {
            await deleteObject(imageRef);
          } catch (err) {
            if ((err as FirebaseError).code === 'storage/object-not-found') {
              console.warn("Imagem antiga do banner não encontrada no Storage, mas o Firestore será atualizada.");
            } else {
              console.error("Erro ao excluir imagem antiga do banner do Storage:", err);
              throw err;
            }
          }
        }
        imageUrl = null;
        bannerImageStoragePath = null;
      }

      if (data.file) {
        bannerImageStoragePath = `bannerImages/${Date.now()}_${data.file.name}`;
        const fileRef = ref(storage, bannerImageStoragePath);
        const snapshot = await uploadBytes(fileRef, data.file);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      const updateData: Partial<BannerConfig> = {
        title: data.title,
        subtitle: data.subtitle,
        buttonText: data.buttonText,
        buttonLink: data.buttonLink,
        bannerHeight: data.bannerHeight,
      };

      if (imageUrl !== undefined) {
        updateData.imageUrl = imageUrl;
      }
      if (bannerImageStoragePath !== undefined) {
        updateData.bannerImageStoragePath = bannerImageStoragePath;
      }

      await setDoc(bannerConfigRef, updateData, { merge: true });
      showSuccess("Configuração do banner salva com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar configuração do banner:", error);
      showError("Falha ao salvar configuração do banner.");
      throw error;
    }
  };

  const getBannerConfig = async (): Promise<BannerConfig | null> => {
    try {
      const docRef = doc(db, "appConfig", "banner");
      const docSnap = await getDoc(docRef); 
      if (docSnap.exists()) {
        return docSnap.data() as BannerConfig;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar configuração do banner:", error);
      throw error;
    }
  };

  const deleteBannerImage = async () => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem remover a imagem do banner.");
      return;
    }
    try {
      const currentConfig = await getBannerConfig();
      if (currentConfig?.bannerImageStoragePath) {
        const imageRef = ref(storage, currentConfig.bannerImageStoragePath);
        try {
          await deleteObject(imageRef);
        } catch (err) {
            if ((err as FirebaseError).code === 'storage/object-not-found') {
              console.warn("Imagem do banner não encontrada no Storage, mas o Firestore será atualizada.");
            } else {
              console.error("Erro ao excluir imagem do banner do Storage:", err);
              throw err;
            }
        }
        await updateDoc(doc(db, "appConfig", "banner"), { imageUrl: null, bannerImageStoragePath: null });
        showSuccess("Imagem do banner removida!");
      }
    } catch (error) {
      console.error("Erro ao remover imagem do banner:", error);
      showError("Falha ao remover imagem do banner.");
      throw error;
    }
  };

  const getUserDisplayName = async (uid: string): Promise<string | null> => {
    try {
      const userProfile = await getUserProfileByUid(uid);
      return userProfile?.displayName || userProfile?.email?.split('@')[0] || null;
    } catch (error) {
      console.error("Erro ao buscar nome de exibição do usuário:", error);
      return null;
    }
  };

  const submitOvertimeRequest = async (data: { date: string; hours: number; reason: string }) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para enviar uma solicitação.");
      return;
    }
    if (!userProfile.managerUid) {
      showError("Você não tem um gestor atribuído. Por favor, contate o RH.");
      return;
    }

    try {
      const newRequest: Omit<HRRequest, 'id'> = {
        requesterUid: currentUser.uid,
        requesterName: userProfile.displayName || currentUser.email || "Usuário Desconhecido",
        requesterEmail: currentUser.email || "email@desconhecido.com",
        type: 'overtime',
        status: 'pending',
        details: data,
        managerUid: userProfile.managerUid,
        createdAt: Date.now(),
      };
      const docRef = await addDoc(collection(db, "hrRequests"), newRequest);

      // SECURE: Send only requestId to Cloud Function
      try {
        await sendHRRequestEmailCallable({ requestId: docRef.id });
      } catch (emailError) {
        console.error("Erro ao enviar e-mail de solicitação de RH para gestor:", emailError);
        // Don't fail the request if email fails
      }

      showSuccess("Solicitação de horas extras enviada com sucesso!");
    } catch (error) {
      console.error("Erro ao submeter solicitação de horas extras:", error);
      showError("Falha ao enviar solicitação de horas extras.");
      throw error;
    }
  };

  const submitVacationRequest = async (data: { startDate: string; endDate: string; reason: string }) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para enviar uma solicitação.");
      return;
    }
    if (!userProfile.managerUid) {
      showError("Você não tem um gestor atribuído. Por favor, contate o RH.");
      return;
    }

    try {
      const newRequest: Omit<HRRequest, 'id'> = {
        requesterUid: currentUser.uid,
        requesterName: userProfile.displayName || currentUser.email || "Usuário Desconhecido",
        requesterEmail: currentUser.email || "email@desconhecido.com",
        type: 'vacation',
        status: 'pending',
        details: data,
        managerUid: userProfile.managerUid,
        createdAt: Date.now(),
      };
      const docRef = await addDoc(collection(db, "hrRequests"), newRequest);

      // SECURE: Send only requestId to Cloud Function
      try {
        await sendHRRequestEmailCallable({ requestId: docRef.id });
      } catch (emailError) {
        console.error("Erro ao enviar e-mail de solicitação de RH para gestor:", emailError);
        // Don't fail the request if email fails
      }

      showSuccess("Solicitação de férias enviada com sucesso!");
    } catch (error) {
      console.error("Erro ao submeter solicitação de férias:", error);
      showError("Falha ao enviar solicitação de férias.");
      throw error;
    }
  };

  const getHRRequestsForUser = async (uid: string): Promise<HRRequest[]> => {
    try {
      const q = query(collection(db, "hrRequests"), where("requesterUid", "==", uid), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HRRequest));
    } catch (error) {
      console.error("Erro ao buscar solicitações de RH para o usuário:", error);
      throw error;
    }
  };

  const getHRRequestsForManager = async (managerUid: string): Promise<HRRequest[]> => {
    try {
      const q = query(collection(db, "hrRequests"), where("managerUid", "==", managerUid), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HRRequest));
    } catch (error) {
      console.error("Erro ao buscar solicitações de RH para o gestor:", error);
      throw error;
    }
  };

  const getAllHRRequests = async (): Promise<HRRequest[]> => {
    if (userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem ver todas as solicitações.");
      return [];
    }
    try {
      const q = query(collection(db, "hrRequests"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HRRequest));
    }
    catch (error) {
      console.error("Erro ao buscar todas as solicitações de RH:", error);
      throw error;
    }
  };

  const updateHRRequestStatus = async (requestId: string, status: HRRequest['status'], managerFeedback?: string) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado.");
      return;
    }

    // SECURITY FIX: Strict validation - only assigned manager or admin can update status
    const requestRef = doc(db, "hrRequests", requestId);
    const requestDoc = await getDoc(requestRef);
    
    if (!requestDoc.exists()) {
      showError("Solicitação não encontrada.");
      return;
    }

    const requestData = requestDoc.data() as HRRequest;
    
    // Validate that user is either admin or the assigned manager
    const isAssignedManager = requestData.managerUid === currentUser.uid;
    const isAdminUser = userRole === "admin";
    
    if (!isAssignedManager && !isAdminUser) {
      showError("Permissão negada. Apenas o gestor atribuído ou administradores podem atualizar o status.");
      return;
    }

    // CRITICAL: Prevent self-approval
    if (requestData.requesterUid === currentUser.uid) {
      showError("Você não pode aprovar sua própria solicitação.");
      return;
    }

    try {
      const updateData: Partial<HRRequest> = { status };
      if (managerFeedback !== undefined) {
        updateData.managerFeedback = managerFeedback;
      }
      await updateDoc(requestRef, updateData);

      // SECURE: Send only requestId, status, and managerFeedback to Cloud Function
      try {
        await sendHRRequestStatusEmailCallable({
          requestId: requestId,
          status: status,
          managerFeedback: managerFeedback,
        });
      } catch (emailError) {
        console.error("Erro ao enviar e-mail de status de RH:", emailError);
        // Don't fail the update if email fails
      }

      if (requestData?.requesterUid) {
        try {
          const statusText = status === 'approved' ? 'aprovada' : status === 'rejected' ? 'rejeitada' : 'atualizada';
          await createInAppNotification(
            requestData.requesterUid,
            'hr_request',
            '', // message not used - template will generate
            `/hr-requests`,
            requestId, // contextId
            { status: statusText }
          );
        } catch (notificationError) {
          console.error("Erro ao enviar notificação de status de RH para solicitante:", notificationError);
        }
      }

      showSuccess("Status da solicitação atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar status da solicitação de RH:", error);
      showError("Falha ao atualizar status da solicitação de RH.");
      throw error;
    }
  };

  const addReplyToHRRequest = async (requestId: string, content: string, file?: File | null) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para responder.");
      return;
    }

    let fileUrl: string | null = null;
    let fileName: string | null = null;
    let fileStoragePath: string | null = null;

    if (file) {
      fileStoragePath = `hrRequestReplies/${requestId}/${currentUser.uid}/${Date.now()}_${file.name}`;
      const fileRef = ref(storage, fileStoragePath);
      const snapshot = await uploadBytes(fileRef, file);
      fileUrl = await getDownloadURL(snapshot.ref);
      fileName = file.name;
    }

    try {
      await addDoc(collection(db, "hrRequests", requestId, "replies"), {
        authorUid: currentUser.uid,
        authorName: userProfile.displayName || currentUser.email?.split('@')[0],
        authorPhotoURL: userProfile.photoURL || currentUser.photoURL,
        content,
        fileUrl,
        fileName,
        fileStoragePath,
        timestamp: Date.now(),
      });
      const requestRef = doc(db, "hrRequests", requestId);
      const requestDoc = await getDoc(requestRef);
      const requestData = requestDoc.data() as HRRequest;
      if (requestData.status === 'feedback_required') {
        await updateDoc(requestRef, { status: 'pending', managerFeedback: null });
      }
      showSuccess("Resposta enviada com sucesso!");
    } catch (error) {
      console.error("Erro ao adicionar resposta à solicitação de RH:", error);
      showError("Falha ao enviar resposta.");
      throw error;
    }
  };

  const getRepliesForHRRequest = async (requestId: string): Promise<HRRequestReply[]> => {
    if (!currentUser) {
      showError("Você precisa estar logado para visualizar as respostas.");
      return [];
    }
    try {
      const hrRequestDoc = await getDoc(doc(db, "hrRequests", requestId));
      if (!hrRequestDoc.exists()) {
        showError("Solicitação de RH não encontrada.");
        throw new Error("HR request not found.");
      }

      const hrRequest = hrRequestDoc.data() as HRRequest;
      if (currentUser.uid !== hrRequest.requesterUid && currentUser.uid !== hrRequest.managerUid && userRole !== "admin") {
        showError("Você não tem permissão para visualizar as respostas a esta solicitação.");
        throw new Error("Permission denied.");
      }

      const q = query(collection(db, "hrRequests", requestId, "replies"), orderBy("timestamp", "asc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HRRequestReply));
    } catch (error) {
      console.error("Erro ao buscar respostas para solicitação de RH:", error);
      throw error;
    }
  };

  // --- OPTIMIZED: Use cache from getAllUserProfiles ---
  const getManagers = async (): Promise<PublicUserProfile[]> => {
    try {
      console.log("getManagers: Buscando gestores do cache");
      const allProfiles = await getAllUserProfiles();
      const managers = allProfiles.filter(profile => 
        profile.role === 'manager' || profile.role === 'admin'
      );
      console.log(`getManagers: ${managers.length} gestores encontrados`);
      return managers;
    } catch (error: any) {
      console.error("Erro ao buscar gestores:", error);
      showError(error.message || "Erro ao carregar gestores.");
      throw error;
    }
  };
  // --- END OPTIMIZED ---

  // --- OPTIMIZED: Use cache from getAllUserProfiles ---
  const getUsersByRole = async (role: string): Promise<PublicUserProfile[]> => {
    try {
      console.log("getUsersByRole: Buscando usuários com papel:", role);
      const allProfiles = await getAllUserProfiles();
      const users = allProfiles.filter(profile => profile.role === role);
      console.log("getUsersByRole: Usuários encontrados:", users.length);
      return users;
    } catch (error: any) {
      console.error(`Erro ao buscar usuários com o papel ${role}:`, error);
      showError(error.message || `Erro ao carregar usuários com o papel ${role}.`);
      throw error;
    }
  };
  // --- END OPTIMIZED ---

  // SECURE: No longer accepts email parameter - fetches from Firestore server-side
  const send2FACodeEmail = async () => {
    try {
      const result = await callSend2FACodeEmail({});
      if (!result.data.success) {
        showError(result.data.message);
      }
    } catch (error) {
      console.error("Erro ao chamar Cloud Function send2FACodeEmail:", error);
      showError("Falha ao enviar código 2FA.");
    }
  };

  // SECURITY FIX: Server-side 2FA validation with Custom Claims
  // Uses verify2FACodeSecure which sets twoFactorVerified claim
  const verify2FACode = async (code: string): Promise<boolean> => {
    if (!currentUser) {
      showError("Usuário não autenticado.");
      return false;
    }

    try {
      console.log("verify2FACode: Usando Cloud Function segura com Custom Claims");
      
      // SECURITY FIX: Use Cloud Function que seta Custom Claim
      const result = await callVerify2FACodeSecure({ code });
      
      if (result.data.isValid) {
        console.log("verify2FACode: Código válido, atualizando token para obter novo claim");
        
        // CRITICAL: Força atualização do token para obter novo claim twoFactorVerified
        await currentUser.getIdToken(true);
        
        // Atualiza estado local
        set2FAVerified(true);
        
        showSuccess(result.data.message);
        return true;
      } else {
        showError(result.data.message);
        return false;
      }
    } catch (error: any) {
      console.error("Erro ao verificar código 2FA:", error);
      showError(error.message || "Erro ao verificar código 2FA.");
      return false;
    }
  };

  // SECURITY FIX: Logout with 2FA claim cleanup
  const logout = async () => {
    try {
      console.log("logout: Iniciando processo de logout");
      
      // Limpa claim 2FA antes de fazer logout (se 2FA estiver habilitado)
      if (currentUser && userProfile?.twoFactorEnabled) {
        console.log("logout: Limpando claim 2FA");
        try {
          await callClear2FAVerifiedClaim();
          console.log("logout: Claim 2FA limpo com sucesso");
        } catch (claimError) {
          console.warn("logout: Erro ao limpar claim 2FA (continuando logout):", claimError);
          // Continua com logout mesmo se falhar ao limpar claim
        }
      }
      
      // Faz logout do Firebase Auth
      await auth.signOut();
      
      // Limpa estados locais
      set2FAVerified(false);
      setCurrentUser(null);
      setUserProfile(null);
      setUserRole(null);
      
      console.log("logout: Logout concluído com sucesso");
      showSuccess("Logout realizado com sucesso!");
    } catch (error: any) {
      console.error("logout: Erro ao fazer logout:", error);
      showError("Erro ao fazer logout.");
    }
  };

  // SECURE: No longer accepts recipientEmail parameter - fetches from Firestore server-side
  const sendTestEmail = async () => {
    console.log("sendTestEmail: Iniciando chamada da Cloud Function");
    console.log("sendTestEmail: currentUser:", currentUser?.uid);
    console.log("sendTestEmail: userProfile.email:", userProfile?.email);
    
    try {
      console.log("sendTestEmail: Chamando callSendTestEmail...");
      const result = await callSendTestEmail({});
      console.log("sendTestEmail: Resposta recebida:", result);
      
      if (result.data.success) {
        showSuccess(result.data.message);
      } else {
        showError(result.data.message);
      }
    } catch (error: any) {
      console.error("sendTestEmail: Erro ao chamar Cloud Function:", error);
      console.error("sendTestEmail: Error code:", error?.code);
      console.error("sendTestEmail: Error message:", error?.message);
      console.error("sendTestEmail: Error details:", error?.details);
      showError(`Falha ao enviar e-mail de teste: ${error?.message || 'Erro desconhecido'}`);
    }
  };

  // --- MODIFIED TO USE CALLABLE FUNCTION FOR PRIVATE FILE UPLOAD (Issue 4) ---
  const uploadPrivateFile = async (file: File, onProgress?: (progress: number) => void) => {
    if (!currentUser) {
      showError("Você precisa estar logado para fazer upload de arquivos.");
      return;
    }

    // Client-side progress is not directly supported by callable functions for large files.
    // For smaller files, we can simulate progress or just show a loading state.
    // For simplicity, we'll just show a loading state for now.
    onProgress?.(5); // Start progress
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      await new Promise<void>((resolve, reject) => {
        reader.onload = async () => {
          const base64 = reader.result?.toString().split(',')[1]; // Extract base64 part
          if (!base64) {
            showError("Falha ao ler o arquivo.");
            reject(new Error("Failed to read file."));
            return;
          }
          onProgress?.(50); // Mid-progress
          const result = await callUploadPrivateFile({
            fileName: file.name,
            fileType: file.type,
            base64: base64,
          });
          if (result.data.success) {
            showSuccess(result.data.message);
            onProgress?.(100); // Complete progress
            resolve();
          } else {
            showError(result.data.message);
            reject(new Error(result.data.message));
          }
        };
        reader.onerror = (error) => {
          console.error("FileReader error:", error);
          showError("Erro ao ler o arquivo.");
          reject(error);
        };
      });
    } catch (error: any) {
      console.error("Erro ao fazer upload de arquivo privado:", error);
      showError(error.message || "Falha ao fazer upload de arquivo privado.");
      throw error;
    }
  };
  // --- END MODIFIED ---

  const getPrivateFiles = async (uid?: string): Promise<PrivateFile[]> => {
    if (!currentUser) {
      showError("Você precisa estar logado para ver seus arquivos.");
      return [];
    }

    // SECURITY FIX: Use Cloud Function to prevent IDOR
    try {
      console.log("getPrivateFiles: Chamando Cloud Function segura");
      
      const result = await callGetPrivateFiles({ targetUid: uid });
      
      // Normalizar timestamps
      return result.data.map(file => ({
        ...file,
        uploadedAt: normalizeTimestamp(file.uploadedAt)
      }));
    } catch (error: any) {
      console.error("Erro ao buscar arquivos privados:", error);
      showError(error.message || "Erro ao buscar arquivos privados.");
      throw error;
    }
  };

  // SECURITY FIX: Generate temporary signed URL for private file
  const getPrivateFileUrl = async (fileId: string): Promise<string> => {
    if (!currentUser) {
      showError("Você precisa estar logado para acessar arquivos.");
      throw new Error("Usuário não autenticado");
    }

    try {
      console.log("getPrivateFileUrl: Gerando URL temporária para arquivo:", fileId);
      
      const result = await callGetPrivateFileUrl({ fileId });
      
      console.log("getPrivateFileUrl: URL temporária gerada com sucesso");
      return result.data.url;
    } catch (error: any) {
      console.error("Erro ao gerar URL do arquivo:", error);
      showError(error.message || "Erro ao acessar arquivo.");
      throw error;
    }
  };

  const deletePrivateFile = async (fileId: string) => {
    if (!currentUser) {
      showError("Você precisa estar logado para excluir arquivos.");
      return;
    }

    console.log("deletePrivateFile: Iniciando exclusão do arquivo:", fileId);
    
    try {
      // Primeiro, busca o arquivo para obter informações sobre o storage
      console.log("deletePrivateFile: Buscando informações do arquivo...");
      const fileRef = doc(db, "privateFiles", fileId);
      const fileSnap = await getDoc(fileRef);
      
      if (!fileSnap.exists()) {
        showError("Arquivo não encontrado.");
        return;
      }
      
      const fileData = fileSnap.data();
      console.log("deletePrivateFile: Dados do arquivo:", fileData);
      
      // Verifica se o arquivo pertence ao usuário atual
      if (fileData.userId !== currentUser.uid) {
        showError("Você não tem permissão para excluir este arquivo.");
        return;
      }
      
      // Tenta usar a Cloud Function primeiro
      try {
        console.log("deletePrivateFile: Tentando usar Cloud Function...");
        const result = await callDeletePrivateFile({ fileId });
        console.log("deletePrivateFile: Resposta da Cloud Function:", result.data);
        
        if (result.data.success) {
          console.log("deletePrivateFile: Exclusão bem-sucedida via Cloud Function");
          showSuccess(result.data.message);
          return;
        } else {
          console.warn("deletePrivateFile: Cloud Function falhou, tentando método alternativo");
        }
      } catch (cloudFunctionError) {
        console.warn("deletePrivateFile: Erro na Cloud Function, tentando método alternativo:", cloudFunctionError);
      }
      
      // Método alternativo: exclusão direta
      console.log("deletePrivateFile: Usando método alternativo - exclusão direta");
      
      // Exclui o arquivo do Storage se houver storagePath
      if (fileData.storagePath) {
        try {
          console.log("deletePrivateFile: Excluindo arquivo do Storage:", fileData.storagePath);
          const storageRef = ref(storage, fileData.storagePath);
          await deleteObject(storageRef);
          console.log("deletePrivateFile: Arquivo excluído do Storage");
        } catch (storageError) {
          console.warn("deletePrivateFile: Erro ao excluir do Storage (pode não existir):", storageError);
        }
      }
      
      // Exclui o documento do Firestore
      console.log("deletePrivateFile: Excluindo documento do Firestore");
      await deleteDoc(fileRef);
      console.log("deletePrivateFile: Documento excluído do Firestore");
      
      showSuccess("Arquivo excluído com sucesso!");
      
    } catch (error: any) {
      console.error("Erro ao excluir arquivo privado:", error);
      showError(error.message || "Falha ao excluir arquivo privado.");
      throw error; // Re-throw para que o erro seja capturado no componente
    }
  };

  const createAnnouncement = async (title: string, content: string, bannerImageFile?: File | null, documentFile?: File | null) => {
    if (!currentUser || !userProfile || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem criar comunicados.");
      return;
    }

    let bannerImageUrl: string | null = null;
    let bannerImageStoragePath: string | null = null;
    let documentUrl: string | null = null;
    let documentStoragePath: string | null = null;
    let fileName: string | null = null;

    try {
      if (bannerImageFile) {
        bannerImageStoragePath = `announcementBanners/${Date.now()}_${bannerImageFile.name}`;
        const bannerImageRef = ref(storage, bannerImageStoragePath);
        const bannerImageSnapshot = await uploadBytes(bannerImageRef, bannerImageFile);
        bannerImageUrl = await getDownloadURL(bannerImageSnapshot.ref);
      }

      if (documentFile) {
        documentStoragePath = `announcementDocuments/${Date.now()}_${documentFile.name}`;
        const documentRef = ref(storage, documentStoragePath);
        const documentSnapshot = await uploadBytes(documentRef, documentFile);
        documentUrl = await getDownloadURL(documentSnapshot.ref);
        fileName = documentFile.name;
      }

      const newAnnouncementData: Omit<Announcement, 'id'> = {
        title,
        content,
        authorUid: currentUser.uid,
        authorName: userProfile.displayName || currentUser.email?.split('@')[0] || "Admin",
        createdAt: Date.now(),
        bannerImageUrl,
        bannerImageStoragePath,
        documentUrl,
        documentStoragePath,
        fileName,
        editedAt: null,
      };
      const docRef = await addDoc(collection(db, "announcements"), newAnnouncementData);
      showSuccess("Comunicado criado com sucesso!");

      const allUsers = await getAllUserProfiles();
      for (const user of allUsers) {
        if (user.uid !== currentUser.uid) {
          try {
            await createInAppNotification(
              user.uid,
              'new_announcement',
              '', // message not used - template will generate
              `/announcements`,
              docRef.id, // contextId
              { title }
            );
            if (user.pushNotificationsEnabled && user.messagingToken) {
              await sendPushNotification('NEW_ANNOUNCEMENT', user.uid, docRef.id); // SECURE: Uses template
            }
          } catch (notificationError) {
            console.error("Erro ao enviar notificação de novo comunicado para usuário:", notificationError);
          }
        }
      }

    } catch (error) {
      console.error("Erro ao criar comunicado:", error);
      showError("Falha ao criar comunicado.");
      throw error;
    }
  };

  const getAnnouncements = async (): Promise<Announcement[]> => {
    try {
      const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement));
    } catch (error) {
      console.error("Erro ao buscar comunicados:", error);
      throw error;
    }
  };

  const updateAnnouncement = async (
    announcementId: string,
    updatedData: Partial<Omit<Announcement, 'id' | 'authorUid' | 'authorName' | 'createdAt'>>,
    newBannerImageFile?: File | null,
    newDocumentFile?: File | null,
    removeExistingBannerImage?: boolean,
    removeExistingDocument?: boolean
  ) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem atualizar comunicados.");
      return;
    }

    const announcementRef = doc(db, "announcements", announcementId);
    const announcementSnap = await getDoc(announcementRef);
    const currentAnnouncement = announcementSnap.data() as Announcement;

    let bannerImageUrl: string | null | undefined = currentAnnouncement.bannerImageUrl;
    let bannerImageStoragePath: string | null | undefined = currentAnnouncement.bannerImageStoragePath;
    let documentUrl: string | null | undefined = currentAnnouncement.documentUrl;
    let documentStoragePath: string | null | undefined = currentAnnouncement.documentStoragePath;
    let fileName: string | null | undefined = currentAnnouncement.fileName;

    try {
      // Handle existing banner image removal
      if (removeExistingBannerImage && currentAnnouncement.bannerImageStoragePath) {
        const oldBannerRef = ref(storage, currentAnnouncement.bannerImageStoragePath);
        await deleteObject(oldBannerRef).catch((err) => console.warn("Could not delete old banner image from storage:", err));
        bannerImageUrl = null;
        bannerImageStoragePath = null;
      }
      // Handle new banner image upload
      if (newBannerImageFile) {
        if (currentAnnouncement.bannerImageStoragePath && !removeExistingBannerImage) {
          const oldBannerRef = ref(storage, currentAnnouncement.bannerImageStoragePath);
          await deleteObject(oldBannerRef).catch((err) => console.warn("Could not delete old banner image from storage:", err));
        }
        bannerImageStoragePath = `announcementBanners/${announcementId}_${Date.now()}_${newBannerImageFile.name}`;
        const bannerImageRef = ref(storage, bannerImageStoragePath);
        const bannerImageSnapshot = await uploadBytes(bannerImageRef, newBannerImageFile);
        bannerImageUrl = await getDownloadURL(bannerImageSnapshot.ref);
      }

      // Handle existing document removal
      if (removeExistingDocument && currentAnnouncement.documentStoragePath) {
        const oldDocumentRef = ref(storage, currentAnnouncement.documentStoragePath);
        await deleteObject(oldDocumentRef).catch((err) => console.warn("Could not delete old document from storage:", err));
        documentUrl = null;
        documentStoragePath = null;
        fileName = null;
      }
      // Handle new document upload
      if (newDocumentFile) {
        if (currentAnnouncement.documentStoragePath && !removeExistingDocument) {
          const oldDocumentRef = ref(storage, currentAnnouncement.documentStoragePath);
          await deleteObject(oldDocumentRef).catch((err) => console.warn("Could not delete old document from storage:", err));
        }
        documentStoragePath = `announcementDocuments/${announcementId}_${Date.now()}_${newDocumentFile.name}`;
        const documentRef = ref(storage, documentStoragePath);
        const documentSnapshot = await uploadBytes(documentRef, newDocumentFile);
        documentUrl = await getDownloadURL(documentSnapshot.ref);
        fileName = newDocumentFile.name;
      }

      await updateDoc(announcementRef, {
        ...updatedData,
        bannerImageUrl,
        bannerImageStoragePath,
        documentUrl,
        documentStoragePath,
        fileName,
        editedAt: Date.now(),
      });
      showSuccess("Comunicado atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar comunicado:", error);
      showError("Falha ao atualizar comunicado.");
      throw error;
    }
  };

  const deleteAnnouncement = async (announcementId: string) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem excluir comunicados.");
      return;
    }
    try {
      const announcementRef = doc(db, "announcements", announcementId);
      const announcementSnap = await getDoc(announcementRef);
      const announcementData = announcementSnap.data() as Announcement;

      if (announcementData?.bannerImageStoragePath) {
        const bannerRef = ref(storage, announcementData.bannerImageStoragePath);
        await deleteObject(bannerRef).catch((err) => console.warn("Could not delete banner image from storage:", err));
      } else if (announcementData?.bannerImageUrl) {
        const bannerPathMatch = announcementData.bannerImageUrl.match(/announcementBanners%2F(.*?)\?/);
        const bannerPath = bannerPathMatch ? `announcementBanners/${decodeURIComponent(bannerPathMatch[1])}` : null;
        if (bannerPath) {
          const bannerRef = ref(storage, bannerPath);
          await deleteObject(bannerRef).catch((err) => console.warn("Could not delete banner image from storage (old URL parsing):", err));
        }
      }

      if (announcementData?.documentStoragePath) {
        const documentRef = ref(storage, announcementData.documentStoragePath);
        await deleteObject(documentRef).catch((err) => console.warn("Could not delete document from storage:", err));
      } else if (announcementData?.documentUrl) {
        const documentPathMatch = announcementData.documentUrl.match(/announcementDocuments%2F(.*?)\?/);
        const documentPath = documentPathMatch ? `announcementDocuments/${decodeURIComponent(documentPathMatch[1])}` : null;
        if (documentPath) {
          const documentRef = ref(storage, documentPath);
          await deleteObject(documentRef).catch((err) => console.warn("Could not delete document from storage (old URL parsing):", err));
        }
      }

      await deleteDoc(announcementRef);
      showSuccess("Comunicado excluído com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir comunicado:", error);
      showError("Falha ao excluir comunicado.");
      throw error;
    }
  };

  const uploadCompanyFile = async (file: File, folderId: string | null, onProgress?: (progress: number) => void) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para fazer upload.");
      return;
    }

    if (userRole !== "admin" && userRole !== "manager") {
      showError("Permissão negada. Apenas administradores e gestores podem fazer upload de arquivos da empresa.");
      return;
    }

    // Manager can only upload to private folders
    if (userRole === "manager" && folderId) {
      try {
        const folderDoc = await getDoc(doc(db, "companyFolders", folderId));
        if (folderDoc.exists()) {
          const folderData = folderDoc.data();
          if (!folderData.isPrivate) {
            showError("Gestores só podem fazer upload em pastas privadas.");
            return;
          }
        }
      } catch (error) {
        console.error("Erro ao verificar pasta:", error);
        showError("Erro ao verificar permissões da pasta.");
        return;
      }
    } else if (userRole === "manager" && !folderId) {
      // Manager cannot upload to root (which is public)
      showError("Gestores não podem fazer upload na raiz. Por favor, selecione uma pasta privada.");
      return;
    }

    // Validações de arquivo
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      showError("O arquivo é muito grande. O tamanho máximo é 20MB.");
      throw new Error("File too large");
    }

    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!allowedTypes.includes(file.type)) {
      showError("Tipo de arquivo não suportado.");
      throw new Error("Unsupported file type");
    }

    try {
      let fileToUpload = file;

      // Comprimir imagens
      if (file.type.startsWith('image/')) {
        showSuccess("Otimizando imagem...");
        fileToUpload = await compressProfileImage(file);
      }

      const timestamp = Date.now();
      const fileName = `${timestamp}_${fileToUpload.name}`;
      const storagePath = `companyFiles/${fileName}`;
      const storageRef = ref(storage, storagePath);

      const uploadTask = uploadBytesResumable(storageRef, fileToUpload);

      return new Promise<void>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            if (onProgress) onProgress(progress);
          },
          (error) => {
            console.error("Erro no upload:", error);
            showError(`Erro ao fazer upload: ${error.message}`);
            reject(error);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

              const fileData = {
                fileName: file.name,
                fileUrl: downloadURL,
                fileSize: file.size,
                uploadedAt: timestamp,
                fileType: file.type,
                uploadedByUid: currentUser.uid,
                uploadedByName: userProfile?.displayName || currentUser.email || "Usuário",
                storagePath: storagePath,
                folderId: folderId, // NOVO: Associa arquivo à pasta
              };

              await addDoc(collection(db, 'companyFiles'), fileData);
              invalidateFilesCache(folderId); // Invalidate cache after upload
              showSuccess("Arquivo enviado com sucesso!");
              resolve();
            } catch (error) {
              console.error("Erro ao salvar metadados:", error);
              showError("Erro ao salvar informações do arquivo.");
              reject(error);
            }
          }
        );
      });
    } catch (error: any) {
      console.error("Erro ao fazer upload:", error);
      showError(`Erro ao fazer upload: ${error.message}`);
      throw error;
    }
  };

  // --- OPTIMIZED: Cache for company files and folders ---
  let companyFilesCache: { [key: string]: { data: CompanyFile[]; timestamp: number } } = {};
  let companyFoldersCache: { [key: string]: { data: CompanyFolder[]; timestamp: number } } = {};
  const FILES_CACHE_DURATION = 2 * 60 * 1000; // 2 minutes cache for files/folders

  // --- OPTIMIZED: Direct Firestore query with caching ---
  const getCompanyFiles = async (folderId: string | null): Promise<CompanyFile[]> => {
    try {
      const cacheKey = folderId || 'root';
      const now = Date.now();
      
      // Check cache first
      if (companyFilesCache[cacheKey] && (now - companyFilesCache[cacheKey].timestamp) < FILES_CACHE_DURATION) {
        console.log("getCompanyFiles: Retornando dados do cache para pasta:", cacheKey);
        return companyFilesCache[cacheKey].data;
      }

      console.log("getCompanyFiles: Buscando do Firestore para pasta:", cacheKey);
      
      // Direct Firestore query (Firestore Rules handle permissions)
      const filesQuery = query(
        collection(db, 'companyFiles'),
        where('folderId', '==', folderId),
        orderBy('uploadedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(filesQuery);
      const files: CompanyFile[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as CompanyFile));
      
      // Update cache
      companyFilesCache[cacheKey] = {
        data: files,
        timestamp: now
      };
      
      console.log("getCompanyFiles: Retornados", files.length, "arquivos e armazenados em cache");
      return files;
    } catch (error: any) {
      console.error("Erro ao buscar arquivos:", error);
      showError(error.message || "Erro ao buscar arquivos.");
      throw error;
    }
  };
  // --- END OPTIMIZED ---

  // Helper to invalidate files cache when files are added/deleted
  const invalidateFilesCache = (folderId: string | null) => {
    const cacheKey = folderId || 'root';
    delete companyFilesCache[cacheKey];
    console.log("Cache de arquivos invalidado para pasta:", cacheKey);
  };

  // SECURITY FIX: Generate secure URL for company file with folder permission validation
  const getCompanyFileUrl = async (fileId: string): Promise<string> => {
    try {
      console.log("getCompanyFileUrl: Gerando URL segura para arquivo:", fileId);
      
      // Use secure Cloud Function that validates folder permissions before generating URL
      const result = await callGetCompanyFileUrl({ fileId });
      
      console.log("getCompanyFileUrl: URL gerada com sucesso");
      return result.data.url;
    } catch (error: any) {
      console.error("Erro ao gerar URL do arquivo:", error);
      showError(error.message || "Erro ao acessar arquivo.");
      throw error;
    }
  };

  const deleteCompanyFile = async (fileId: string) => {
    if (!currentUser) {
      showError("Você precisa estar logado para excluir arquivos.");
      return;
    }
    
    if (userRole !== "admin" && userRole !== "manager") {
      showError("Permissão negada. Apenas administradores e gestores podem excluir arquivos da empresa.");
      return;
    }

    console.log("deleteCompanyFile: Iniciando exclusão do arquivo:", fileId);
    
    try {
      // Primeiro, busca o arquivo para obter informações sobre o storage
      console.log("deleteCompanyFile: Buscando informações do arquivo...");
      const fileRef = doc(db, "companyFiles", fileId);
      const fileSnap = await getDoc(fileRef);
      
      if (!fileSnap.exists()) {
        showError("Arquivo não encontrado.");
        return;
      }
      
      const fileData = fileSnap.data();
      console.log("deleteCompanyFile: Dados do arquivo:", fileData);
      
      // Tenta usar a Cloud Function primeiro
      try {
        console.log("deleteCompanyFile: Tentando usar Cloud Function...");
        const result = await callDeleteCompanyFile({ fileId });
        console.log("deleteCompanyFile: Resposta da Cloud Function:", result.data);
        
        if (result.data.success) {
          console.log("deleteCompanyFile: Exclusão bem-sucedida via Cloud Function");
          showSuccess(result.data.message);
          return;
        } else {
          console.warn("deleteCompanyFile: Cloud Function falhou, tentando método alternativo");
        }
      } catch (cloudFunctionError) {
        console.warn("deleteCompanyFile: Erro na Cloud Function, tentando método alternativo:", cloudFunctionError);
      }
      
      // Método alternativo: exclusão direta
      console.log("deleteCompanyFile: Usando método alternativo - exclusão direta");
      
      // Exclui o arquivo do Storage se houver storagePath
      if (fileData.storagePath) {
        try {
          console.log("deleteCompanyFile: Excluindo arquivo do Storage:", fileData.storagePath);
          const storageRef = ref(storage, fileData.storagePath);
          await deleteObject(storageRef);
          console.log("deleteCompanyFile: Arquivo excluído do Storage");
        } catch (storageError) {
          console.warn("deleteCompanyFile: Erro ao excluir do Storage (pode não existir):", storageError);
        }
      }
      
      // Exclui o documento do Firestore
      console.log("deleteCompanyFile: Excluindo documento do Firestore");
      await deleteDoc(fileRef);
      console.log("deleteCompanyFile: Documento excluído do Firestore");
      
      invalidateFilesCache(fileData.folderId || null); // Invalidate cache after deletion
      showSuccess("Arquivo da empresa excluído com sucesso!");
      
    } catch (error: any) {
      console.error("Erro ao excluir arquivo da empresa:", error);
      showError(error.message || "Falha ao excluir arquivo da empresa.");
      throw error; // Re-throw para que o erro seja capturado no componente
    }
  };

  // ==================== FUNÇÕES DE PASTAS ====================

  const createFolder = async (
    name: string, 
    parentId: string | null, 
    isPrivate: boolean = false, 
    authorizedUsers: string[] = []
  ): Promise<string> => {
    if (!currentUser || (userRole !== 'admin' && userRole !== 'manager')) {
      throw new Error('Apenas administradores e gerentes podem criar pastas');
    }

    try {
      const folderData = {
        name,
        parentId,
        createdAt: Date.now(),
        createdBy: currentUser.uid,
        createdByName: userProfile?.displayName || currentUser.email || 'Usuário',
        order: Date.now(), // Usar timestamp como ordem inicial
        isPrivate,
        authorizedUsers: isPrivate ? authorizedUsers : [],
      };

      const docRef = await addDoc(collection(db, 'companyFolders'), folderData);
      invalidateFoldersCache(parentId); // Invalidate cache after creation
      showSuccess(`Pasta "${name}" criada com sucesso!`);
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar pasta:', error);
      showError('Erro ao criar pasta');
      throw error;
    }
  };

  const renameFolder = async (folderId: string, newName: string): Promise<void> => {
    if (!currentUser || (userRole !== 'admin' && userRole !== 'manager')) {
      throw new Error('Apenas administradores e gerentes podem renomear pastas');
    }

    try {
      const folderRef = doc(db, 'companyFolders', folderId);
      
      // SECURITY FIX: Validate ownership before rename
      const folderDoc = await getDoc(folderRef);
      if (!folderDoc.exists()) {
        showError('Pasta não encontrada.');
        throw new Error('Pasta não encontrada');
      }
      
      const folderData = folderDoc.data();
      
      // Only admin or folder creator can rename
      if (userRole !== 'admin' && folderData.createdBy !== currentUser.uid) {
        showError('Você só pode renomear pastas que você criou.');
        throw new Error('Permissão negada');
      }
      
      await updateDoc(folderRef, { name: newName });
      invalidateFoldersCache(folderData.parentId || null); // Invalidate cache after rename
      showSuccess(`Pasta renomeada para "${newName}"`);
    } catch (error) {
      console.error('Erro ao renomear pasta:', error);
      if (error instanceof Error && error.message !== 'Permissão negada' && error.message !== 'Pasta não encontrada') {
        showError('Erro ao renomear pasta');
      }
      throw error;
    }
  };

  const updateFolderPermissions = async (
    folderId: string, 
    isPrivate: boolean, 
    authorizedUsers: string[]
  ): Promise<void> => {
    if (!currentUser || (userRole !== 'admin' && userRole !== 'manager')) {
      throw new Error('Apenas administradores e gerentes podem alterar permissões');
    }

    try {
      const folderRef = doc(db, 'companyFolders', folderId);
      
      // SECURITY FIX: Validate ownership before updating permissions
      const folderDoc = await getDoc(folderRef);
      if (!folderDoc.exists()) {
        showError('Pasta não encontrada.');
        throw new Error('Pasta não encontrada');
      }
      
      const folderData = folderDoc.data();
      
      // Only admin or folder creator can update permissions
      if (userRole !== 'admin' && folderData.createdBy !== currentUser.uid) {
        showError('Você só pode alterar permissões de pastas que você criou.');
        throw new Error('Permissão negada');
      }
      
      await updateDoc(folderRef, { 
        isPrivate,
        authorizedUsers: isPrivate ? authorizedUsers : []
      });
      invalidateFoldersCache(folderData.parentId || null); // Invalidate cache after permission update
      showSuccess('Permissões atualizadas com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar permissões:', error);
      if (error instanceof Error && error.message !== 'Permissão negada' && error.message !== 'Pasta não encontrada') {
        showError('Erro ao atualizar permissões');
      }
      throw error;
    }
  };

  const deleteFolder = async (folderId: string): Promise<void> => {
    if (!currentUser || userRole !== 'admin') {
      throw new Error('Apenas administradores podem excluir pastas');
    }

    try {
      // Get folder data first to know parent for cache invalidation
      const folderDoc = await getDoc(doc(db, 'companyFolders', folderId));
      const folderData = folderDoc.exists() ? folderDoc.data() : null;
      const parentId = folderData?.parentId || null;

      // 1. Buscar todos os arquivos dentro da pasta
      const filesQuery = query(
        collection(db, 'companyFiles'),
        where('folderId', '==', folderId)
      );
      const filesSnapshot = await getDocs(filesQuery);

      // 2. Excluir todos os arquivos
      const deletePromises = filesSnapshot.docs.map(async (fileDoc) => {
        const fileData = fileDoc.data();
        // Excluir do Storage
        if (fileData.storagePath) {
          const fileRef = ref(storage, fileData.storagePath);
          await deleteObject(fileRef).catch((err) => console.warn("Erro ao excluir arquivo do Storage:", err));
        }
        // Excluir do Firestore
        await deleteDoc(doc(db, 'companyFiles', fileDoc.id));
      });

      await Promise.all(deletePromises);

      // 3. Excluir a pasta
      await deleteDoc(doc(db, 'companyFolders', folderId));

      // Invalidate caches
      invalidateFoldersCache(parentId); // Invalidate parent folder cache
      invalidateFilesCache(folderId); // Invalidate files cache for this folder

      showSuccess('Pasta e arquivos excluídos com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir pasta:', error);
      showError('Erro ao excluir pasta');
      throw error;
    }
  };

  // --- OPTIMIZED: Direct Firestore query with caching ---
  const getFolders = async (parentId: string | null): Promise<CompanyFolder[]> => {
    if (!currentUser) return [];

    try {
      const cacheKey = parentId || 'root';
      const now = Date.now();
      
      // Check cache first
      if (companyFoldersCache[cacheKey] && (now - companyFoldersCache[cacheKey].timestamp) < FILES_CACHE_DURATION) {
        console.log("getFolders: Retornando dados do cache para pasta:", cacheKey);
        return companyFoldersCache[cacheKey].data;
      }

      console.log("getFolders: Buscando do Firestore para pasta:", cacheKey);
      
      // Direct Firestore query (Firestore Rules handle permissions)
      const foldersQuery = query(
        collection(db, 'companyFolders'),
        where('parentId', '==', parentId),
        orderBy('order', 'asc')
      );
      
      const querySnapshot = await getDocs(foldersQuery);
      const folders: CompanyFolder[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as CompanyFolder));
      
      // Update cache
      companyFoldersCache[cacheKey] = {
        data: folders,
        timestamp: now
      };
      
      console.log("getFolders: Retornadas", folders.length, "pastas e armazenadas em cache");
      return folders;
    } catch (error: any) {
      console.error('Erro ao buscar pastas:', error);
      showError(error.message || "Erro ao buscar pastas.");
      return [];
    }
  };

  // Helper to invalidate folders cache when folders are added/deleted/renamed
  const invalidateFoldersCache = (parentId: string | null) => {
    const cacheKey = parentId || 'root';
    delete companyFoldersCache[cacheKey];
    console.log("Cache de pastas invalidado para pasta:", cacheKey);
  };

  const getFolderPath = async (folderId: string | null): Promise<FolderPath[]> => {
    if (!folderId) {
      return [{ id: null, name: 'Início' }];
    }

    try {
      const path: FolderPath[] = [];
      let currentId: string | null = folderId;

      while (currentId) {
        const folderDoc = await getDoc(doc(db, 'companyFolders', currentId));
        if (!folderDoc.exists()) break;

        const folderData = folderDoc.data() as CompanyFolder;
        path.unshift({ id: currentId, name: folderData.name });
        currentId = folderData.parentId;
      }

      path.unshift({ id: null, name: 'Início' });
      return path;
    } catch (error) {
      console.error('Erro ao buscar caminho da pasta:', error);
      return [{ id: null, name: 'Início' }];
    }
  };

  const triggerImageCompression = async () => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem disparar a compactação de imagens.");
      return;
    }
    try {
      const result = await callTriggerImageCompression({});
      if (result.data.success) {
        showSuccess(result.data.message);
      } else {
        showError(result.data.message);
      }
    } catch (error) {
      console.error("Erro ao chamar Cloud Function triggerImageCompression:", error);
      showError("Falha ao disparar compactação de imagens.");
    }
  };

  const assignUserToMyTeam = async (userUid: string, managerUid: string) => {
    if (!currentUser || (!userProfile?.managerUid && userRole !== "admin")) {
      showError("Permissão negada. Apenas gestores ou administradores podem atribuir usuários.");
      return;
    }
    try {
      const result = await callAssignUserToManagerTeam({ userUid, managerUid });
      if (result.data.success) {
        showSuccess(result.data.message);
      } else {
        showError(result.data.message);
      }
    } catch (error: any) {
      console.error("Erro ao chamar Cloud Function assignUserToManagerTeam:", error);
      showError(error.message || "Falha ao atribuir usuário à equipe.");
    }
  };

  const removeUserFromMyTeam = async (userUid: string, managerUid: string) => {
    if (!currentUser || (!userProfile?.managerUid && userRole !== "admin")) {
      showError("Permissão negada. Apenas gestores ou administradores podem remover usuários.");
      return;
    }
    try {
      const result = await callRemoveUserFromManagerTeam({ userUid, managerUid });
      if (result.data.success) {
        showSuccess(result.data.message);
      } else {
        showError(result.data.message);
      }
    } catch (error: any) {
      console.error("Erro ao chamar Cloud Function removeUserFromMyTeam:", error);
      showError(error.message || "Falha ao remover usuário da equipe.");
    }
  };

  const scheduleBannerChange = async (
    bannerData: Omit<ScheduledBanner['bannerConfig'], 'imageUrl'> & { file?: File | null },
    scheduledAt: number,
    currentBannerImageUrl?: string | null,
  ) => {
    if (!currentUser || !userProfile || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem agendar banners.");
      return;
    }

    if (scheduledAt <= Date.now()) {
      showError("A data e hora de agendamento devem ser no futuro.");
      return;
    }

    let imageUrl: string | null = null;
    let originalImageStoragePath: string | null = null;

    try {
      if (bannerData.file) {
        const file = bannerData.file;
        originalImageStoragePath = `scheduledBannerImages/${Date.now()}_${file.name}`;
        const fileRef = ref(storage, originalImageStoragePath);
        const snapshot = await uploadBytes(fileRef, file);
        imageUrl = await getDownloadURL(snapshot.ref);
      } else if (currentBannerImageUrl) {
        imageUrl = currentBannerImageUrl;
      }

      const newScheduledBanner: Omit<ScheduledBanner, 'id'> = {
        bannerConfig: {
          imageUrl: imageUrl,
          title: bannerData.title,
          subtitle: bannerData.subtitle,
          buttonText: bannerData.buttonText,
          buttonLink: bannerData.buttonLink,
          bannerHeight: bannerData.bannerHeight,
          bannerImageStoragePath: originalImageStoragePath, // Store the storage path for scheduled banner
        },
        scheduledAt,
        status: 'pending',
        createdByUid: currentUser.uid,
        createdByName: userProfile.displayName || currentUser.email?.split('@')[0] || "Admin",
        createdAt: Date.now(),
        originalImageStoragePath: originalImageStoragePath,
      };

      await addDoc(collection(db, "scheduledBanners"), newScheduledBanner);
      showSuccess("Troca de banner agendada com sucesso!");
    } catch (error) {
      console.error("Erro ao agendar troca de banner:", error);
      showError("Falha ao agendar troca de banner.");
      throw error;
    }
  };

  const getScheduledBannerChanges = async (): Promise<ScheduledBanner[]> => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem ver banners agendados.");
      return [];
    }
    try {
      const q = query(collection(db, "scheduledBanners"), orderBy("scheduledAt", "asc"));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScheduledBanner));
    } catch (error) {
      console.error("Erro ao buscar banners agendados:", error);
      throw error;
    }
  };

  const cancelScheduledBannerChange = async (scheduledBannerId: string) => {
    if (!currentUser || userRole !== "admin") {
      showError("Permissão negada. Apenas administradores podem cancelar agendamentos.");
      return;
    }
    try {
      const scheduledBannerRef = doc(db, "scheduledBanners", scheduledBannerId);
      const scheduledBannerSnap = await getDoc(scheduledBannerRef);
      const scheduledBannerData = scheduledBannerSnap.data() as ScheduledBanner;

      if (!scheduledBannerData) {
        showError("Agendamento de banner não encontrado.");
        return;
      }

      if (scheduledBannerData.status !== 'pending') {
        showError("Não é possível cancelar um banner que não está pendente.");
        return;
      }

      if (scheduledBannerData.originalImageStoragePath) {
        const imageRef = ref(storage, scheduledBannerData.originalImageStoragePath);
        await deleteObject(imageRef).catch((err) => console.warn("Could not delete scheduled banner image from storage:", err));
      }

      await deleteDoc(scheduledBannerRef);
      showSuccess("Agendamento de banner cancelado com sucesso!");
    } catch (error) {
      console.error("Erro ao cancelar agendamento de banner:", error);
      showError("Falha ao cancelar agendamento de banner.");
      throw error;
    }
  };

  // ===== SCHEDULED POSTS FUNCTIONS =====
  
  const createScheduledPost = async (
    content: string,
    scheduledDate: number,
    file?: File | null,
    fileType?: 'image' | 'document' | null
  ) => {
    if (!currentUser || !userProfile) {
      showError("Você precisa estar logado para agendar posts.");
      throw new Error("User not authenticated");
    }

    try {
      let imageUrl: string | null = null;
      let documentUrl: string | null = null;
      let fileName: string | null = null;
      let storagePath: string | null = null;

      // Upload de arquivo se fornecido
      if (file && fileType) {
        const timestamp = Date.now();
        const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `scheduled_posts/${currentUser.uid}/${timestamp}_${sanitizedFileName}`;
        const fileRef = ref(storage, filePath);
        
        await uploadBytes(fileRef, file);
        const downloadURL = await getDownloadURL(fileRef);
        
        storagePath = filePath;
        fileName = file.name;
        
        if (fileType === 'image') {
          imageUrl = downloadURL;
        } else {
          documentUrl = downloadURL;
        }
      }

      // Criar documento no Firestore
      const scheduledPostData = {
        content,
        authorUid: currentUser.uid,
        authorName: userProfile.displayName || currentUser.email || 'Usuário',
        authorPhotoURL: userProfile.photoURL || null,
        authorPosition: userProfile.position || null,
        scheduledDate,
        type: 'manual' as const,
        status: 'pending' as const,
        imageUrl,
        documentUrl,
        fileName,
        storagePath,
        createdAt: Date.now(),
        publishedAt: null,
      };

      await addDoc(collection(db, 'scheduledPosts'), scheduledPostData);
      showSuccess("Post agendado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar post agendado:", error);
      showError("Falha ao agendar post.");
      throw error;
    }
  };

  const getScheduledPosts = async () => {
    if (!currentUser || userRole !== 'admin') {
      throw new Error("Apenas administradores podem ver posts agendados");
    }

    try {
      const q = query(
        collection(db, 'scheduledPosts'),
        orderBy('scheduledDate', 'desc')
      );
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error("Erro ao buscar posts agendados:", error);
      throw error;
    }
  };

  const cancelScheduledPost = async (postId: string) => {
    if (!currentUser || userRole !== 'admin') {
      showError("Apenas administradores podem cancelar posts agendados.");
      throw new Error("Unauthorized");
    }

    try {
      const postRef = doc(db, 'scheduledPosts', postId);
      const postSnap = await getDoc(postRef);

      if (!postSnap.exists()) {
        showError("Post agendado não encontrado.");
        throw new Error("Post not found");
      }

      const postData = postSnap.data();

      // Deletar arquivo do storage se existir
      if (postData.storagePath) {
        const fileRef = ref(storage, postData.storagePath);
        await deleteObject(fileRef).catch(err => 
          console.warn("Could not delete scheduled post file from storage:", err)
        );
      }

      // Atualizar status para cancelado
      await updateDoc(postRef, {
        status: 'cancelled'
      });

      showSuccess("Post agendado cancelado com sucesso!");
    } catch (error) {
      console.error("Erro ao cancelar post agendado:", error);
      showError("Falha ao cancelar post agendado.");
      throw error;
    }
  };

  const checkAndCreateBirthdayPosts = async (): Promise<number> => {
    if (!currentUser || userRole !== 'admin') {
      showError("Apenas administradores podem verificar aniversários.");
      throw new Error("Unauthorized");
    }

    try {
      // Buscar todos os usuários
      const usersQuery = query(collection(db, 'userProfiles'));
      const usersSnapshot = await getDocs(usersQuery);
      
      // Buscar todos os posts de aniversário já criados
      const existingPostsQuery = query(
        collection(db, 'scheduledPosts'),
        where('type', '==', 'birthday')
      );
      const existingPostsSnapshot = await getDocs(existingPostsQuery);
      
      // Criar um Set com os UIDs que já têm posts de aniversário este ano
      const currentYear = new Date().getFullYear();
      const existingBirthdayUserIds = new Set<string>();
      
      existingPostsSnapshot.docs.forEach(doc => {
        const postData = doc.data();
        const scheduledDate = new Date(postData.scheduledDate);
        
        // Verifica se o post é do ano atual
        if (scheduledDate.getFullYear() === currentYear && postData.metadata?.birthdayUserId) {
          existingBirthdayUserIds.add(postData.metadata.birthdayUserId);
        }
      });
      
      const today = new Date();
      const currentMonth = today.getMonth();
      
      let createdCount = 0;

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data() as UserProfile;
        
        if (!userData.birthday || !userData.uid) continue;

        // Pula se já existe post para este usuário este ano
        if (existingBirthdayUserIds.has(userData.uid)) continue;

        const birthDate = new Date(userData.birthday);
        
        // Verifica se o aniversário é no mês atual
        if (birthDate.getMonth() === currentMonth) {
          // Data do aniversário no ano atual
          const birthdayThisYear = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
          birthdayThisYear.setHours(0, 0, 0, 0);
          
          // Criar post de aniversário
          const birthdayContent = `🎉🎂 Feliz Aniversário, ${userData.displayName || userData.email?.split('@')[0]}! 🎂🎉

Hoje é um dia especial! Toda a equipe da Tecnolog deseja um feliz aniversário repleto de alegrias, realizações e momentos inesquecíveis.

Que este novo ano de vida seja cheio de sucesso, saúde e felicidade!

Parabéns! 🎈🎊`;

          // Usar foto WebP otimizada
          let photoURL = userData.photoURL;
          if (photoURL && !photoURL.includes('.webp')) {
            if (photoURL.includes('firebasestorage.googleapis.com')) {
              const url = new URL(photoURL);
              url.searchParams.set('format', 'webp');
              photoURL = url.toString();
            }
          }

          const scheduledPostData = {
            content: birthdayContent,
            authorUid: 'system',
            authorName: 'Tecnolog',
            authorPhotoURL: photoURL,
            authorPosition: userData.position || null,
            scheduledDate: birthdayThisYear.getTime(),
            type: 'birthday' as const,
            status: 'pending' as const,
            imageUrl: null,
            documentUrl: null,
            fileName: null,
            storagePath: null,
            createdAt: Date.now(),
            publishedAt: null,
            metadata: {
              birthdayUserId: userData.uid
            }
          };

          await addDoc(collection(db, 'scheduledPosts'), scheduledPostData);
          createdCount++;
        }
      }

      return createdCount;
    } catch (error) {
      console.error("Erro ao verificar aniversários:", error);
      showError("Falha ao verificar aniversários.");
      throw error;
    }
  };

  // Função para publicar posts agendados automaticamente (via Cloud Function)
  const publishScheduledPosts = async () => {
    // Apenas Admin pode publicar posts agendados
    if (!currentUser) {
      console.log('publishScheduledPosts: Usuário não autenticado');
      showError("Você precisa estar logado.");
      return;
    }
    
    // Verificar role direto do userProfile (mais confiável que o token)
    if (!userProfile || userProfile.role !== 'admin') {
      console.log('publishScheduledPosts: Usuário não é admin', { role: userProfile?.role });
      showError("Apenas administradores podem publicar posts.");
      return;
    }
    
    try {
      console.log('publishScheduledPosts: Chamando Cloud Function para publicar posts...');
      
      // Chama a Cloud Function que faz a publicação no servidor
      const result = await callPublishScheduledPosts();
      console.log('publishScheduledPosts: Cloud Function executada:', result.data);
      
      if (result.data.publishedCount > 0) {
        showSuccess(`${result.data.publishedCount} post(s) publicado(s) com sucesso!`);
      } else {
        showSuccess('Nenhum post pendente para publicar no momento.');
      }
    } catch (error) {
      console.error("Erro ao publicar posts agendados:", error);
      showError("Erro ao publicar posts agendados.");
      throw error;
    }
  };

  const value = {
    currentUser,
    userRole,
    userProfile,
    loadingAuth,
    is2FAVerified,
    set2FAVerified,
    updateUserProfile,
    uploadProfilePicture,
    deleteProfilePicture,
    getAllUserProfiles,
    updateAnyUserProfile,
    updateUserRole,
    updateUserManager,
    deleteUserProfile,
    createPost,
    getPosts,
    getPostById,
    subscribeToPosts,
    deletePost,
    updatePost,
    reportPost,
    reportComment,
    getReports,
    updateReportStatus,
    deleteReport,
    toggleReaction,
    getUserReaction,
    getUsersForReaction,
    addCommentToPost,
    getCommentsForPost,
    deleteComment,
    toggleCommentReaction,
    getCommentReaction,
    createEvent,
    updateEvent,
    getEvents,
    getEventById,
    deleteEvent,
    saveBannerConfig,
    getBannerConfig,
    deleteBannerImage,
    getUserDisplayName,
    submitOvertimeRequest,
    submitVacationRequest,
    getManagers,
    createInAppNotification,
    getUsersByRole,
    send2FACodeEmail,
    verify2FACode,
    logout,
    sendTestEmail,
    uploadPrivateFile,
    getPrivateFiles,
    getPrivateFileUrl, // SECURITY FIX: Generate temporary URLs
    deletePrivateFile,
    createAnnouncement,
    getAnnouncements,
    updateAnnouncement,
    deleteAnnouncement,
    uploadCompanyFile,
    getCompanyFiles,
    getCompanyFileUrl,
    deleteCompanyFile,
    createFolder,
    renameFolder,
    updateFolderPermissions,
    deleteFolder,
    getFolders,
    getFolderPath,
    addDevice,
    getDevices,
    removeDevice,
    triggerImageCompression,
    getUserProfileByUid,
    getHRRequestsForUser,
    getHRRequestsForManager,
    getAllHRRequests,
    updateHRRequestStatus,
    addReplyToHRRequest,
    getRepliesForHRRequest,
    requestNotificationPermissionAndGetToken,
    deleteMessagingToken,
    sendPushNotification,
    getNotificationsForUser,
    markNotificationAsRead,
    getUnreadNotificationsCount,
    markAllNotificationsAsRead,
    forceTokenRefreshAndLogClaims,
    testNotificationSystem,
    testSocialFeedPermissions,
    testUserPermissions,
    migratePosts,
    assignUserToMyTeam,
    removeUserFromMyTeam,
    isUserAncestor,
    scheduleBannerChange,
    getScheduledBannerChanges,
    cancelScheduledBannerChange,
    createScheduledPost,
    getScheduledPosts,
    cancelScheduledPost,
    checkAndCreateBirthdayPosts,
    publishScheduledPosts,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};