"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom"; // Importar useNavigate
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MessageCircle,
  ThumbsUp,
  Send,
  FileText,
  Trash2,
  MoreHorizontal,
  Heart,
  Lightbulb,
  Laugh,
  XCircle,
  Download,
  Edit,
  Flag,
  Image as ImageIcon,
  Sparkles, // Importado Sparkles para a reação de palmas
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { showSuccess, showError } from "../../utils/toast";
import { safeFormatDistanceToNow } from "../../utils/dateUtils";
import { cn } from "@/lib/utils";
import CommentItem from "./CommentItem";
import { useAuth, Post, UserProfile } from "../../context/AuthContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importar Tabs

interface Comment {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  content: string;
  timestamp: number;
  likeCount?: number; // New: Like count for comments
  parentId?: string; // New: For replies
  replyToAuthorName?: string; // New: For replies
}

type ReactionType = 'like' | 'clap' | 'love' | 'idea' | 'laugh'; // Removido 'heart'

const reactionIcons: { [key: string]: React.ElementType } = {
  like: ThumbsUp,
  clap: Sparkles, // Usando Sparkles para a reação de palmas
  love: Heart,
  idea: Lightbulb,
  laugh: Laugh,
  // Removido: heart: Heart,
};

const reactionColors: { [key in ReactionType]: string } = {
  like: "bg-blue-500", // Cor de fundo para o badge
  clap: "bg-green-500",
  love: "bg-red-500",
  idea: "bg-yellow-500",
  laugh: "bg-teal-500",
  // Removido: heart: "bg-red-500",
};

const reactionDisplayNames: { [key in ReactionType]: string } = {
  like: "Curtir",
  clap: "Palmas",
  love: "Amei",
  idea: "Genial",
  laugh: "Divertido",
  // Removido: heart: "Amei",
};

const reportReasons = [
  "Assédio", "Fraude ou golpe", "Spam", "Desinformação", "Discurso de ódio",
  "Ameaças ou violência", "Auto-mutilação", "Conteúdo gráfico", "Organizações perigosas ou extremistas",
  "Conteúdo sexual", "Conta falsa", "Conta invadida", "Exploração infantil",
  "Produtos e serviços ilegais", "Violação de direitos autorais"
];

interface PostItemProps {
  post: Post;
  currentUserUid: string | undefined;
  userRole: string | null;
  isAdmin: boolean;
  getInitials: (email: string | null) => string;
  onDeletePost: (postId: string, imageUrl?: string | null, documentUrl?: string | null) => Promise<void>;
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
  toggleReaction: (postId: string, reactionType: ReactionType) => Promise<{ newLikeCount: number; newReactions: Record<ReactionType, number>; userReaction: ReactionType | null }>;
  getUserReaction: (postId: string, userId: string) => Promise<ReactionType | null>;
  getUsersForReaction: (postId: string, reactionType: ReactionType) => Promise<UserProfile[]>; // NOVO: Adicionado ao tipo
  addCommentToPost: (postId: string, content: string, parentId?: string, replyToAuthorName?: string) => Promise<{ newComment: Comment; newCommentCount: number }>; // Modified to return Comment and new count
  getCommentsForPost: (postId: string) => Promise<Comment[]>;
  deleteComment: (postId: string, commentId: string) => Promise<{ deletedCommentId: string; newCommentCount: number }>; // Modified to return commentId and new count
  toggleCommentReaction: (postId: string, commentId: string) => Promise<{ newLikeCount: number; userReaction: 'heart' | null }>; // New
  getCommentReaction: (postId: string, commentId: string, userId: string) => Promise<'heart' | null>;
  onImageClick: (imageUrl: string) => void;
  onPostUpdated: (updatedPost: Post) => void; // NOVO: Callback para atualização do post
  isSinglePostView?: boolean; // NOVO: Prop para indicar se está na página de post único
}

