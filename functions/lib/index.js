"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCompanyFileUrlSecure = exports.getCompanyFilesSecure = exports.getCompanyFoldersSecure = exports.deleteCompanyFileCallable = exports.deletePrivateFileCallable = exports.removeUserFromManagerTeam = exports.assignUserToManagerTeam = exports.publishScheduledPostsAutomatically = exports.publishScheduledPostsCallable = exports.forceUpdateCustomClaim = exports.setUserCustomClaim = exports.deleteExpiredEvents = exports.createInAppNotificationSecure = exports.sendPushNotification = exports.sendHRRequestStatusEmail = exports.getPrivateFileUrlCallable = exports.getPrivateFilesCallable = exports.updateUserManagerSecure = exports.updateUserRoleSecure = exports.triggerImageCompression = exports.sendTestEmail = exports.clear2FAVerifiedClaim = exports.verify2FACodeSecure = exports.verify2FACode = exports.send2FACodeEmail = exports.sendHRRequestEmail = exports.validateCompanyFileOnUpload = exports.uploadPrivateFileCallable = exports.getUsersForReactionCallable = exports.getUsersByRoleCallable = exports.getManagersCallable = exports.getAllPublicUserProfilesCallable = void 0;
// Usar API v1 para compatibilidade com o código existente
const functions = __importStar(require("firebase-functions/v1"));
const admin = __importStar(require("firebase-admin"));
const nodemailer = __importStar(require("nodemailer"));
const otp_generator_1 = __importDefault(require("otp-generator"));
const dotenv = __importStar(require("dotenv"));
const sanitize_html_1 = __importDefault(require("sanitize-html"));
dotenv.config();
admin.initializeApp();
const db = admin.firestore();
const storage = admin.storage();
// Credenciais: .env (local) ou Firebase config (produção)
const getEmailCredentials = () => {
    const config = functions.config();
    return {
        user: process.env.EMAIL_USER || config?.email?.user || "",
        pass: process.env.EMAIL_PASS || config?.email?.pass || "",
    };
};
const getTransporter = () => {
    const { user, pass } = getEmailCredentials();
    if (!user || !pass) {
        throw new Error("Credenciais de e-mail não configuradas. Configure com: firebase functions:config:set email.user=\"seu@email.com\" email.pass=\"senha-app\"");
    }
    // SECURITY FIX: Não loga credenciais em produção
    // console.log("Email config - User:", user);
    // console.log("Email config - Pass length:", pass ? pass.length : 0);
    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user,
            pass
        },
        // SECURITY FIX: Debug e logger desativados para prevenir vazamento de credenciais nos logs
        debug: false,
        logger: false
    });
};
// --- SECURITY HELPERS ---
// SECURITY FIX: Robust HTML sanitization using sanitize-html library
// Replaces the vulnerable stripHtml() regex-based approach
const sanitizeUserInput = (str) => {
    if (!str)
        return "";
    // CRITICAL: Remove ALL HTML tags by default (most secure)
    // This prevents XSS, HTML injection, and phishing attacks via email templates
    return (0, sanitize_html_1.default)(str, {
        allowedTags: [], // No HTML tags allowed
        allowedAttributes: {}, // No attributes allowed
        disallowedTagsMode: 'recursiveEscape', // Escape disallowed tags instead of stripping
    });
};
// Rate Limiter for 2FA
const checkRateLimit = async (uid, limit, windowMs) => {
    const attemptRef = db.collection("2fa_attempts").doc(uid);
    const now = Date.now();
    const doc = await attemptRef.get();
    const data = doc.data();
    if (data) {
        if (now - data.lastAttempt < windowMs) {
            if (data.count >= limit) {
                throw new functions.https.HttpsError("resource-exhausted", "Muitas tentativas. Tente novamente em alguns minutos.");
            }
            await attemptRef.update({
                count: admin.firestore.FieldValue.increment(1),
                lastAttempt: now
            });
        }
        else {
            // Reset window
            await attemptRef.set({ count: 1, lastAttempt: now });
        }
    }
    else {
        await attemptRef.set({ count: 1, lastAttempt: now });
    }
};
const clearRateLimit = async (uid) => {
    await db.collection("2fa_attempts").doc(uid).delete();
};
// --- FUNCTIONS ---
exports.getAllPublicUserProfilesCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem ver perfis.");
    }
    try {
        const querySnapshot = await db.collection("userProfiles").get();
        return querySnapshot.docs.map(doc => _getPublicUserProfileData(doc.data()));
    }
    catch (error) {
        console.error("Erro ao buscar todos os perfis públicos:", error);
        // Garante que o erro seja um HttpsError para ser tratado corretamente pelo cliente
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao buscar perfis públicos.", error);
    }
});
exports.getManagersCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem ver gestores.");
    }
    try {
        const q = db.collection("userProfiles").where("role", "in", ["manager", "admin"]);
        const querySnapshot = await q.get();
        return querySnapshot.docs.map(doc => _getPublicUserProfileData(doc.data()));
    }
    catch (error) {
        console.error("Erro ao buscar gestores:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao buscar gestores.", error);
    }
});
exports.getUsersByRoleCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem ver usuários por papel.");
    }
    if (!data.role) {
        throw new functions.https.HttpsError("invalid-argument", "O papel é obrigatório.");
    }
    try {
        const q = db.collection("userProfiles").where("role", "==", data.role);
        const querySnapshot = await q.get();
        return querySnapshot.docs.map(doc => _getPublicUserProfileData(doc.data()));
    }
    catch (error) {
        console.error(`Erro ao buscar usuários com o papel ${data.role}:`, error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", `Falha ao buscar usuários com o papel ${data.role}.`, error);
    }
});
exports.getUsersForReactionCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem ver quem reagiu.");
    }
    const { postId, reactionType } = data;
    if (!postId || !reactionType) {
        throw new functions.https.HttpsError("invalid-argument", "ID do post e tipo de reação são obrigatórios.");
    }
    try {
        const q = db.collection("posts").doc(postId).collection("reactions").where("reactionType", "==", reactionType);
        const querySnapshot = await q.get();
        const userIds = querySnapshot.docs.map(doc => doc.data().userId);
        if (userIds.length === 0) {
            return [];
        }
        const userProfilesPromises = userIds.map(uid => db.collection("userProfiles").doc(uid).get());
        const profiles = await Promise.all(userProfilesPromises);
        return profiles.filter(doc => doc.exists).map(doc => _getPublicUserProfileData(doc.data()));
    }
    catch (error) {
        console.error(`Erro ao buscar usuários para a reação ${reactionType} no post ${postId}:`, error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao buscar lista de reagentes.", error);
    }
});
const ALLOWED_PRIVATE_FILE_TYPES = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'txt', 'xls', 'xlsx'];
const MAX_PRIVATE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_COMPANY_FILE_TYPES = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'txt', 'xls', 'xlsx'];
const MAX_COMPANY_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20MB
const validateFileServerSide = (fileName, fileType, fileSize, allowedExtensions, maxSize) => {
    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
        throw new functions.https.HttpsError("invalid-argument", `Tipo de arquivo inválido. Formatos permitidos: ${allowedExtensions.join(', ').toUpperCase()}.`);
    }
    if (fileSize > maxSize) {
        throw new functions.https.HttpsError("invalid-argument", `O arquivo é muito grande. Tamanho máximo permitido: ${maxSize / (1024 * 1024)}MB.`);
    }
};
exports.uploadPrivateFileCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem fazer upload de arquivos privados.");
    }
    const { fileName, fileType, base64 } = data;
    const userId = context.auth.uid;
    if (!fileName || !fileType || !base64) {
        throw new functions.https.HttpsError("invalid-argument", "Dados do arquivo incompletos.");
    }
    const buffer = Buffer.from(base64, 'base64');
    const fileSize = buffer.byteLength;
    try {
        validateFileServerSide(fileName, fileType, fileSize, ALLOWED_PRIVATE_FILE_TYPES, MAX_PRIVATE_FILE_SIZE_BYTES);
    }
    catch (error) {
        if (error instanceof functions.https.HttpsError)
            throw error;
        throw new functions.https.HttpsError("invalid-argument", "Erro de validação do arquivo.", error);
    }
    const storagePath = `privateFiles/${userId}/${Date.now()}_${fileName}`;
    const bucket = storage.bucket(); // bucket padrão do projeto
    const fileRef = bucket.file(storagePath);
    try {
        // SECURITY FIX: Do NOT store download token in metadata
        // This prevents token leakage via Firestore metadata
        await fileRef.save(buffer, {
            metadata: {
                contentType: fileType,
            },
        });
        // SECURITY FIX: Do NOT store fileUrl with token in Firestore
        // Instead, store only storagePath and generate signed URLs on-demand
        await db.collection("privateFiles").add({
            userId,
            fileName,
            // fileUrl: REMOVED - will be generated on-demand via Cloud Function
            fileSize,
            uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
            fileType,
            storagePath,
        });
        return { success: true, message: "Arquivo privado enviado com sucesso!" };
    }
    catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        console.error("Erro ao fazer upload de arquivo privado via Cloud Function:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", `Falha ao fazer upload de arquivo privado: ${errMsg}`);
    }
});
exports.validateCompanyFileOnUpload = functions.storage.object().onFinalize(async (object) => {
    const filePath = object.name;
    const fileBucket = object.bucket;
    const contentType = object.contentType;
    const fileSize = object.size ? parseInt(object.size) : 0;
    const userId = object.metadata?.uploadedByUid;
    if (!filePath || !fileBucket || !contentType || !userId) {
        console.log("Missing file metadata for validation, skipping:", filePath);
        return null;
    }
    if (!filePath.startsWith('companyFiles/')) {
        return null;
    }
    const fileRef = storage.bucket(fileBucket).file(filePath);
    try {
        validateFileServerSide(filePath, contentType, fileSize, ALLOWED_COMPANY_FILE_TYPES, MAX_COMPANY_FILE_SIZE_BYTES);
        console.log(`Company file ${filePath} validated successfully.`);
        return null;
    }
    catch (error) {
        console.error(`Validation failed for company file ${filePath}:`, error);
        await fileRef.delete().catch(err => console.error(`Error deleting invalid file ${filePath} from storage:`, err));
        const q = db.collection("companyFiles").where("storagePath", "==", filePath);
        const querySnapshot = await q.get();
        if (!querySnapshot.empty) {
            const docRef = querySnapshot.docs[0].ref;
            await docRef.delete().catch(err => console.error(`Error deleting Firestore record for invalid file ${filePath}:`, err));
        }
        return null;
    }
});
// SECURE: Refactored to accept only requestId and fetch all data server-side
exports.sendHRRequestEmail = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem enviar solicitações de RH.");
    }
    const { requestId } = data;
    if (!requestId) {
        throw new functions.https.HttpsError("invalid-argument", "ID da solicitação é obrigatório.");
    }
    try {
        // Fetch request data from Firestore
        const requestDoc = await db.collection("hrRequests").doc(requestId).get();
        if (!requestDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Solicitação de RH não encontrada.");
        }
        const requestData = requestDoc.data();
        // Verify the caller is the requester (only the person who created the request can send the initial email)
        if (requestData?.requesterUid !== context.auth.uid) {
            throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para enviar esta solicitação.");
        }
        // Verify request is in pending status
        if (requestData?.status !== 'pending') {
            throw new functions.https.HttpsError("failed-precondition", "Esta solicitação já foi processada.");
        }
        // Fetch manager data
        const managerUid = requestData?.managerUid;
        if (!managerUid) {
            throw new functions.https.HttpsError("failed-precondition", "Nenhum gestor atribuído a esta solicitação.");
        }
        const managerDoc = await db.collection("userProfiles").doc(managerUid).get();
        if (!managerDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Gestor não encontrado.");
        }
        const managerData = managerDoc.data();
        const managerEmail = managerData?.email;
        if (!managerEmail) {
            throw new functions.https.HttpsError("failed-precondition", "E-mail do gestor não encontrado.");
        }
        // Generate email content server-side based on request type
        let subject = "";
        let body = "";
        if (requestData.type === 'overtime') {
            subject = `Nova Solicitação de Horas Extras - ${sanitizeUserInput(requestData.requesterName)}`;
            body = `
        <h2>Nova Solicitação de Horas Extras</h2>
        <p>Olá ${sanitizeUserInput(managerData.displayName || 'Gestor')},</p>
        <p><strong>${sanitizeUserInput(requestData.requesterName)}</strong> enviou uma solicitação de horas extras que requer sua aprovação.</p>
        <h3>Detalhes da Solicitação:</h3>
        <ul>
          <li><strong>Solicitante:</strong> ${sanitizeUserInput(requestData.requesterName)}</li>
          <li><strong>E-mail:</strong> ${sanitizeUserInput(requestData.requesterEmail)}</li>
          <li><strong>Data:</strong> ${sanitizeUserInput(requestData.details?.date || 'N/A')}</li>
          <li><strong>Horas:</strong> ${sanitizeUserInput(requestData.details?.hours?.toString() || 'N/A')}</li>
          <li><strong>Motivo:</strong> ${sanitizeUserInput(requestData.details?.reason || 'N/A')}</li>
        </ul>
        <p>Por favor, acesse a intranet para revisar e responder a esta solicitação.</p>
        <p><a href="${process.env.APP_URL || 'https://seu-app.com'}/manager-hr-requests">Acessar Solicitações de RH</a></p>
      `;
        }
        else if (requestData.type === 'vacation') {
            subject = `Nova Solicitação de Férias - ${sanitizeUserInput(requestData.requesterName)}`;
            body = `
        <h2>Nova Solicitação de Férias</h2>
        <p>Olá ${sanitizeUserInput(managerData.displayName || 'Gestor')},</p>
        <p><strong>${sanitizeUserInput(requestData.requesterName)}</strong> enviou uma solicitação de férias que requer sua aprovação.</p>
        <h3>Detalhes da Solicitação:</h3>
        <ul>
          <li><strong>Solicitante:</strong> ${sanitizeUserInput(requestData.requesterName)}</li>
          <li><strong>E-mail:</strong> ${sanitizeUserInput(requestData.requesterEmail)}</li>
          <li><strong>Data de Início:</strong> ${sanitizeUserInput(requestData.details?.startDate || 'N/A')}</li>
          <li><strong>Data de Término:</strong> ${sanitizeUserInput(requestData.details?.endDate || 'N/A')}</li>
          <li><strong>Motivo:</strong> ${sanitizeUserInput(requestData.details?.reason || 'N/A')}</li>
        </ul>
        <p>Por favor, acesse a intranet para revisar e responder a esta solicitação.</p>
        <p><a href="${process.env.APP_URL || 'https://seu-app.com'}/manager-hr-requests">Acessar Solicitações de RH</a></p>
      `;
        }
        else {
            throw new functions.https.HttpsError("invalid-argument", "Tipo de solicitação inválido.");
        }
        const mailOptions = {
            from: getEmailCredentials().user,
            to: managerEmail,
            subject: subject,
            html: body,
        };
        await getTransporter().sendMail(mailOptions);
        return { success: true, message: "E-mail de solicitação de RH enviado com sucesso." };
    }
    catch (error) {
        console.error("Erro ao enviar e-mail de solicitação de RH:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao enviar e-mail de solicitação de RH.", error);
    }
});
// SECURE: Refactored to generate code server-side and fetch user email from Firestore
exports.send2FACodeEmail = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem enviar códigos 2FA.");
    }
    try {
        // Fetch user email from Firestore (more secure than accepting from client)
        const userDoc = await db.collection("userProfiles").doc(context.auth.uid).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Perfil do usuário não encontrado.");
        }
        const userData = userDoc.data();
        const email = userData?.email;
        if (!email) {
            throw new functions.https.HttpsError("failed-precondition", "E-mail do usuário não encontrado.");
        }
        // Generate OTP server-side (NEVER accept from client)
        const otp = otp_generator_1.default.generate(6, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
        });
        const expirationTime = Date.now() + 5 * 60 * 1000;
        // Save code to database
        await db.collection("2fa_codes").doc(context.auth.uid).set({
            email: email,
            code: otp,
            expiresAt: expirationTime,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Generate email content server-side
        const subject = "Seu Código de Verificação 2FA";
        const body = `
      <h2>Código de Verificação 2FA</h2>
      <p>Olá ${sanitizeUserInput(userData.displayName || 'Usuário')},</p>
      <p>Seu código de verificação é:</p>
      <h1 style="font-size: 32px; letter-spacing: 5px; color: #4F46E5;">${otp}</h1>
      <p><strong>Este código expira em 5 minutos.</strong></p>
      <p>Se você não solicitou este código, ignore este e-mail.</p>
    `;
        const mailOptions = {
            from: getEmailCredentials().user,
            to: email,
            subject: subject,
            html: body,
        };
        await getTransporter().sendMail(mailOptions);
        return { success: true, message: "Código 2FA enviado com sucesso." };
    }
    catch (error) {
        console.error("Erro ao enviar código 2FA:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao enviar código 2FA.", error);
    }
});
// SECURE: Refactored to only accept code (no email from client)
exports.verify2FACode = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem verificar códigos 2FA.");
    }
    // Rate Limiting: 5 attempts per 5 minutes
    await checkRateLimit(context.auth.uid, 5, 5 * 60 * 1000);
    const { code } = data;
    if (!code) {
        throw new functions.https.HttpsError("invalid-argument", "Código é obrigatório.");
    }
    try {
        const docRef = db.collection("2fa_codes").doc(context.auth.uid);
        const docSnapshot = await docRef.get();
        if (!docSnapshot.exists) {
            return { isValid: false, message: "Nenhum código encontrado para este usuário." };
        }
        const storedData = docSnapshot.data();
        if (storedData?.code === code && storedData?.expiresAt > Date.now()) {
            await docRef.delete();
            await clearRateLimit(context.auth.uid); // Clear limit on success
            return { isValid: true, message: "Código 2FA verificado com sucesso." };
        }
        else if (storedData?.expiresAt <= Date.now()) {
            await docRef.delete();
            return { isValid: false, message: "Código 2FA expirado." };
        }
        else {
            return { isValid: false, message: "Código 2FA inválido." };
        }
    }
    catch (error) {
        console.error("Erro ao verificar código 2FA:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao verificar código 2FA.", error);
    }
});
// SECURITY FIX: Server-side 2FA validation with Custom Claims
// This function sets a twoFactorVerified claim after successful 2FA verification
exports.verify2FACodeSecure = functions.https.onCall(async (data, context) => {
    console.log("verify2FACodeSecure: Iniciando validação 2FA segura");
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem verificar códigos 2FA.");
    }
    const userUid = context.auth.uid;
    // Rate Limiting: 5 attempts per 5 minutes
    await checkRateLimit(userUid, 5, 5 * 60 * 1000);
    const { code } = data;
    if (!code) {
        throw new functions.https.HttpsError("invalid-argument", "Código é obrigatório.");
    }
    try {
        // 1. Busca código 2FA do Firestore
        const codeDoc = await db.collection("2fa_codes").doc(userUid).get();
        if (!codeDoc.exists) {
            console.log("verify2FACodeSecure: Código 2FA não encontrado");
            return { isValid: false, message: "Nenhum código encontrado para este usuário." };
        }
        const codeData = codeDoc.data();
        const now = Date.now();
        // 2. Valida código
        if (codeData?.code !== code) {
            console.log("verify2FACodeSecure: Código inválido");
            return { isValid: false, message: "Código 2FA inválido." };
        }
        // 3. Valida expiração (5 minutos)
        if (codeData?.expiresAt <= now) {
            console.log("verify2FACodeSecure: Código expirado");
            await db.collection("2fa_codes").doc(userUid).delete();
            return { isValid: false, message: "Código 2FA expirado. Solicite um novo código." };
        }
        // 4. CRITICAL: Set Custom Claim para validação server-side
        const currentRole = context.auth.token.role || 'user';
        await admin.auth().setCustomUserClaims(userUid, {
            role: currentRole, // Mantém role existente
            twoFactorVerified: true // ✅ Adiciona claim 2FA
        });
        // 5. Limpa código usado e rate limit
        await db.collection("2fa_codes").doc(userUid).delete();
        await clearRateLimit(userUid);
        console.log("verify2FACodeSecure: 2FA verificado com sucesso, claim setado");
        return {
            isValid: true,
            message: "Código 2FA verificado com sucesso!",
            requiresTokenRefresh: true // Frontend deve atualizar token
        };
    }
    catch (error) {
        console.error("verify2FACodeSecure: Erro ao verificar código 2FA:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao verificar código 2FA.", error);
    }
});
// SECURITY FIX: Clear 2FA verified claim on logout
exports.clear2FAVerifiedClaim = functions.https.onCall(async (data, context) => {
    console.log("clear2FAVerifiedClaim: Iniciando limpeza de claim 2FA");
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem limpar claims.");
    }
    const userUid = context.auth.uid;
    try {
        // Remove claim 2FA (mantém role)
        const currentRole = context.auth.token.role || 'user';
        await admin.auth().setCustomUserClaims(userUid, {
            role: currentRole,
            twoFactorVerified: false
        });
        console.log("clear2FAVerifiedClaim: Claim 2FA removido com sucesso");
        return { success: true, message: "Claim 2FA removido com sucesso." };
    }
    catch (error) {
        console.error("clear2FAVerifiedClaim: Erro ao remover claim:", error);
        throw new functions.https.HttpsError("internal", "Falha ao remover claim 2FA.", error);
    }
});
// SECURE: Refactored to fetch user email from Firestore (only sends to authenticated user)
exports.sendTestEmail = functions.https.onCall(async (data, context) => {
    console.log("sendTestEmail: Função iniciada");
    console.log("sendTestEmail: context.auth.uid:", context.auth?.uid);
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem enviar e-mails de teste.");
    }
    try {
        console.log("sendTestEmail: Buscando perfil do usuário...");
        // Fetch user email from Firestore (more secure than accepting from client)
        const userDoc = await db.collection("userProfiles").doc(context.auth.uid).get();
        if (!userDoc.exists) {
            console.error("sendTestEmail: Perfil do usuário não encontrado");
            throw new functions.https.HttpsError("not-found", "Perfil do usuário não encontrado.");
        }
        const userData = userDoc.data();
        const recipientEmail = userData?.email;
        console.log("sendTestEmail: Email encontrado:", recipientEmail);
        if (!recipientEmail) {
            console.error("sendTestEmail: E-mail do usuário não encontrado no perfil");
            throw new functions.https.HttpsError("failed-precondition", "E-mail do usuário não encontrado.");
        }
        console.log("sendTestEmail: Gerando conteúdo do email...");
        // Generate email content server-side
        const subject = "Teste de Notificação da Intranet";
        const body = `
      <h2>E-mail de Teste</h2>
      <p>Olá ${sanitizeUserInput(userData.displayName || 'Usuário')},</p>
      <p>Este é um e-mail de teste do sistema de notificações da intranet.</p>
      <p>Se você recebeu este e-mail, significa que o sistema de notificações está funcionando corretamente!</p>
      <p><strong>Data/Hora:</strong> ${new Date().toLocaleString('pt-BR')}</p>
    `;
        console.log("sendTestEmail: Obtendo credenciais de email...");
        const mailOptions = {
            from: getEmailCredentials().user,
            to: recipientEmail,
            subject: subject,
            html: body,
        };
        console.log("sendTestEmail: Enviando email...");
        await getTransporter().sendMail(mailOptions);
        console.log("sendTestEmail: Email enviado com sucesso!");
        return { success: true, message: "E-mail de teste enviado com sucesso!" };
    }
    catch (error) {
        console.error("sendTestEmail: Erro ao enviar e-mail de teste:", error);
        console.error("sendTestEmail: Error stack:", error?.stack);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", `Falha ao enviar e-mail de teste: ${error?.message || 'Erro desconhecido'}`, error);
    }
});
exports.triggerImageCompression = functions.https.onCall(async (data, context) => {
    if (!context.auth || context.auth.token?.role !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem disparar a compactação de imagens.");
    }
    return { success: true, message: "Solicitação recebida." };
});
// SECURE: Only admins can change user roles
exports.updateUserRoleSecure = functions.https.onCall(async (data, context) => {
    console.log("updateUserRoleSecure: Iniciando");
    // Validate authentication
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem alterar roles.");
    }
    // CRITICAL: Only admins can change roles (using Custom Claim, not document field)
    if (context.auth.token?.role !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem alterar roles de usuários.");
    }
    const { targetUid, newRole } = data;
    if (!targetUid || !newRole) {
        throw new functions.https.HttpsError("invalid-argument", "UID do usuário e novo role são obrigatórios.");
    }
    // Validate role value
    if (!['user', 'manager', 'admin'].includes(newRole)) {
        throw new functions.https.HttpsError("invalid-argument", "Role inválido. Valores permitidos: user, manager, admin.");
    }
    try {
        console.log(`updateUserRoleSecure: Alterando role de ${targetUid} para ${newRole}`);
        // Update Firestore document
        await db.collection("userProfiles").doc(targetUid).update({
            role: newRole,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedBy: context.auth.uid
        });
        // Update Custom Claim (this will trigger setUserCustomClaim function)
        await admin.auth().setCustomUserClaims(targetUid, { role: newRole });
        console.log(`updateUserRoleSecure: Role alterado com sucesso`);
        return { success: true, message: `Role alterado para ${newRole} com sucesso.` };
    }
    catch (error) {
        console.error("updateUserRoleSecure: Erro:", error);
        throw new functions.https.HttpsError("internal", `Falha ao alterar role: ${error?.message || 'Erro desconhecido'}`, error);
    }
});
// SECURE: Only admins can change user managers
exports.updateUserManagerSecure = functions.https.onCall(async (data, context) => {
    console.log("updateUserManagerSecure: Iniciando");
    // Validate authentication
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem alterar gestores.");
    }
    // CRITICAL: Only admins can change managers (using Custom Claim, not document field)
    if (context.auth.token?.role !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem alterar gestores de usuários.");
    }
    const { targetUid, newManagerUid } = data;
    if (!targetUid) {
        throw new functions.https.HttpsError("invalid-argument", "UID do usuário é obrigatório.");
    }
    try {
        console.log(`updateUserManagerSecure: Alterando gestor de ${targetUid} para ${newManagerUid || 'null'}`);
        // Get current manager for audit log
        const userDoc = await db.collection("userProfiles").doc(targetUid).get();
        const oldManagerUid = userDoc.data()?.managerUid || null;
        // Update Firestore document
        await db.collection("userProfiles").doc(targetUid).update({
            managerUid: newManagerUid,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedBy: context.auth.uid
        });
        // Create audit log entry
        await db.collection("managerChangeLog").add({
            userId: targetUid,
            oldManagerUid: oldManagerUid,
            newManagerUid: newManagerUid,
            changedBy: context.auth.uid,
            changedAt: admin.firestore.FieldValue.serverTimestamp(),
            reason: "Admin update via secure function"
        });
        console.log(`updateUserManagerSecure: Gestor alterado com sucesso`);
        return { success: true, message: "Gestor alterado com sucesso." };
    }
    catch (error) {
        console.error("updateUserManagerSecure: Erro:", error);
        throw new functions.https.HttpsError("internal", `Falha ao alterar gestor: ${error?.message || 'Erro desconhecido'}`, error);
    }
});
// SECURE: Server-side validation of file ownership
exports.getPrivateFilesCallable = functions.https.onCall(async (data, context) => {
    console.log("getPrivateFilesCallable: Iniciando");
    // Validate authentication
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem acessar arquivos privados.");
    }
    const { targetUid } = data;
    const requestingUid = context.auth.uid;
    const isAdmin = context.auth.token?.role === 'admin';
    // Determine which user's files to fetch
    let userIdToFetch = requestingUid; // Default: own files
    if (targetUid) {
        // Someone is trying to access another user's files
        if (!isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem acessar arquivos de outros usuários.");
        }
        userIdToFetch = targetUid;
    }
    try {
        console.log(`getPrivateFilesCallable: Buscando arquivos de ${userIdToFetch}`);
        // Fetch files from Firestore with server-side validation
        const filesSnapshot = await db.collection("privateFiles")
            .where("userId", "==", userIdToFetch)
            .orderBy("uploadedAt", "desc")
            .get();
        const files = filesSnapshot.docs.map(doc => ({
            id: doc.id,
            userId: doc.data().userId,
            fileName: doc.data().fileName,
            fileUrl: doc.data().fileUrl,
            fileSize: doc.data().fileSize,
            uploadedAt: doc.data().uploadedAt,
            fileType: doc.data().fileType,
            storagePath: doc.data().storagePath
        }));
        console.log(`getPrivateFilesCallable: ${files.length} arquivos encontrados`);
        return files;
    }
    catch (error) {
        console.error("getPrivateFilesCallable: Erro:", error);
        throw new functions.https.HttpsError("internal", `Falha ao buscar arquivos privados: ${error?.message || 'Erro desconhecido'}`, error);
    }
});
// ===== END SECURITY FIX =====
// SECURITY FIX: Generate temporary signed URLs for private files
// This prevents token leakage via Firestore metadata
exports.getPrivateFileUrlCallable = functions.https.onCall(async (data, context) => {
    console.log("getPrivateFileUrlCallable: Iniciando");
    // Validate authentication
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem acessar arquivos privados.");
    }
    const { fileId } = data;
    const requestingUid = context.auth.uid;
    const isAdmin = context.auth.token?.role === 'admin';
    if (!fileId) {
        throw new functions.https.HttpsError("invalid-argument", "ID do arquivo é obrigatório.");
    }
    try {
        console.log(`getPrivateFileUrlCallable: Buscando arquivo ${fileId}`);
        // Fetch file metadata from Firestore
        const fileDoc = await db.collection("privateFiles").doc(fileId).get();
        if (!fileDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Arquivo não encontrado.");
        }
        const fileData = fileDoc.data();
        // Validate ownership
        if (fileData?.userId !== requestingUid && !isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para acessar este arquivo.");
        }
        // Generate temporary signed URL (valid for 1 hour)
        const bucket = storage.bucket();
        const fileRef = bucket.file(fileData?.storagePath);
        const [signedUrl] = await fileRef.getSignedUrl({
            action: 'read',
            expires: Date.now() + 60 * 60 * 1000, // 1 hour
        });
        console.log(`getPrivateFileUrlCallable: URL temporária gerada para ${fileId}`);
        return { url: signedUrl };
    }
    catch (error) {
        console.error("getPrivateFileUrlCallable: Erro:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", `Falha ao gerar URL do arquivo: ${error?.message || 'Erro desconhecido'}`, error);
    }
});
// SECURE: Refactored to accept only requestId and status, fetch all data server-side
exports.sendHRRequestStatusEmail = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem enviar e-mails de status de RH.");
    }
    const { requestId, status, managerFeedback } = data;
    if (!requestId || !status) {
        throw new functions.https.HttpsError("invalid-argument", "ID da solicitação e status são obrigatórios.");
    }
    // Validate status
    if (!['approved', 'rejected', 'feedback_required'].includes(status)) {
        throw new functions.https.HttpsError("invalid-argument", "Status inválido.");
    }
    try {
        // Fetch request data from Firestore
        const requestDoc = await db.collection("hrRequests").doc(requestId).get();
        if (!requestDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Solicitação de RH não encontrada.");
        }
        const requestData = requestDoc.data();
        // Verify the caller is the manager or admin
        const callerRole = context.auth.token?.role;
        const isManager = requestData?.managerUid === context.auth.uid;
        const isAdmin = callerRole === 'admin';
        if (!isManager && !isAdmin) {
            throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para atualizar esta solicitação.");
        }
        // Fetch requester data
        const requesterEmail = requestData?.requesterEmail;
        const requesterName = requestData?.requesterName;
        const requestType = requestData?.type;
        const requestDetails = requestData?.details;
        if (!requesterEmail || !requesterName || !requestType || !requestDetails) {
            throw new functions.https.HttpsError("failed-precondition", "Dados da solicitação incompletos.");
        }
        // Sanitize feedback
        const safeFeedback = managerFeedback ? sanitizeUserInput(managerFeedback) : "";
        // Generate email content server-side
        let subject = "";
        let statusText = "";
        let detailsHtml = "";
        if (requestType === 'overtime') {
            subject = `Atualização da sua Solicitação de Horas Extras`;
            detailsHtml = `
        <li><strong>Data:</strong> ${requestDetails.date || 'N/A'}</li>
        <li><strong>Horas:</strong> ${requestDetails.hours || 'N/A'}</li>
        <li><strong>Motivo:</strong> ${sanitizeUserInput(requestDetails.reason || 'N/A')}</li>
      `;
        }
        else if (requestType === 'vacation') {
            subject = `Atualização da sua Solicitação de Férias`;
            detailsHtml = `
        <li><strong>Data de Início:</strong> ${requestDetails.startDate || 'N/A'}</li>
        <li><strong>Data de Término:</strong> ${requestDetails.endDate || 'N/A'}</li>
        <li><strong>Motivo:</strong> ${sanitizeUserInput(requestDetails.reason || 'N/A')}</li>
      `;
        }
        switch (status) {
            case 'approved':
                statusText = "APROVADA";
                subject += " - APROVADA";
                break;
            case 'rejected':
                statusText = "REJEITADA";
                subject += " - REJEITADA";
                break;
            case 'feedback_required':
                statusText = "REQUER MAIS INFORMAÇÕES";
                subject += " - Feedback Necessário";
                break;
        }
        const feedbackHtml = safeFeedback ? `<p><strong>Feedback do Gestor:</strong> ${safeFeedback}</p>` : "";
        const body = `
      <h2>Atualização de Solicitação de RH</h2>
      <p>Olá ${sanitizeUserInput(requesterName)},</p>
      <p>Sua solicitação de ${requestType === 'overtime' ? 'horas extras' : 'férias'} foi <strong>${statusText}</strong>.</p>
      <h3>Detalhes da Solicitação:</h3>
      <ul>${detailsHtml}</ul>
      ${feedbackHtml}
      <p>Por favor, acesse a intranet para mais detalhes.</p>
      <p><a href="${process.env.APP_URL || 'https://seu-app.com'}/hr-requests">Acessar Minhas Solicitações</a></p>
    `;
        const mailOptions = {
            from: getEmailCredentials().user,
            to: requesterEmail,
            subject: subject,
            html: body,
        };
        await getTransporter().sendMail(mailOptions);
        return { success: true, message: "E-mail de status de RH enviado com sucesso." };
    }
    catch (error) {
        console.error("Erro ao enviar e-mail de status de RH:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao enviar e-mail de status de RH.", error);
    }
});
// Validate internal links only
const validateInternalLink = (link) => {
    if (!link)
        return true; // Empty link is ok
    // Allow only internal routes (starting with /)
    if (link.startsWith('/'))
        return true;
    // SECURITY FIX: Allowlist rígida de domínios permitidos
    // Localhost removido para prevenir phishing e acesso a serviços locais
    const allowedDomains = [
        'tecnolog.com.br',
        'www.tecnolog.com.br',
        'intranet.tecnolog.com.br',
        // Add other internal domains here (explicit subdomains only)
    ];
    try {
        const url = new URL(link);
        // SECURITY FIX: Comparação exata de hostname ao invés de .includes()
        // Previne bypass com domínios como 'phishing-tecnolog.com.br.attacker.com'
        return allowedDomains.includes(url.hostname);
    }
    catch {
        return false; // Invalid URL
    }
};
// Generate notification content based on type
const generateNotificationContent = async (type, senderUid, recipientUid, contextId) => {
    // Fetch sender profile
    const senderDoc = await db.collection("userProfiles").doc(senderUid).get();
    const senderData = senderDoc.data();
    const senderName = senderData?.displayName || senderData?.email?.split('@')[0] || 'Alguém';
    switch (type) {
        case 'NEW_COMMENT':
            return {
                title: 'Novo Comentário',
                body: `${senderName} comentou no seu post`,
                link: contextId ? `/social-feed/${contextId}` : '/social-feed'
            };
        case 'NEW_REPLY':
            return {
                title: 'Nova Resposta',
                body: `${senderName} respondeu ao seu comentário`,
                link: contextId ? `/social-feed/${contextId}` : '/social-feed'
            };
        case 'NEW_REACTION':
            return {
                title: 'Nova Reação',
                body: `${senderName} reagiu ao seu comentário`,
                link: contextId ? `/social-feed/${contextId}` : '/social-feed'
            };
        case 'NEW_ANNOUNCEMENT':
            return {
                title: 'Novo Comunicado',
                body: 'Um novo comunicado foi publicado',
                link: contextId ? `/announcements/${contextId}` : '/announcements'
            };
        case 'NEW_REPORT':
            return {
                title: 'Nova Denúncia',
                body: 'Uma nova denúncia foi recebida e requer sua atenção',
                link: '/report-management'
            };
        case 'HR_REQUEST_UPDATE':
            return {
                title: 'Atualização de Solicitação',
                body: 'Sua solicitação de RH foi atualizada',
                link: '/hr-requests'
            };
        case 'SYSTEM_ALERT':
            // Admin-only type
            return {
                title: 'Alerta do Sistema',
                body: 'Atenção: notificação importante do sistema',
                link: '/'
            };
        case 'TEST_NOTIFICATION':
            return {
                title: 'Teste de Notificação Push',
                body: 'Esta é uma notificação de teste. O sistema está funcionando corretamente!',
                link: '/settings'
            };
        default:
            throw new functions.https.HttpsError("invalid-argument", "Tipo de notificação inválido.");
    }
};
// SECURE: Refactored to use templates and validate permissions
exports.sendPushNotification = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem enviar notificações push.");
    }
    const { type, recipientUid, contextId } = data;
    if (!type || !recipientUid) {
        throw new functions.https.HttpsError("invalid-argument", "Tipo de notificação e UID do destinatário são obrigatórios.");
    }
    // Validate notification type
    const validTypes = [
        'NEW_COMMENT', 'NEW_REPLY', 'NEW_REACTION', 'NEW_ANNOUNCEMENT',
        'NEW_REPORT', 'HR_REQUEST_UPDATE', 'SYSTEM_ALERT', 'TEST_NOTIFICATION'
    ];
    if (!validTypes.includes(type)) {
        throw new functions.https.HttpsError("invalid-argument", "Tipo de notificação inválido.");
    }
    // Permission validation based on type
    const senderRole = context.auth.token?.role;
    const senderUid = context.auth.uid;
    // SYSTEM_ALERT: Only admins can send
    if (type === 'SYSTEM_ALERT' && senderRole !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem enviar alertas do sistema.");
    }
    // NEW_REPORT: Only send to admins
    if (type === 'NEW_REPORT') {
        const recipientDoc = await db.collection("userProfiles").doc(recipientUid).get();
        const recipientData = recipientDoc.data();
        if (recipientData?.role !== 'admin') {
            throw new functions.https.HttpsError("permission-denied", "Denúncias só podem ser enviadas para administradores.");
        }
    }
    // TEST_NOTIFICATION: Only to self
    if (type === 'TEST_NOTIFICATION' && recipientUid !== senderUid) {
        throw new functions.https.HttpsError("permission-denied", "Notificações de teste só podem ser enviadas para você mesmo.");
    }
    // HR_REQUEST_UPDATE: Validate sender is manager or admin
    if (type === 'HR_REQUEST_UPDATE') {
        if (senderRole !== 'admin' && senderRole !== 'manager') {
            throw new functions.https.HttpsError("permission-denied", "Apenas gestores e administradores podem enviar atualizações de RH.");
        }
    }
    // NEW_ANNOUNCEMENT: Only admins can send
    if (type === 'NEW_ANNOUNCEMENT' && senderRole !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem enviar notificações de comunicados.");
    }
    try {
        // Fetch recipient profile
        const recipientDoc = await db.collection("userProfiles").doc(recipientUid).get();
        const recipientData = recipientDoc.data();
        if (!recipientDoc.exists || !recipientData) {
            return { success: false, message: "Usuário destinatário não encontrado." };
        }
        // Check if recipient has push notifications enabled
        if (!recipientData.pushNotificationsEnabled) {
            return { success: false, message: "Usuário desabilitou notificações push." };
        }
        if (!recipientData.messagingToken) {
            return { success: false, message: "Nenhum token de dispositivo encontrado para o usuário." };
        }
        // Generate notification content from template
        const { title, body, link } = await generateNotificationContent(type, senderUid, recipientUid, contextId);
        // Validate link is internal
        if (!validateInternalLink(link)) {
            throw new functions.https.HttpsError("invalid-argument", "Link de notificação inválido. Apenas links internos são permitidos.");
        }
        // Send push notification
        const message = {
            notification: { title, body },
            data: { click_action: link },
            token: recipientData.messagingToken,
        };
        await admin.messaging().send(message);
        console.log(`Push notification sent: type=${type}, sender=${senderUid}, recipient=${recipientUid}`);
        return { success: true, message: "Notificação push enviada com sucesso!" };
    }
    catch (error) {
        console.error("FCM: Erro ao enviar notificação push:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao enviar notificação push.", error);
    }
});
// Helper to filter sensitive user profile data for public view
// SECURITY FIX: Enhanced sanitization for public user profiles
// Protects against phishing and identity theft
const _getPublicUserProfileData = (profileData) => {
    const { 
    // REMOVED: Sensitive fields that should never be public
    behavioralProfile, admissionDate, teamsEmail, twoFactorEnabled, sessionTimeoutMinutes, emailNotificationsEnabled, pushNotificationsEnabled, messagingToken, storagePath, 
    // CONDITIONAL: Fields that respect user privacy settings
    email, birthday, 
    // KEPT: Essential public fields
    ...publicProfile } = profileData;
    // SECURITY FIX: Sanitize birthday to only show month/day (no year)
    // This prevents age-based identity theft while keeping birthday celebrations
    let sanitizedBirthday = null;
    if (birthday && !profileData.hideBirthday) {
        try {
            const birthDate = new Date(birthday);
            // Format as MM-DD only (no year)
            const month = String(birthDate.getMonth() + 1).padStart(2, '0');
            const day = String(birthDate.getDate()).padStart(2, '0');
            sanitizedBirthday = `${month}-${day}`;
        }
        catch (error) {
            console.error("Error sanitizing birthday:", error);
            sanitizedBirthday = null;
        }
    }
    // SECURITY FIX: Only include email if user hasn't opted out
    const sanitizedEmail = profileData.hideEmail ? null : email;
    return {
        ...publicProfile,
        email: sanitizedEmail,
        birthday: sanitizedBirthday,
        // Keep role and managerUid for organizational chart
        role: profileData.role,
        managerUid: profileData.managerUid
    };
};
exports.createInAppNotificationSecure = functions.https.onCall(async (data, context) => {
    console.log("createInAppNotificationSecure: Iniciando");
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem criar notificações.");
    }
    const { type, recipientUid, contextId, customData } = data;
    const senderUid = context.auth.uid;
    // Validate recipient exists
    const recipientDoc = await db.collection("userProfiles").doc(recipientUid).get();
    if (!recipientDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Destinatário não encontrado.");
    }
    // Get sender profile for template rendering
    const senderDoc = await db.collection("userProfiles").doc(senderUid).get();
    const senderData = senderDoc.data();
    const senderName = senderData?.displayName || "Usuário";
    // SECURITY: Predefined templates prevent arbitrary message injection
    let message = "";
    let link = null;
    switch (type) {
        case 'post_comment':
            message = `${senderName} comentou em sua publicação`;
            link = contextId ? `/social/${contextId}` : '/social';
            break;
        case 'post_reaction':
            const reactionType = customData?.reactionType || 'like';
            const reactionEmojis = {
                like: '👍',
                clap: '👏',
                love: '❤️',
                idea: '💡',
                laugh: '😂'
            };
            const reactionEmoji = reactionEmojis[reactionType] || '👍';
            message = `${senderName} reagiu ${reactionEmoji} à sua publicação`;
            link = contextId ? `/social/${contextId}` : '/social';
            break;
        case 'comment_reaction':
            message = `${senderName} curtiu seu comentário`;
            link = contextId ? `/social/${contextId}` : '/social';
            break;
        case 'hr_request':
            const status = customData?.status || 'atualizada';
            message = `Sua solicitação de RH foi ${status}`;
            link = '/hr-requests';
            break;
        case 'event_reminder':
            const eventTitle = customData?.eventTitle || 'um evento';
            message = `Lembrete: ${eventTitle} está chegando`;
            link = contextId ? `/events/${contextId}` : '/calendar';
            break;
        case 'new_report':
            // Only admins can receive report notifications
            if (context.auth.token?.role !== 'admin') {
                throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem receber notificações de denúncias.");
            }
            const reportType = customData?.reportType || 'conteúdo';
            message = `Nova denúncia de ${reportType} recebida`;
            link = '/reports';
            break;
        case 'new_comment_report':
            // Only admins can receive report notifications
            if (context.auth.token?.role !== 'admin') {
                throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem receber notificações de denúncias.");
            }
            message = `Nova denúncia de comentário recebida`;
            link = '/reports';
            break;
        case 'new_announcement':
            const announcementTitle = customData?.title || 'Novo comunicado';
            message = `${announcementTitle}`;
            link = contextId ? `/announcements/${contextId}` : '/announcements';
            break;
        case 'role_change':
            const newRole = customData?.newRole || 'usuário';
            message = `Seu cargo foi atualizado para ${newRole}. Por favor, atualize a página para aplicar as mudanças.`;
            link = '/';
            break;
        case 'manager_change':
            const managerName = customData?.managerName || 'um novo gestor';
            message = `Seu gestor foi alterado para ${managerName}`;
            link = '/org-chart';
            break;
        case 'general':
            // General notifications require admin permission
            if (context.auth.token?.role !== 'admin') {
                throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem enviar notificações gerais.");
            }
            // Admin can provide custom message but it's still server-controlled
            message = customData?.message || "Você tem uma nova notificação";
            link = customData?.link || null;
            break;
        default:
            throw new functions.https.HttpsError("invalid-argument", "Tipo de notificação inválido.");
    }
    // Create notification in Firestore
    const notificationData = {
        recipientUid,
        type,
        message,
        link,
        read: false,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        createdBy: senderUid, // Track who created the notification
        contextId: contextId || null
    };
    await db.collection("notifications").add(notificationData);
    console.log("createInAppNotificationSecure: Notificação criada com sucesso");
    return { success: true, message: "Notificação criada com sucesso." };
});
exports.deleteExpiredEvents = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
    const now = new Date();
    const todayFormatted = now.toISOString().split('T')[0];
    try {
        const eventsRef = db.collection('events');
        const querySnapshot = await eventsRef.where('date', '<', todayFormatted).get();
        if (querySnapshot.empty)
            return null;
        const batch = db.batch();
        for (const doc of querySnapshot.docs) {
            const eventData = doc.data();
            if (eventData.eventImageStoragePath) {
                const imageRef = storage.bucket().file(eventData.eventImageStoragePath);
                await imageRef.delete().catch((err) => console.warn(`Could not delete image:`, err));
            }
            if (eventData.bannerImageStoragePath) {
                const bannerRef = storage.bucket().file(eventData.bannerImageStoragePath);
                await bannerRef.delete().catch((err) => console.warn(`Could not delete banner:`, err));
            }
            batch.delete(doc.ref);
        }
        await batch.commit();
        return null;
    }
    catch (error) {
        console.error("Erro ao excluir eventos expirados:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao excluir eventos expirados.", error);
    }
});
exports.setUserCustomClaim = functions.firestore
    .document('userProfiles/{userId}')
    .onWrite(async (change, context) => {
    const userId = context.params.userId;
    const afterData = change.after.exists ? change.after.data() : null;
    const beforeData = change.before.exists ? change.before.data() : null;
    if (!afterData) {
        // Documento deletado - remove custom claims
        await admin.auth().setCustomUserClaims(userId, {});
        console.log(`Custom claims removidos para usuário ${userId} (documento deletado)`);
        return null;
    }
    // SECURITY FIX: Validação adicional para prevenir privilege escalation
    const newRole = afterData.role || 'user';
    const oldRole = beforeData?.role || 'user';
    // Se o role mudou, valida se é uma mudança legítima
    if (newRole !== oldRole) {
        console.log(`Tentativa de mudança de role detectada: ${userId} de ${oldRole} para ${newRole}`);
        // CRITICAL: Se não é criação de documento (beforeData existe) e role mudou,
        // isso só deveria acontecer via Cloud Function segura
        // Como não temos contexto de quem fez a mudança aqui, vamos permitir
        // mas logar para auditoria
        if (beforeData) {
            console.warn(`SECURITY AUDIT: Role alterado para usuário ${userId}: ${oldRole} -> ${newRole}`);
        }
    }
    // Define o custom claim com o role (validado pelas Firestore Rules)
    await admin.auth().setCustomUserClaims(userId, { role: newRole });
    console.log(`Custom claim atualizado para usuário ${userId}: role=${newRole}`);
    return null;
});
// Nova função para forçar atualização do custom claim manualmente
exports.forceUpdateCustomClaim = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Usuário não autenticado.");
    }
    const userId = context.auth.uid;
    try {
        // Busca o perfil do usuário
        const userProfileDoc = await db.collection("userProfiles").doc(userId).get();
        if (!userProfileDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Perfil do usuário não encontrado.");
        }
        const userProfileData = userProfileDoc.data();
        const role = userProfileData?.role || 'user';
        // Define o custom claim
        await admin.auth().setCustomUserClaims(userId, { role });
        console.log(`Custom claim atualizado para usuário ${userId}: role=${role}`);
        return {
            success: true,
            message: `Custom claim atualizado com sucesso. Role: ${role}`,
            role: role
        };
    }
    catch (error) {
        console.error("Erro ao atualizar custom claim:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Erro ao atualizar custom claim.", error);
    }
});
// Nova função para publicar posts agendados (server-side)
exports.publishScheduledPostsCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Usuário não autenticado.");
    }
    const userId = context.auth.uid;
    try {
        // Verifica se o usuário é admin
        const userProfileDoc = await db.collection("userProfiles").doc(userId).get();
        if (!userProfileDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Perfil do usuário não encontrado.");
        }
        const userProfileData = userProfileDoc.data();
        const role = userProfileData?.role;
        if (role !== 'admin') {
            throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem publicar posts agendados.");
        }
        const now = Date.now();
        console.log(`publishScheduledPostsCallable: Buscando posts pendentes... now=${now}`);
        // Buscar todos os posts pendentes
        const scheduledPostsSnapshot = await db.collection("scheduledPosts")
            .where("status", "==", "pending")
            .get();
        console.log(`publishScheduledPostsCallable: Posts pendentes encontrados: ${scheduledPostsSnapshot.size}`);
        let publishedCount = 0;
        const batch = db.batch();
        for (const scheduledPostDoc of scheduledPostsSnapshot.docs) {
            const scheduledPostData = scheduledPostDoc.data();
            // Filtrar por data
            if (scheduledPostData.scheduledDate <= now) {
                console.log(`publishScheduledPostsCallable: Publicando post ${scheduledPostDoc.id}`);
                // SECURITY FIX: Mover arquivo do Storage de scheduled_posts/ para posts/
                let publicImageUrl = scheduledPostData.imageUrl;
                let publicDocumentUrl = scheduledPostData.documentUrl;
                let publicStoragePath = scheduledPostData.storagePath;
                if (scheduledPostData.storagePath && scheduledPostData.storagePath.startsWith('scheduled_posts/')) {
                    try {
                        const bucket = storage.bucket();
                        const oldPath = scheduledPostData.storagePath;
                        const newPath = oldPath.replace('scheduled_posts/', 'posts/');
                        console.log(`publishScheduledPostsCallable: Movendo arquivo de ${oldPath} para ${newPath}`);
                        // Copiar arquivo para nova localização
                        await bucket.file(oldPath).copy(bucket.file(newPath));
                        // Deletar arquivo antigo
                        await bucket.file(oldPath).delete();
                        // Atualizar URLs
                        if (scheduledPostData.imageUrl) {
                            publicImageUrl = scheduledPostData.imageUrl.replace(encodeURIComponent(oldPath), encodeURIComponent(newPath));
                        }
                        if (scheduledPostData.documentUrl) {
                            publicDocumentUrl = scheduledPostData.documentUrl.replace(encodeURIComponent(oldPath), encodeURIComponent(newPath));
                        }
                        publicStoragePath = newPath;
                        console.log(`publishScheduledPostsCallable: Arquivo movido com sucesso`);
                    }
                    catch (moveError) {
                        console.error(`publishScheduledPostsCallable: Erro ao mover arquivo:`, moveError);
                        // Continua com URLs originais se falhar
                    }
                }
                // Criar post no feed
                const newPostRef = db.collection("posts").doc();
                batch.set(newPostRef, {
                    authorUid: scheduledPostData.authorUid,
                    authorName: scheduledPostData.authorName,
                    authorPhotoURL: scheduledPostData.authorPhotoURL,
                    authorPosition: scheduledPostData.authorPosition,
                    content: scheduledPostData.content,
                    timestamp: Date.now(),
                    imageUrl: publicImageUrl || null,
                    documentUrl: publicDocumentUrl || null,
                    fileName: scheduledPostData.fileName || null,
                    storagePath: publicStoragePath || null,
                    likeCount: 0,
                    commentCount: 0,
                    reactions: {},
                    userReactions: {},
                });
                // Atualizar status do post agendado
                batch.update(scheduledPostDoc.ref, {
                    status: "published",
                    publishedAt: Date.now()
                });
                publishedCount++;
            }
        }
        // Commit batch
        await batch.commit();
        console.log(`publishScheduledPostsCallable: Concluído. ${publishedCount} posts publicados.`);
        return {
            success: true,
            message: `${publishedCount} post(s) publicado(s) com sucesso!`,
            publishedCount: publishedCount
        };
    }
    catch (error) {
        console.error("publishScheduledPostsCallable: Erro:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Erro ao publicar posts agendados.", error);
    }
});
// Função agendada para publicar posts automaticamente a cada 1 minuto
exports.publishScheduledPostsAutomatically = functions.pubsub
    .schedule('every 1 minutes')
    .timeZone('America/Sao_Paulo')
    .onRun(async (context) => {
    const now = Date.now();
    console.log(`publishScheduledPostsAutomatically: Executando em ${new Date(now).toISOString()}`);
    try {
        // Buscar todos os posts pendentes
        const scheduledPostsSnapshot = await db.collection("scheduledPosts")
            .where("status", "==", "pending")
            .get();
        console.log(`publishScheduledPostsAutomatically: Posts pendentes encontrados: ${scheduledPostsSnapshot.size}`);
        let publishedCount = 0;
        const batch = db.batch();
        for (const scheduledPostDoc of scheduledPostsSnapshot.docs) {
            const scheduledPostData = scheduledPostDoc.data();
            // Filtrar por data
            if (scheduledPostData.scheduledDate <= now) {
                console.log(`publishScheduledPostsAutomatically: Publicando post ${scheduledPostDoc.id}`);
                // SECURITY FIX: Mover arquivo do Storage de scheduled_posts/ para posts/
                let publicImageUrl = scheduledPostData.imageUrl;
                let publicDocumentUrl = scheduledPostData.documentUrl;
                let publicStoragePath = scheduledPostData.storagePath;
                if (scheduledPostData.storagePath && scheduledPostData.storagePath.startsWith('scheduled_posts/')) {
                    try {
                        const bucket = storage.bucket();
                        const oldPath = scheduledPostData.storagePath;
                        const newPath = oldPath.replace('scheduled_posts/', 'posts/');
                        console.log(`publishScheduledPostsAutomatically: Movendo arquivo de ${oldPath} para ${newPath}`);
                        // Copiar arquivo para nova localização
                        await bucket.file(oldPath).copy(bucket.file(newPath));
                        // Deletar arquivo antigo
                        await bucket.file(oldPath).delete();
                        // Atualizar URLs
                        if (scheduledPostData.imageUrl) {
                            publicImageUrl = scheduledPostData.imageUrl.replace(encodeURIComponent(oldPath), encodeURIComponent(newPath));
                        }
                        if (scheduledPostData.documentUrl) {
                            publicDocumentUrl = scheduledPostData.documentUrl.replace(encodeURIComponent(oldPath), encodeURIComponent(newPath));
                        }
                        publicStoragePath = newPath;
                        console.log(`publishScheduledPostsAutomatically: Arquivo movido com sucesso`);
                    }
                    catch (moveError) {
                        console.error(`publishScheduledPostsAutomatically: Erro ao mover arquivo:`, moveError);
                        // Continua com URLs originais se falhar
                    }
                }
                // Criar post no feed
                const newPostRef = db.collection("posts").doc();
                batch.set(newPostRef, {
                    authorUid: scheduledPostData.authorUid,
                    authorName: scheduledPostData.authorName,
                    authorPhotoURL: scheduledPostData.authorPhotoURL,
                    authorPosition: scheduledPostData.authorPosition,
                    content: scheduledPostData.content,
                    timestamp: Date.now(),
                    imageUrl: publicImageUrl || null,
                    documentUrl: publicDocumentUrl || null,
                    fileName: scheduledPostData.fileName || null,
                    storagePath: publicStoragePath || null,
                    likeCount: 0,
                    commentCount: 0,
                    reactions: {},
                    userReactions: {},
                });
                // Atualizar status do post agendado
                batch.update(scheduledPostDoc.ref, {
                    status: "published",
                    publishedAt: Date.now()
                });
                publishedCount++;
            }
        }
        // Commit batch
        if (publishedCount > 0) {
            await batch.commit();
            console.log(`publishScheduledPostsAutomatically: ${publishedCount} posts publicados com sucesso.`);
        }
        else {
            console.log(`publishScheduledPostsAutomatically: Nenhum post para publicar.`);
        }
        return null;
    }
    catch (error) {
        console.error("publishScheduledPostsAutomatically: Erro:", error);
        return null;
    }
});
exports.assignUserToManagerTeam = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem gerenciar equipes.");
    }
    const { userUid, managerUid } = data;
    const callerUid = context.auth.uid;
    const callerRole = context.auth.token.role;
    if (!userUid || !managerUid) {
        throw new functions.https.HttpsError("invalid-argument", "UID do usuário e do gestor são obrigatórios.");
    }
    if (callerRole !== 'admin' && callerUid !== managerUid) {
        throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para atribuir usuários a esta equipe.");
    }
    try {
        await db.collection("userProfiles").doc(userUid).update({ managerUid: managerUid });
        return { success: true, message: `Usuário ${userUid} atribuído à equipe do gestor ${managerUid} com sucesso.` };
    }
    catch (error) {
        console.error("Erro ao atribuir usuário à equipe:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao atribuir usuário à equipe.", error);
    }
});
exports.removeUserFromManagerTeam = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem gerenciar equipes.");
    }
    const { userUid, managerUid } = data;
    const callerUid = context.auth.uid;
    const callerRole = context.auth.token.role;
    if (!userUid || !managerUid) {
        throw new functions.https.HttpsError("invalid-argument", "UID do usuário e do gestor são obrigatórios.");
    }
    if (callerRole !== 'admin' && callerUid !== managerUid) {
        throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para remover usuários desta equipe.");
    }
    try {
        const userProfileDoc = await db.collection("userProfiles").doc(userUid).get();
        const userProfileData = userProfileDoc.data();
        if (userProfileData?.managerUid !== managerUid && callerRole !== 'admin') {
            throw new functions.https.HttpsError("failed-precondition", "Este usuário não está atribuído à sua equipe.");
        }
        await db.collection("userProfiles").doc(userUid).update({ managerUid: null });
        return { success: true, message: `Usuário ${userUid} removido da equipe do gestor ${managerUid} com sucesso.` };
    }
    catch (error) {
        console.error("Erro ao remover usuário da equipe:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao remover usuário da equipe.", error);
    }
});
exports.deletePrivateFileCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem excluir arquivos.");
    }
    const { fileId } = data;
    const userId = context.auth.uid;
    if (!fileId) {
        throw new functions.https.HttpsError("invalid-argument", "ID do arquivo é obrigatório.");
    }
    try {
        const fileDocRef = db.collection("privateFiles").doc(fileId);
        const fileDocSnap = await fileDocRef.get();
        if (!fileDocSnap.exists) {
            throw new functions.https.HttpsError("not-found", "Arquivo não encontrado.");
        }
        const fileData = fileDocSnap.data();
        if (!fileData || fileData.userId !== userId) {
            throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para excluir este arquivo.");
        }
        if (fileData.storagePath) {
            const fileRef = storage.bucket().file(fileData.storagePath);
            await fileRef.delete().catch((err) => console.warn(`Could not delete file from storage:`, err));
        }
        await fileDocRef.delete();
        return { success: true, message: "Arquivo privado excluído com sucesso!" };
    }
    catch (error) {
        console.error("Erro ao excluir arquivo privado via Cloud Function:", error);
        if (error.code === "not-found" || error.code === "permission-denied") {
            throw error;
        }
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao excluir arquivo privado.", error);
    }
});
exports.deleteCompanyFileCallable = functions.https.onCall(async (data, context) => {
    if (!context.auth || context.auth.token?.role !== 'admin') {
        throw new functions.https.HttpsError("permission-denied", "Apenas administradores podem excluir arquivos da empresa.");
    }
    const { fileId } = data;
    if (!fileId) {
        throw new functions.https.HttpsError("invalid-argument", "ID do arquivo é obrigatório.");
    }
    try {
        const fileDocRef = db.collection("companyFiles").doc(fileId);
        const fileDocSnap = await fileDocRef.get();
        if (!fileDocSnap.exists) {
            throw new functions.https.HttpsError("not-found", "Arquivo da empresa não encontrado.");
        }
        const fileData = fileDocSnap.data();
        if (fileData?.storagePath) {
            const fileRef = storage.bucket().file(fileData.storagePath);
            await fileRef.delete().catch((err) => console.warn(`Could not delete file from storage:`, err));
        }
        await fileDocRef.delete();
        return { success: true, message: "Arquivo da empresa excluído com sucesso!" };
    }
    catch (error) {
        console.error("Erro ao excluir arquivo da empresa via Cloud Function:", error);
        if (error.code === "not-found" || error.code === "permission-denied") {
            throw error;
        }
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao excluir arquivo da empresa.", error);
    }
});
exports.getCompanyFoldersSecure = functions.https.onCall(async (data, context) => {
    console.log("getCompanyFoldersSecure: Iniciando");
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem listar pastas.");
    }
    const { parentId } = data;
    const userUid = context.auth.uid;
    const isAdmin = context.auth.token?.role === 'admin';
    try {
        // Query folders by parentId
        let query = db.collection("companyFolders").where("parentId", "==", parentId || null);
        const snapshot = await query.get();
        // Filter folders based on permissions
        const folders = [];
        for (const doc of snapshot.docs) {
            const folderData = doc.data();
            // Admin can see all folders
            if (isAdmin) {
                folders.push({ id: doc.id, ...folderData });
                continue;
            }
            // Non-admin can only see public folders or folders they're authorized for
            if (!folderData.isPrivate || (folderData.authorizedUsers && folderData.authorizedUsers.includes(userUid))) {
                folders.push({ id: doc.id, ...folderData });
            }
        }
        console.log("getCompanyFoldersSecure: Retornando", folders.length, "pastas");
        return folders;
    }
    catch (error) {
        console.error("Erro ao buscar pastas da empresa:", error);
        throw new functions.https.HttpsError("internal", "Falha ao buscar pastas da empresa.", error);
    }
});
exports.getCompanyFilesSecure = functions.https.onCall(async (data, context) => {
    console.log("getCompanyFilesSecure: Iniciando");
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem listar arquivos.");
    }
    const { folderId } = data;
    const userUid = context.auth.uid;
    const isAdmin = context.auth.token?.role === 'admin';
    try {
        // If folderId is provided, check folder permissions first
        if (folderId) {
            const folderDoc = await db.collection("companyFolders").doc(folderId).get();
            if (!folderDoc.exists) {
                throw new functions.https.HttpsError("not-found", "Pasta não encontrada.");
            }
            const folderData = folderDoc.data();
            // Check if user has access to this folder
            if (!isAdmin && folderData?.isPrivate && (!folderData.authorizedUsers || !folderData.authorizedUsers.includes(userUid))) {
                throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para acessar esta pasta.");
            }
        }
        // Query files by folderId
        let query = db.collection("companyFiles").where("folderId", "==", folderId || null);
        const snapshot = await query.get();
        const files = [];
        for (const doc of snapshot.docs) {
            const fileData = doc.data();
            files.push({ id: doc.id, ...fileData });
        }
        console.log("getCompanyFilesSecure: Retornando", files.length, "arquivos");
        return files;
    }
    catch (error) {
        console.error("Erro ao buscar arquivos da empresa:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao buscar arquivos da empresa.", error);
    }
});
exports.getCompanyFileUrlSecure = functions.https.onCall(async (data, context) => {
    console.log("getCompanyFileUrlSecure: Iniciando para fileId:", data.fileId);
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Apenas usuários autenticados podem acessar arquivos.");
    }
    const { fileId } = data;
    const userUid = context.auth.uid;
    const isAdmin = context.auth.token?.role === 'admin';
    try {
        // 1. Get file metadata from Firestore
        const fileDoc = await db.collection("companyFiles").doc(fileId).get();
        if (!fileDoc.exists) {
            throw new functions.https.HttpsError("not-found", "Arquivo não encontrado.");
        }
        const fileData = fileDoc.data();
        const folderId = fileData?.folderId;
        // 2. If file is in a folder, validate folder permissions
        if (folderId) {
            const folderDoc = await db.collection("companyFolders").doc(folderId).get();
            if (!folderDoc.exists) {
                throw new functions.https.HttpsError("not-found", "Pasta do arquivo não encontrada.");
            }
            const folderData = folderDoc.data();
            // Check if user has access to this folder
            if (!isAdmin && folderData?.isPrivate && (!folderData.authorizedUsers || !folderData.authorizedUsers.includes(userUid))) {
                console.log("getCompanyFileUrlSecure: Acesso negado - usuário não autorizado na pasta privada");
                throw new functions.https.HttpsError("permission-denied", "Você não tem permissão para acessar arquivos desta pasta.");
            }
        }
        // 3. Generate signed URL (valid for 1 hour)
        const storagePath = fileData?.storagePath;
        if (!storagePath) {
            throw new functions.https.HttpsError("not-found", "Caminho do arquivo não encontrado.");
        }
        const bucket = admin.storage().bucket();
        const file = bucket.file(storagePath);
        const [url] = await file.getSignedUrl({
            action: 'read',
            expires: Date.now() + 60 * 60 * 1000, // 1 hour
        });
        console.log("getCompanyFileUrlSecure: URL gerada com sucesso");
        return { url };
    }
    catch (error) {
        console.error("Erro ao gerar URL do arquivo:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", "Falha ao gerar URL do arquivo.", error);
    }
});
//# sourceMappingURL=index.js.map