const PostItem: React.FC<PostItemProps> = React.memo(
  ({
    post,
    currentUserUid,
    userRole,
    isAdmin,
    getInitials,
    onDeletePost,
    updatePost,
    reportPost,
    reportComment,
    toggleReaction,
    getUserReaction,
    getUsersForReaction,
    addCommentToPost,
    getCommentsForPost,
    deleteComment,
    onImageClick,
    toggleCommentReaction,
    getCommentReaction,
    onPostUpdated, // NOVO: Desestruturado
    isSinglePostView = false, // NOVO: Valor padrão
  }) => {
    const { currentUser, userProfile } = useAuth();
    const navigate = useNavigate();
    
    // State to control comments visibility in the feed view only
    const [feedCommentsOpen, setFeedCommentsOpen] = useState(false);
    
    // Derived state for overall comments visibility
    // Comments are always visible if it's a single post view, otherwise controlled by feedCommentsOpen
    const commentsVisible = isSinglePostView || feedCommentsOpen;

    const [comments, setComments] = useState<Comment[]>([]);
    const [newCommentContent, setNewCommentContent] = useState("");
    const [userReaction, setUserReaction] = useState<ReactionType | null>(null);
    const [currentReactions, setCurrentReactions] = useState<Record<string, number>>(post.reactions);
    const [currentLikeCount, setCurrentLikeCount] = useState(post.likeCount);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [replyingToCommentId, setReplyingToCommentId] = useState<string | undefined>(undefined);
    const [replyingToCommentAuthor, setReplyingToCommentAuthor] = useState<string | undefined>(undefined);

    // NOVO: Estados para o resumo das reações no post
    const [summaryReactorsList, setSummaryReactorsList] = useState<UserProfile[]>([]);
    const [loadingSummaryReactors, setLoadingSummaryReactors] = useState(false);

    // Estados para o novo diálogo de reações
    const [isReactionsDialogOpen, setIsReactionsDialogOpen] = useState(false);
    const [selectedReactionTab, setSelectedReactionTab] = useState<'all' | ReactionType>('all');
    const [dialogUsersList, setDialogUsersList] = useState<UserProfile[]>([]);
    const [loadingDialogUsers, setLoadingDialogUsers] = useState(false);

    // Map para armazenar usuários por tipo de reação para as abas do diálogo
    const [reactionUsers, setReactionUsers] = useState<Record<ReactionType, UserProfile[]>>({
      like: [], clap: [], love: [], idea: [], laugh: [] // Removido 'heart'
    });
    const [loadingReactionUsers, setLoadingReactionUsers] = useState<Record<ReactionType, boolean>>({
      like: false, clap: false, love: false, idea: false, laugh: false // Removido 'heart'
    });

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editContent, setEditContent] = useState(post.content);
    const [editFile, setEditFile] = useState<File | null>(null);
    const [editFilePreview, setEditFilePreview] = useState<string | null>(post.imageUrl || null);
    const [editFileType, setEditFileType] = useState<'image' | 'document' | null>(post.imageUrl ? 'image' : (post.documentUrl ? 'document' : null));
    const [removeExistingEditImage, setRemoveExistingEditImage] = useState(false);
    const [removeExistingEditDocument, setRemoveExistingEditDocument] = useState(false);
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [editUploadProgress, setEditUploadProgress] = useState(0);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
    const [selectedReportReason, setSelectedReportReason] = useState<string | null>(null);
    const [additionalReportInfo, setAdditionalReportInfo] = useState("");
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);

    const POST_CHAR_LIMIT = 3000;
    const COMMENT_CHAR_LIMIT = 500;

    const isAuthor = currentUserUid === post.authorUid;

    // Helper para obter usuários únicos de uma lista
    const getUniqueUsers = (users: UserProfile[]) => {
      const uniqueUids = new Set<string>();
      const uniqueUsers: UserProfile[] = [];
      for (const user of users) {
        if (!uniqueUids.has(user.uid)) {
          uniqueUids.add(user.uid);
          uniqueUsers.push(user);
        }
      }
      return uniqueUsers;
    };

    useEffect(() => {
      const fetchUserReaction = async () => {
        if (currentUserUid) {
          const reaction = await getUserReaction(post.id, currentUserUid);
          setUserReaction(reaction);
        }
      };
      fetchUserReaction();
    }, [post.id, currentUserUid, getUserReaction]);

    // NOVO: Efeito para carregar a lista de reagentes para o resumo do post
    useEffect(() => {
      const fetchSummaryReactors = async () => {
        setLoadingSummaryReactors(true);
        try {
          let allReactors: UserProfile[] = [];
          for (const reactionType of Object.keys(currentReactions) as ReactionType[]) {
            if (currentReactions[reactionType] > 0) {
              const usersForType = await getUsersForReaction(post.id, reactionType);
              allReactors = [...allReactors, ...usersForType];
            }
          }
          setSummaryReactorsList(getUniqueUsers(allReactors));
        } catch (error) {
          console.error("Erro ao buscar todos os reagentes para o resumo:", error);
        } finally {
          setLoadingSummaryReactors(false);
        }
      };

      // Apenas busca se houver alguma reação
      if (Object.values(currentReactions).some(count => count > 0)) {
        fetchSummaryReactors();
      } else {
        setSummaryReactorsList([]); // Limpa se não houver reações
      }
    }, [post.id, currentReactions, getUsersForReaction]); // Dependência de currentReactions

    // Efeito para carregar os usuários para o diálogo de reações (abas)
    useEffect(() => {
      const fetchReactorsForDialog = async () => {
        if (!isReactionsDialogOpen) {
          setDialogUsersList([]);
          return;
        }

        setLoadingDialogUsers(true);
        try {
          if (selectedReactionTab === 'all') {
            // Para a aba 'Todas', usa a lista já carregada para o resumo
            setDialogUsersList(summaryReactorsList);
          } else {
            const usersForType = await getUsersForReaction(post.id, selectedReactionTab);
            setDialogUsersList(usersForType);
          }
        } catch (error) {
          console.error("Erro ao carregar usuários para o diálogo de reações:", error);
          showError("Erro ao carregar lista de reagentes.");
          setDialogUsersList([]);
        } finally {
          setLoadingDialogUsers(false);
        }
      };

      fetchReactorsForDialog();
    }, [isReactionsDialogOpen, selectedReactionTab, post.id, currentReactions, getUsersForReaction, summaryReactorsList]);


    const fetchComments = useCallback(async () => {
      try {
        const fetchedComments = await getCommentsForPost(post.id);
        setComments(fetchedComments);
      } catch (error) {
        showError("Erro ao carregar comentários.");
        console.error("Erro ao buscar comentários:", error);
      }
    }, [post.id, getCommentsForPost]);

    // Effect to fetch comments initially when commentsVisible becomes true
    // This covers both initial load of SinglePostPage and opening comments in feed
    useEffect(() => {
      if (commentsVisible) {
        fetchComments();
      }
    }, [commentsVisible, fetchComments]); // Depend on commentsVisible (derived)

    const handleToggleComments = useCallback(async (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (isSinglePostView) {
        // In single post view, comments are always visible.
        // Clicking the button should re-fetch comments.
        await fetchComments(); // Re-fetch comments on click in single post view
      } else {
        // In feed view, toggle local state
        setFeedCommentsOpen((prev) => !prev);
      }
    }, [isSinglePostView, fetchComments]);

    const handleAddComment = useCallback(async () => {
      if (!newCommentContent.trim()) {
        showError("O comentário não pode estar vazio.");
        return;
      }
      try {
        const { newComment, newCommentCount } = await addCommentToPost(post.id, newCommentContent, replyingToCommentId, replyingToCommentAuthor);
        setComments((prevComments) => [...prevComments, newComment]);
        setNewCommentContent("");
        setReplyingToCommentId(undefined);
        setReplyingToCommentAuthor(undefined);
      } catch (error: any) {
        showError(`Erro ao adicionar comentário: ${error.message}`);
      }
    }, [post.id, newCommentContent, replyingToCommentId, replyingToCommentAuthor, addCommentToPost]);

    const handleDeleteComment = useCallback(async (commentId: string) => {
      try {
        const { deletedCommentId, newCommentCount } = await deleteComment(post.id, commentId);
        setComments((prevComments) => prevComments.filter((comment) => comment.id !== deletedCommentId));
      } catch (error: any) {
        showError(`Erro ao excluir comentário: ${error.message}`);
      }
    }, [post.id, deleteComment]);

    const handleToggleReaction = useCallback(async (reactionType: ReactionType, e?: React.MouseEvent) => {
      e?.stopPropagation(); // Evita que o clique na reação propague para o container do post
      if (!currentUserUid) {
        showError("Você precisa estar logado para reagir.");
        return { newLikeCount: 0, newReactions: {} as Record<ReactionType, number>, userReaction: null };
      }

      const prevUserReaction = userReaction;
      const prevCurrentReactions = { ...currentReactions };
      const prevCurrentLikeCount = currentLikeCount;

      let optimisticUserReaction: ReactionType | null;
      let optimisticCurrentReactions = { ...currentReactions };
      let optimisticCurrentLikeCount = currentLikeCount;

      if (userReaction === reactionType) {
        optimisticUserReaction = null;
        optimisticCurrentReactions[reactionType] = Math.max(0, (optimisticCurrentReactions[reactionType] || 0) - 1);
        optimisticCurrentLikeCount = Math.max(0, optimisticCurrentLikeCount - 1);
      } else {
        if (userReaction) {
          optimisticCurrentReactions[userReaction] = Math.max(0, (optimisticCurrentReactions[userReaction] || 0) - 1);
        } else {
          optimisticCurrentLikeCount += 1;
        }
        optimisticUserReaction = reactionType;
        optimisticCurrentReactions[reactionType] = (optimisticCurrentReactions[reactionType] || 0) + 1;
      }

      setUserReaction(optimisticUserReaction);
      setCurrentReactions(optimisticCurrentReactions);
      setCurrentLikeCount(optimisticCurrentLikeCount);
      setPopoverOpen(false);

      try {
        await toggleReaction(post.id, reactionType);
      } catch (error) {
        setUserReaction(prevUserReaction);
        setCurrentReactions(prevCurrentReactions);
        setCurrentLikeCount(prevCurrentLikeCount);
        showError("Falha ao reagir ao post. Tente novamente.");
        console.error("Erro ao alternar reação:", error);
      }
    }, [post.id, currentUserUid, userReaction, currentReactions, currentLikeCount, toggleReaction]);

    const handleReplyToComment = useCallback((commentId: string, authorName: string) => {
      setReplyingToCommentId(commentId);
      setReplyingToCommentAuthor(authorName);
      setNewCommentContent("");
      // Ensure comments are visible when replying
      if (!commentsVisible) {
        setFeedCommentsOpen(true); // Use setFeedCommentsOpen for feed view
      }
      const commentInput = document.getElementById(`comment-input-${post.id}`);
      if (commentInput) {
        commentInput.focus();
      }
    }, [post.id, commentsVisible]);

    const handleEditClick = (e: React.MouseEvent) => {
      e.stopPropagation(); // Evita que o clique no dropdown propague para o container do post
      setEditContent(post.content);
      setEditFile(null);
      setEditFilePreview(post.imageUrl || null);
      setEditFileType(post.imageUrl ? 'image' : (post.documentUrl ? 'document' : null));
      setRemoveExistingEditImage(false);
      setRemoveExistingEditDocument(false);
      setIsEditDialogOpen(true);
    };

    const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setEditFile(file);
        if (file.type.startsWith('image/')) {
          setEditFileType('image');
          setEditFilePreview(URL.createObjectURL(file));
          setRemoveExistingEditImage(false);
          setRemoveExistingEditDocument(true);
        } else {
          setEditFileType('document');
          setEditFilePreview(null);
          setRemoveExistingEditDocument(false);
          setRemoveExistingEditImage(true);
        }
      } else {
        setEditFile(null);
        setEditFilePreview(post.imageUrl || null);
        setEditFileType(post.imageUrl ? 'image' : (post.documentUrl ? 'document' : null));
        setRemoveExistingEditImage(false);
        setRemoveExistingEditDocument(false);
      }
    };

    const handleRemoveEditFile = (type: 'image' | 'document') => {
      setEditFile(null);
      setEditFilePreview(null);
      setEditFileType(null);
      if (type === 'image') {
        setRemoveExistingEditImage(true);
      } else {
        setRemoveExistingEditDocument(true);
      }
      if (editFileInputRef.current) {
        editFileInputRef.current.value = "";
      }
    };

    const handleSaveEdit = async () => {
      if (!editContent.trim() && !editFile && !post.imageUrl && !post.documentUrl) {
        showError("O post não pode ficar vazio e sem arquivo.");
        return;
      }
      setIsSavingEdit(true);
      try {
        await updatePost(
          post.id,
          editContent,
          editFile,
          editFileType,
          removeExistingEditImage,
          removeExistingEditDocument,
          (progress) => setEditUploadProgress(progress)
        );
        // NOVO: Criar um objeto de post atualizado para passar ao callback
        const updatedPostData: Post = {
          ...post,
          content: editContent,
          imageUrl: (editFileType === 'image' && editFilePreview) ? editFilePreview : (removeExistingEditImage ? null : post.imageUrl),
          documentUrl: (editFileType === 'document' && editFile) ? URL.createObjectURL(editFile) : (removeExistingEditDocument ? null : post.documentUrl),
          fileName: (editFileType === 'document' && editFile) ? editFile.name : (removeExistingEditDocument ? null : post.fileName),
          editedAt: Date.now(),
        };
        onPostUpdated(updatedPostData); // NOVO: Chamar o callback com o post atualizado
        setIsEditDialogOpen(false);
        // Removido: window.location.reload();
      } catch (error) {
        console.error("Erro ao salvar edição do post:", error);
        showError("Falha ao salvar edição do post.");
      } finally {
        setIsSavingEdit(false);
        setEditUploadProgress(0);
      }
    };

    const handleReportClick = (e: React.MouseEvent) => {
      e.stopPropagation(); // Evita que o clique no dropdown propague para o container do post
      setSelectedReportReason(null);
      setAdditionalReportInfo("");
      setIsReportDialogOpen(true);
    };

    const handleSelectReportReason = (reason: string) => {
      setSelectedReportReason(reason);
    };

    const handleSubmitReport = async () => {
      if (!selectedReportReason) {
        showError("Por favor, selecione um motivo para a denúncia.");
        return;
      }
      setIsSubmittingReport(true);
      try {
        await reportPost(post.id, selectedReportReason, additionalReportInfo);
        setIsReportDialogOpen(false);
        showSuccess("Denúncia enviada com sucesso! Agradecemos sua contribuição.");
      } catch (error) {
        console.error("Erro ao enviar denúncia:", error);
        showError("Falha ao enviar denúncia.");
      } finally {
        setIsSubmittingReport(false);
      }
    };

    // Lógica para o resumo das reações
    const sortedReactions = Object.entries(currentReactions)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);

    const displayReactionIcons = sortedReactions.slice(0, 3).map(([type]) => {
      const Icon = reactionIcons[type];
      const reactionType = type as ReactionType;
      return Icon ? (
        <div key={type} className={cn("w-5 h-5 rounded-full flex items-center justify-center text-white text-xs",
          reactionColors[reactionType]
        )}>
          {React.createElement(Icon, { className: "h-3 w-3" })}
        </div>
      ) : null;
    });

    // NOVO: Usando summaryReactorsList para o resumo
    const firstReactorNameForSummary = summaryReactorsList.length > 0 ? (summaryReactorsList[0].displayName || summaryReactorsList[0].email?.split('@')[0]) : null;
    const remainingReactorsCountForSummary = summaryReactorsList.length > 1 ? summaryReactorsList.length - 1 : 0;

    const handlePostContainerClick = useCallback(() => {
      if (!isSinglePostView) {
        navigate(`/social-feed/${post.id}`);
      }
    }, [isSinglePostView, post.id, navigate]);

    return (
      <div
        className={cn(
          "bg-card rounded-lg shadow-md",
          !isSinglePostView && "cursor-pointer hover:shadow-lg transition-shadow duration-200"
        )}
        onClick={handlePostContainerClick}
      >
        <div className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={post.authorPhotoURL || undefined} alt={post.authorName} className="object-cover" loading="lazy" />
                <AvatarFallback>{getInitials(post.authorName)}</AvatarFallback>
              </Avatar>
              <div>
                <Link to={`/users/${post.authorUid}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>
                  {post.authorName}
                </Link>
                {post.authorPosition && (
                  <p className="text-xs text-muted-foreground">{post.authorPosition}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {safeFormatDistanceToNow(post.timestamp)}
                  {post.editedAt && (
                    <span className="ml-1 text-xs text-muted-foreground italic"> (editado)</span>
                  )}
                </p>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Mais opções</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
                {isAuthor && (
                  <DropdownMenuItem onClick={handleEditClick}>
                    <Edit className="mr-2 h-4 w-4" /> Editar Post
                  </DropdownMenuItem>
                )}
                {(isAuthor || isAdmin) && (
                  <DropdownMenuItem onClick={() => onDeletePost(post.id, post.imageUrl, post.documentUrl)}>
                    <Trash2 className="mr-2 h-4 w-4" /> Excluir Post
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleReportClick}>
                  <Flag className="mr-2 h-4 w-4 text-destructive" /> Denunciar Post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="p-4 pt-0">
          <p className="mb-4 whitespace-pre-wrap">{post.content}</p>
          {post.imageUrl && (
            <div className="cursor-pointer" onClick={(e) => { e.stopPropagation(); onImageClick(post.imageUrl!); }}> {/* Stop propagation here */}
              <img src={post.imageUrl} alt="Post Image" className="mb-4 rounded-md max-h-96 w-full object-cover" loading="lazy" />
            </div>
          )}
          {post.documentUrl && (
            <div className="mb-4 flex items-center space-x-2 p-3 border rounded-md bg-secondary" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
              <FileText className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">{post.fileName || "Documento"}</span>
              <a href={post.documentUrl} target="_blank" rel="noopener noreferrer" className="ml-auto">
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" /> Baixar
                </Button>
              </a>
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
            {currentLikeCount > 0 ? (
              <Button variant="ghost" className="h-auto p-0 flex items-center space-x-1 cursor-pointer" onClick={(e) => { e.stopPropagation(); setIsReactionsDialogOpen(true); setSelectedReactionTab('all'); }}>
                <div className="flex items-center space-x-1">
                  {displayReactionIcons} {/* Usa sortedReactions, que é derivado de currentReactions */}
                </div>
                <span className="text-sm text-foreground ml-2">
                  {firstReactorNameForSummary}
                  {remainingReactorsCountForSummary > 0 && ` e mais ${remainingReactorsCountForSummary} pessoas`}
                </span>
              </Button>
            ) : (
              <span className="text-sm text-muted-foreground">Nenhuma reação ainda.</span>
            )}
            {/* NOVO: Botão de comentários agora sempre visível, mas com link para a página do post se não for a página única */}
            {isSinglePostView ? (
              <Button variant="link" size="sm" className="h-auto p-0 text-sm text-muted-foreground hover:text-primary" onClick={handleToggleComments}>
                <span>{post.commentCount} Comentários</span>
              </Button>
            ) : (
              <Link to={`/social-feed/${post.id}`} className="text-sm text-muted-foreground hover:text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
                {post.commentCount} Comentários
              </Link>
            )}
          </div>

          <div className="flex justify-around border-t border-b py-2">
            <Popover
              open={popoverOpen}
              onOpenChange={setPopoverOpen}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  className={cn(
                    "flex items-center space-x-2",
                    userReaction ? `text-${reactionColors[userReaction].replace('bg-', '')}` : ""
                  )}
                  onClick={(e) => handleToggleReaction('like', e)} // Passar o evento
                  onMouseEnter={() => setPopoverOpen(true)}
                  onMouseLeave={() => setPopoverOpen(false)}
                >
                  {userReaction && reactionIcons[userReaction] ? (
                    <>
                      {React.createElement(reactionIcons[userReaction], { className: "h-4 w-4" })}
                      <span>{reactionDisplayNames[userReaction]}</span>
                    </>
                  ) : (
                    <>
                      <ThumbsUp className="h-4 w-4" />
                      <span>{reactionDisplayNames['like']}</span>
                    </>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-auto p-2 flex gap-2"
                onMouseEnter={() => setPopoverOpen(true)}
                onMouseLeave={() => setPopoverOpen(false)}
                onClick={(e) => e.stopPropagation()} // Stop propagation here
              >
                {Object.keys(reactionIcons).map((type) => {
                  const Icon = reactionIcons[type];
                  return (
                    <Button
                      key={type}
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleToggleReaction(type as ReactionType, e)} // Passar o evento
                      className={cn(
                        userReaction === type ? "bg-muted" : "",
                        `text-${reactionColors[type as ReactionType].replace('bg-', '')}`
                      )}
                    >
                      {React.createElement(Icon, { className: "h-5 w-5" })}
                    </Button>
                  );
                })}
              </PopoverContent>
            </Popover>
            <Button variant="ghost" className="flex items-center space-x-2" onClick={handleToggleComments}>
              <MessageCircle className="h-4 w-4" />
              {isSinglePostView ? (
                <span>Recarregar Comentários</span>
              ) : (
                <span>Comentar</span>
              )}
            </Button>
          </div>

          {commentsVisible && (
            <div className="mt-4 space-y-4 p-4 bg-muted/20 rounded-b-lg" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
              {comments.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhum comentário ainda. Seja o primeiro!</p>
              ) : (
                comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    postId={post.id}
                    currentUserUid={currentUserUid}
                    currentUserProfile={userProfile}
                    isAdmin={isAdmin}
                    getInitials={getInitials}
                    onDeleteComment={handleDeleteComment}
                    onReply={handleReplyToComment}
                    toggleCommentReaction={toggleCommentReaction}
                    getCommentReaction={getCommentReaction}
                    reportComment={reportComment}
                  />
                ))
              )}
              <div className="flex items-center space-x-3 mt-4">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={userProfile?.photoURL || currentUser?.photoURL || undefined} alt={userProfile?.displayName || currentUser?.email || "User"} className="object-cover" loading="lazy" />
                  <AvatarFallback>{getInitials(userProfile?.email || currentUser?.email)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Input
                    id={`comment-input-${post.id}`}
                    placeholder={replyingToCommentAuthor ? `Responder a ${replyingToCommentAuthor}...` : "Escreva um comentário..."}
                    value={newCommentContent}
                    onChange={(e) => setNewCommentContent(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                    className="flex-1"
                    maxLength={COMMENT_CHAR_LIMIT}
                  />
                  <p className="text-xs text-muted-foreground text-right mt-1">
                    {newCommentContent.length}/{COMMENT_CHAR_LIMIT}
                  </p>
                </div>
                <Button size="icon" onClick={handleAddComment} disabled={!newCommentContent.trim()}>
                  <Send className="h-4 w-4" />
                  <span className="sr-only">Enviar comentário</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Diálogo de Reações Detalhado */}
        <Dialog open={isReactionsDialogOpen} onOpenChange={setIsReactionsDialogOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
            <DialogHeader>
              <DialogTitle>Reações</DialogTitle>
            </DialogHeader>
            <Tabs value={selectedReactionTab} onValueChange={(value) => setSelectedReactionTab(value as 'all' | ReactionType)} className="flex-1 flex flex-col">
              <TabsList className="flex w-full h-auto">
                <TabsTrigger value="all" className="flex-1 flex items-center justify-center gap-2 py-2">
                  Todas {currentLikeCount > 0 && <Badge variant="secondary">{currentLikeCount}</Badge>}
                </TabsTrigger>
                {Object.entries(currentReactions)
                  .filter(([, count]) => count > 0)
                  .sort((a, b) => b[1] - a[1])
                  .map(([type, count]) => {
                    const Icon = reactionIcons[type];
                    const reactionType = type as ReactionType;
                    return Icon ? (
                      <TabsTrigger key={type} value={type} className="flex-1 flex items-center justify-center gap-2 py-2">
                        {React.createElement(Icon, { className: cn("h-4 w-4", `text-${reactionColors[reactionType].replace('bg-', '')}`) })}
                        <Badge variant="secondary">{count}</Badge>
                      </TabsTrigger>
                    ) : null;
                  })}
              </TabsList>
              <div className="flex-1 overflow-hidden mt-4">
                <TabsContent value={selectedReactionTab} className="h-full mt-0">
                  {loadingDialogUsers ? (
                    <p className="p-4 text-sm text-muted-foreground">Carregando usuários...</p>
                  ) : dialogUsersList.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">Nenhum usuário encontrado para esta reação.</p>
                  ) : (
                    <ScrollArea className="h-full">
                      <div className="space-y-3 p-4">
                        {dialogUsersList.map(user => (
                          <div key={user.uid} className="flex items-start space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={user.photoURL || undefined} alt={user.displayName || user.email} className="object-cover" />
                              <AvatarFallback>{getInitials(user.displayName || user.email)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <Link to={`/users/${user.uid}`} className="font-semibold text-sm hover:underline" onClick={(e) => e.stopPropagation()}>
                                {user.displayName || user.email?.split('@')[0]}
                              </Link>
                              {user.position && <p className="text-xs text-muted-foreground">{user.position}</p>}
                              {/* Adicionar mais detalhes do perfil se necessário */}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </TabsContent>
              </div>
            </Tabs>
            <DialogFooter className="pt-4">
              <Button variant="outline" onClick={(e) => { e.stopPropagation(); setIsReactionsDialogOpen(false); }}>Fechar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Diálogo de Edição de Post */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
            <DialogHeader>
              <DialogTitle>Editar Post</DialogTitle>
              <DialogDescription>Faça alterações no seu post.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="flex items-start space-x-4">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={userProfile?.photoURL || currentUser?.photoURL || undefined} alt={userProfile?.displayName || currentUser?.email || "User"} className="object-cover" loading="lazy" />
                  <AvatarFallback>{getInitials(userProfile?.email || currentUser?.email)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea
                    placeholder="O que você gostaria de compartilhar?"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="resize-none"
                    rows={5}
                    maxLength={POST_CHAR_LIMIT}
                    disabled={isSavingEdit}
                  />
                  <p className="text-xs text-muted-foreground text-right mt-1">
                    {editContent.length}/{POST_CHAR_LIMIT}
                  </p>
                </div>
              </div>
              {(editFilePreview && editFileType === 'image') ? (
                <div className="relative mb-4">
                  <img src={editFilePreview} alt="Pré-visualização da imagem" className="max-h-60 w-full object-cover rounded-md" loading="lazy" />
                  <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => handleRemoveEditFile('image')} disabled={isSavingEdit}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ) : (post.imageUrl && !removeExistingEditImage && (
                <div className="relative mb-4">
                  <img src={post.imageUrl} alt="Imagem do Post" className="max-h-60 w-full object-cover rounded-md" loading="lazy" />
                  <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => handleRemoveEditFile('image')} disabled={isSavingEdit}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              {(editFile && editFileType === 'document') ? (
                <div className="relative mb-4 flex items-center space-x-2 p-2 border rounded-md bg-muted">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{editFile.name}</span>
                  <Button variant="destructive" size="icon" className="ml-auto h-6 w-6" onClick={() => handleRemoveEditFile('document')} disabled={isSavingEdit}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ) : (post.documentUrl && !removeExistingEditDocument && (
                <div className="relative mb-4 flex items-center space-x-2 p-2 border rounded-md bg-muted">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{post.fileName || "Documento"}</span>
                  <Button variant="destructive" size="icon" className="ml-auto h-6 w-6" onClick={() => handleRemoveEditFile('document')} disabled={isSavingEdit}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              {isSavingEdit && editUploadProgress > 0 && editUploadProgress < 100 && (
                <Progress value={editUploadProgress} className="w-full h-2.5" />
              )}

              <div className="flex justify-between items-center mt-4">
                <input
                  type="file"
                  ref={editFileInputRef}
                  onChange={handleEditFileChange}
                  className="hidden"
                  accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
                  disabled={isSavingEdit}
                />
                <Button variant="ghost" onClick={() => editFileInputRef.current?.click()} disabled={isSavingEdit}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Alterar Mídia
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={(e) => { e.stopPropagation(); setIsEditDialogOpen(false); }} disabled={isSavingEdit}>Cancelar</Button>
              <Button onClick={handleSaveEdit} disabled={isSavingEdit || (!editContent.trim() && !editFile && !post.imageUrl && !post.documentUrl)}>
                {isSavingEdit ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Diálogo de Denúncia de Post */}
        <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
          <DialogContent className="sm:max-w-[500px]" onClick={(e) => e.stopPropagation()}> {/* Stop propagation here */}
            <DialogHeader>
              <DialogTitle>Denunciar esta publicação</DialogTitle>
              <DialogDescription>
                Selecione o motivo da denúncia e adicione informações adicionais, se necessário.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <Label className="text-base">Selecione nossa política aplicável</Label>
              <div className="flex flex-wrap gap-2">
                {reportReasons.map((reason) => (
                  <Button
                    key={reason}
                    variant={selectedReportReason === reason ? "default" : "outline"}
                    onClick={() => handleSelectReportReason(reason)}
                    disabled={isSubmittingReport}
                  >
                    {reason}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="additionalInfo">Informações Adicionais (Opcional)</Label>
                <Textarea
                  id="additionalInfo"
                  placeholder="Descreva mais detalhes sobre a denúncia..."
                  value={additionalReportInfo}
                  onChange={(e) => e.target.value.length <= 500 && setAdditionalReportInfo(e.target.value)}
                  rows={3}
                  maxLength={500}
                  disabled={isSubmittingReport}
                />
                <p className="text-xs text-muted-foreground text-right mt-1">
                  {additionalReportInfo.length}/500
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={(e) => { e.stopPropagation(); setIsReportDialogOpen(false); }} disabled={isSubmittingReport}>Cancelar</Button>
              <Button onClick={handleSubmitReport} disabled={isSubmittingReport || !selectedReportReason}>
                {isSubmittingReport ? "Enviando..." : "Denunciar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }
);

export default PostItem;