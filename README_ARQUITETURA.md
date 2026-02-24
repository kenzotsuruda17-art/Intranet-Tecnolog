# Arquitetura da Plataforma - Intranet Tecnolog

**Versão:** 1.0  
**Data:** 20 de fevereiro de 2026  
**Objetivo:** Documentação completa para migração Firebase → On-Premise

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Stack Tecnológica](#stack-tecnológica)
3. [Estrutura de Pastas](#estrutura-de-pastas)
4. [Funcionalidades Implementadas](#funcionalidades-implementadas)
5. [Segurança](#segurança)
6. [Variáveis de Ambiente](#variáveis-de-ambiente)
7. [Guia de Migração Firebase → On-Premise](#guia-de-migração)
8. [Estrutura de Dados](#estrutura-de-dados)
9. [Arquivos para Deletar](#arquivos-para-deletar)

---

## 🎯 Visão Geral

Plataforma de intranet corporativa desenvolvida em React + TypeScript com Firebase como backend.
Sistema completo de gestão de funcionários, comunicação interna, RH e organograma hierárquico.

**Características:**
- SPA (Single Page Application) com React Router
- Autenticação com 2FA opcional
- Sistema de permissões (Admin, Manager, User)
- Upload e gestão de arquivos
- Feed social interno
- Sistema de RH com aprovações

---

## 🛠️ Stack Tecnológica

### Frontend
- **Framework:** React 18.3.1 + TypeScript 5.9.3
- **Build Tool:** Vite 6.3.4
- **Routing:** React Router DOM 7.9.4
- **UI Components:** Radix UI + shadcn/ui
- **Styling:** Tailwind CSS 3.4.11
- **State Management:** React Context API + TanStack Query
- **Forms:** React Hook Form + Zod
- **Drag & Drop:** React DnD
- **Charts:** Recharts
- **Animations:** Framer Motion

### Backend (Firebase)
- **Authentication:** Firebase Auth
- **Database:** Firestore (NoSQL)
- **Storage:** Firebase Storage
- **Functions:** Cloud Functions (Node.js 20)
- **Hosting:** Firebase Hosting

### Cloud Functions Dependencies
- `firebase-admin`: SDK administrativo
- `firebase-functions`: Runtime das functions
- `nodemailer`: Envio de emails
- `otp-generator`: Geração de códigos 2FA
- `sanitize-html`: Sanitização de HTML
- `dotenv`: Variáveis de ambiente

---

## 📁 Estrutura de Pastas

```
intranet-tecnolog/
├── src/
│   ├── components/          # Componentes React
│   │   ├── org-chart/      # Organograma hierárquico
│   │   ├── social/         # Feed social
│   │   └── ui/             # Componentes shadcn/ui
│   ├── context/            # Context API (AuthContext)
│   ├── hooks/              # Custom hooks
│   ├── lib/                # Utilitários e configurações
│   │   ├── firebase.ts     # Configuração Firebase
│   │   └── utils.ts        # Funções auxiliares
│   ├── pages/              # Páginas da aplicação
│   ├── types/              # TypeScript types
│   ├── utils/              # Utilitários específicos
│   ├── App.tsx             # Componente raiz
│   └── main.tsx            # Entry point
├── functions/              # Cloud Functions
│   ├── src/
│   │   └── index.ts        # Todas as functions
│   └── lib/                # Build output
├── public/                 # Assets estáticos
├── firestore.rules         # Regras de segurança Firestore
├── storage.rules           # Regras de segurança Storage
├── firebase.json           # Configuração Firebase
└── .env                    # Variáveis de ambiente (NÃO COMMITAR)
```

---

## ✨ Funcionalidades Implementadas

### 1. Autenticação e Segurança
- Login com email/senha (Firebase Auth)
- 2FA opcional com código por email
- Custom Claims para autorização (role: admin/manager/user)
- Validação server-side em todas as operações
- 15 vulnerabilidades de segurança corrigidas

### 2. Gestão de Usuários
- Perfis de usuário com foto
- Organograma hierárquico interativo
- Gestão de equipes (managers)
- Histórico de mudanças de manager (audit trail)

### 3. Feed Social
- Posts com texto e imagens
- Comentários e reações
- Posts agendados (apenas admin)
- Compressão automática de imagens

### 4. Sistema de RH
- Solicitações de RH (férias, atestados, etc.)
- Aprovação por manager
- Anexos confidenciais
- Respostas e feedback

### 5. Gestão de Arquivos
- Arquivos privados (por usuário)
- Arquivos da empresa (pastas públicas/privadas)
- Controle de acesso granular
- Upload com validação server-side

### 6. Comunicação
- Anúncios (apenas admin)
- Eventos e calendário
- Notificações in-app
- Push notifications (Firebase Messaging)

### 7. Relatórios
- Dashboard de manager
- Relatórios de RH
- Logs de auditoria

---

## 🔒 Segurança

### Vulnerabilidades Corrigidas (15 total)

**Status:** ✅ 13 corrigidas | ⚠️ 1 parcial | 🟡 1 recomendada

#### Críticas (3)
1. ✅ Escalação de privilégios na criação de perfil
2. ✅ Escalação via Custom Claim
3. ✅ Bypass de 2FA

#### Altas (5)
1. ✅ Broken Access Control em RH
2. ✅ IDOR na gestão de equipes
3. ✅ Exposição de dados sensíveis em perfis
4. ⚠️ Exposição de senha Gmail (requer rotação manual)
5. ✅ Acesso indevido a anexos de RH

#### Médias (6)
1. ✅ Vazamento de informações nos logs
2. ✅ Bypass de sanitização client-side
3. ✅ Exposição excessiva de dados
4. ✅ Spoofing de MIME type
5. ✅ Mass assignment em relatórios
6. 🟡 Falsidade ideológica no feed (recomendada)

#### Baixas (1)
1. ✅ Validação insegura de links

### Camadas de Defesa

1. **Firestore Rules:** Validação de permissões, campos sensíveis, 2FA
2. **Storage Rules:** Validação de acesso a arquivos
3. **Cloud Functions:** Sanitização, validação complexa, Custom Claims
4. **Frontend:** Validações de UX, escape automático de HTML

**Documentação:** Ver `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`

---

## 🔐 Variáveis de Ambiente

### Frontend (.env)
```bash
# Firebase Configuration (público)
VITE_FIREBASE_API_KEY=AIzaSyBc0N7nvq7G5bksBOrJsu3Ko3yQkOchKwI
VITE_FIREBASE_AUTH_DOMAIN=intranet-tecnolog.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=intranet-tecnolog
VITE_FIREBASE_STORAGE_BUCKET=intranet-tecnolog.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=477158062461
VITE_FIREBASE_APP_ID=1:477158062461:web:dd1e10b78c42e76727f414
VITE_FIREBASE_MEASUREMENT_ID=G-4X93FR8YED

# reCAPTCHA (público)
VITE_RECAPTCHA_SITE_KEY=6LcvaPMrAAAAAPT126HKpqVrA50MeMFdL4FYYQ1s

# App Check (opcional)
VITE_APPCHECK_DEBUG_TOKEN=<debug-token>
```

### Cloud Functions (functions/.env)
```bash
# Email Configuration (CONFIDENCIAL)
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=<app-password-gmail>

# ⚠️ CRÍTICO: Rotacionar senha Gmail comprometida no histórico Git
```

### Firebase Functions Config (alternativa)
```bash
firebase functions:config:set email.user="seu@email.com"
firebase functions:config:set email.pass="senha-app"
```

---

## 🚀 Guia de Migração Firebase → On-Premise

### 1. Autenticação (Firebase Auth → JWT Local)

#### Firebase Atual
- Firebase Auth gerencia usuários
- Custom Claims para roles (`role`, `twoFactorVerified`)
- Tokens JWT assinados pelo Firebase

#### Migração Recomendada
**Stack:** Node.js + Express + jsonwebtoken + bcrypt

```javascript
// Exemplo: Autenticação local
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  // Buscar usuário no banco
  const user = await db.users.findOne({ email });
  
  // Validar senha
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
  
  // Gerar JWT com claims
  const token = jwt.sign(
    { 
      uid: user.id,
      email: user.email,
      role: user.role,
      twoFactorVerified: user.twoFactorVerified 
    },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  res.json({ token, user });
});

// Middleware de autenticação
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};
```

**Ações Necessárias:**
1. Exportar usuários do Firebase Auth
2. Criar tabela `users` com campos: id, email, passwordHash, role, twoFactorEnabled, etc.
3. Implementar endpoints: `/login`, `/register`, `/logout`, `/refresh-token`
4. Implementar 2FA com `otp-generator` (já usado nas Cloud Functions)
5. Substituir `firebase/auth` no frontend por chamadas à API local

### 2. Banco de Dados (Firestore → SQL/NoSQL Local)

#### Firestore Atual
- NoSQL document-based
- Coleções: `userProfiles`, `posts`, `events`, `hrRequests`, etc.
- Queries em tempo real
- Regras de segurança server-side

#### Opção A: PostgreSQL (Recomendado para produção)

**Vantagens:** ACID, relações, performance, maturidade

**Schema Exemplo:**
```sql
-- Usuários
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  photo_url TEXT,
  role VARCHAR(50) DEFAULT 'user',
  manager_id UUID REFERENCES users(id),
  two_factor_enabled BOOLEAN DEFAULT false,
  two_factor_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Posts
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES users(id) NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- HR Requests
CREATE TABLE hr_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID REFERENCES users(id) NOT NULL,
  manager_id UUID REFERENCES users(id) NOT NULL,
  type VARCHAR(100) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  details TEXT,
  manager_feedback TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_created ON posts(created_at DESC);
CREATE INDEX idx_hr_requests_requester ON hr_requests(requester_id);
CREATE INDEX idx_hr_requests_manager ON hr_requests(manager_id);
```

**ORM Recomendado:** Prisma ou TypeORM

#### Opção B: MongoDB (Mais próximo do Firestore)

**Vantagens:** Schema flexível, fácil migração, queries similares

```javascript
// Schemas MongoDB (Mongoose)
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  displayName: String,
  photoURL: String,
  role: { type: String, default: 'user' },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const PostSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  imageUrl: String,
  likeCount: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});
```

**Migração de Dados:**
```bash
# Exportar do Firestore
npm install -g node-firestore-import-export
firestore-export --accountCredentials serviceAccountKey.json --backupFile firestore-backup.json

# Importar para MongoDB
node scripts/migrate-firestore-to-mongo.js
```

**Ações Necessárias:**
1. Escolher banco de dados (PostgreSQL ou MongoDB)
2. Criar schemas/tabelas baseados nas coleções Firestore
3. Exportar dados do Firestore
4. Importar dados para novo banco
5. Implementar API REST para substituir queries Firestore
6. Substituir `firebase/firestore` no frontend por chamadas à API

### 3. Storage (Firebase Storage → Sistema de Arquivos Local)

#### Firebase Storage Atual
- Armazenamento de arquivos na nuvem
- Estrutura de pastas:
  - `profilePictures/{userId}/{fileName}`
  - `socialFeed/{userId}/{fileName}`
  - `privateFiles/{userId}/{fileName}`
  - `companyFiles/{fileName}`
  - `hrRequestReplies/{requestId}/{userId}/{fileName}`
  - `eventImages/{fileName}`
  - `announcementBanners/{fileName}`
  - `scheduled_posts/{userId}/{fileName}`

#### Migração para IIS/Node.js

**Opção A: Sistema de Arquivos Local**

```javascript
// Configuração Express + Multer
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configurar storage local
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads', req.body.folder);
    await fs.mkdir(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Endpoint de upload
app.post('/api/upload', authenticate, upload.single('file'), async (req, res) => {
  const fileUrl = `/uploads/${req.body.folder}/${req.file.filename}`;
  
  // Salvar metadata no banco
  await db.files.create({
    userId: req.user.uid,
    fileName: req.file.originalname,
    filePath: req.file.path,
    fileUrl: fileUrl,
    mimeType: req.file.mimetype,
    size: req.file.size,
    folder: req.body.folder
  });
  
  res.json({ url: fileUrl });
});

// Endpoint de download com validação de permissões
app.get('/api/files/:fileId', authenticate, async (req, res) => {
  const file = await db.files.findById(req.params.fileId);
  
  // Validar permissões (similar às Storage Rules)
  if (!canAccessFile(req.user, file)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  res.sendFile(file.filePath);
});
```

**Estrutura de Pastas no Servidor:**
```
C:\inetpub\wwwroot\intranet\uploads\
├── profilePictures\
│   └── {userId}\
│       └── {fileName}
├── socialFeed\
│   └── {userId}\
│       └── {fileName}
├── privateFiles\
│   └── {userId}\
│       └── {fileName}
├── companyFiles\
│   └── {fileName}
├── hrRequestReplies\
│   └── {requestId}\
│       └── {userId}\
│           └── {fileName}
├── eventImages\
│   └── {fileName}
└── announcementBanners\
    └── {fileName}
```

**Configuração IIS:**
```xml
<!-- web.config -->
<configuration>
  <system.webServer>
    <staticContent>
      <mimeMap fileExtension=".json" mimeType="application/json" />
    </staticContent>
    <security>
      <requestFiltering>
        <requestLimits maxAllowedContentLength="10485760" /> <!-- 10MB -->
      </requestFiltering>
    </security>
  </system.webServer>
</configuration>
```

**Ações Necessárias:**
1. Baixar todos os arquivos do Firebase Storage
2. Organizar em estrutura de pastas local
3. Implementar endpoints de upload/download
4. Implementar validação de permissões (replicar Storage Rules)
5. Configurar IIS para servir arquivos estáticos
6. Substituir `firebase/storage` no frontend por chamadas à API

### 4. Cloud Functions → API REST Local

#### Cloud Functions Atuais (functions/src/index.ts)

**Functions Implementadas:**
1. `updateUserRoleSecure` - Atualizar role de usuário
2. `getAllPublicUserProfilesCallable` - Listar perfis públicos
3. `updateManagerSecure` - Atualizar manager de usuário
4. `sendHRRequestEmail` - Enviar email de solicitação RH
5. `send2FACodeEmail` - Enviar código 2FA
6. `verify2FACodeSecure` - Verificar código 2FA
7. `createInAppNotificationSecure` - Criar notificação
8. `uploadPrivateFileCallable` - Upload de arquivo privado
9. `uploadCompanyFileCallable` - Upload de arquivo da empresa

#### Migração para API REST

```javascript
// server.js - Express API
const express = require('express');
const app = express();

// Middleware
app.use(express.json());
app.use(authenticate); // JWT middleware

// Rotas
app.post('/api/users/:userId/role', requireAdmin, updateUserRole);
app.get('/api/users/public', getPublicProfiles);
app.post('/api/users/:userId/manager', requireAdmin, updateManager);
app.post('/api/hr-requests/:id/email', sendHREmail);
app.post('/api/auth/2fa/send', send2FACode);
app.post('/api/auth/2fa/verify', verify2FACode);
app.post('/api/notifications', createNotification);
app.post('/api/files/private', upload.single('file'), uploadPrivateFile);
app.post('/api/files/company', requireManager, upload.single('file'), uploadCompanyFile);

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});
```

**Ações Necessárias:**
1. Converter cada Cloud Function em endpoint REST
2. Manter mesma lógica de validação e sanitização
3. Implementar middleware de autenticação JWT
4. Implementar middleware de autorização (roles)
5. Substituir `getFunctions()` no frontend por `fetch()` ou `axios`

### 5. Notificações Push (Firebase Messaging → Alternativas)

#### Firebase Messaging Atual
- Push notifications via FCM
- Service Worker: `public/firebase-messaging-sw.js`
- Tokens salvos em `userDevices` collection

#### Opções de Migração

**Opção A: OneSignal (Recomendado)**
- Gratuito até 10k usuários
- Suporta web, mobile, email
- API simples

**Opção B: Web Push Protocol (Nativo)**
- Gratuito
- Requer VAPID keys
- Mais complexo

**Opção C: Pusher/Ably**
- Pago
- Real-time messaging
- Fácil integração

**Ações Necessárias:**
1. Escolher provedor de push notifications
2. Migrar tokens de dispositivos
3. Atualizar service worker
4. Implementar envio de notificações no backend

---

## 📊 Estrutura de Dados (Firestore)

### Coleções Principais

#### userProfiles
```typescript
{
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: 'admin' | 'manager' | 'user';
  managerUid: string | null;
  position: string;
  department: string;
  birthDate: string;
  hireDate: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  twoFactorEnabled: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### posts
```typescript
{
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  authorPosition: string;
  content: string;
  imageUrl: string | null;
  likeCount: number;
  commentCount: number;
  reactions: { [userId: string]: string };
  userReactions: { [userId: string]: string };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### hrRequests
```typescript
{
  requesterUid: string;
  managerUid: string;
  type: string;
  status: 'pending' | 'approved' | 'rejected';
  details: string;
  startDate: string;
  endDate: string;
  managerFeedback: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### companyFiles
```typescript
{
  fileName: string;
  fileUrl: string;
  folderId: string;
  uploadedBy: string;
  uploadedAt: Timestamp;
  size: number;
  mimeType: string;
}
```

#### companyFolders
```typescript
{
  name: string;
  isPrivate: boolean;
  authorizedUsers: string[];
  createdBy: string;
  createdAt: Timestamp;
}
```

**Documentação Completa:** Ver `firestore.rules` para estrutura detalhada

---

## 🗑️ Arquivos para Deletar (Faxina)

### Documentação de Desenvolvimento (Pode Deletar)

**Correções de Bugs:**
- `FIX_*.md` (60+ arquivos) - Histórico de correções
- `DEPLOY_*.md` - Instruções de deploy já executadas
- `CONFIRMATION_*.md` - Confirmações de correções
- `STATUS_*.md` - Status temporários

**Verificações de Segurança:**
- `VERIFICATION_*.md` (exceto `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`)

**Implementações:**
- `IMPLEMENTACAO_*.md` - Histórico de implementações
- `RESUMO_*.md` (exceto este arquivo)
- `SISTEMA_*.md` - Documentação de sistemas específicos

**Organograma:**
- `src/components/org-chart/*.md` (todos os arquivos .md)

**Outros:**
- `console-log.txt`
- `COMANDOS_CORS.txt`
- `cors.json` (se não usar CORS)
- `AI_RULES.md` (regras internas de desenvolvimento)

### Arquivos para MANTER

**Essenciais:**
- `README_ARQUITETURA.md` (este arquivo)
- `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md` (resumo de segurança)
- `firestore.rules` (referência para validações)
- `storage.rules` (referência para validações)
- `.env.local.example` (template de variáveis)
- `package.json` e `package-lock.json`
- `firebase.json` (referência de configuração)

**Código Fonte:**
- Toda a pasta `src/`
- Toda a pasta `functions/src/`
- Toda a pasta `public/`

---

## 🎯 Checklist de Migração

### Fase 1: Preparação (1-2 semanas)
- [ ] Escolher stack backend (Node.js + Express recomendado)
- [ ] Escolher banco de dados (PostgreSQL ou MongoDB)
- [ ] Configurar servidor IIS/Node.js
- [ ] Exportar dados do Firestore
- [ ] Baixar arquivos do Firebase Storage
- [ ] Documentar APIs atuais (Cloud Functions)

### Fase 2: Backend (2-3 semanas)
- [ ] Implementar autenticação JWT
- [ ] Implementar 2FA
- [ ] Criar schemas/tabelas do banco
- [ ] Importar dados para novo banco
- [ ] Implementar API REST (substituir Cloud Functions)
- [ ] Implementar upload/download de arquivos
- [ ] Implementar validações de segurança (replicar Rules)
- [ ] Implementar envio de emails (nodemailer)
- [ ] Configurar CORS

### Fase 3: Frontend (1-2 semanas)
- [ ] Criar camada de abstração para API
- [ ] Substituir `firebase/auth` por API local
- [ ] Substituir `firebase/firestore` por API local
- [ ] Substituir `firebase/storage` por API local
- [ ] Substituir `getFunctions()` por `fetch()`/`axios`
- [ ] Atualizar variáveis de ambiente
- [ ] Testar todas as funcionalidades

### Fase 4: Deploy e Testes (1 semana)
- [ ] Configurar IIS para servir SPA
- [ ] Configurar SSL/HTTPS
- [ ] Configurar backup automático do banco
- [ ] Configurar logs e monitoramento
- [ ] Testes de carga
- [ ] Testes de segurança
- [ ] Documentar procedimentos de deploy

**Tempo Total Estimado:** 5-8 semanas

---

## 📚 Recursos Adicionais

### Documentação de Referência
- **Segurança:** `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`
- **Firestore Rules:** `firestore.rules` (validações server-side)
- **Storage Rules:** `storage.rules` (validações de arquivos)
- **Cloud Functions:** `functions/src/index.ts` (lógica de negócio)

### Tecnologias Recomendadas para Migração

**Backend:**
- Node.js 20+ LTS
- Express.js 4.x
- jsonwebtoken (JWT)
- bcrypt (hash de senhas)
- Prisma ou TypeORM (ORM)
- nodemailer (emails)
- multer (upload de arquivos)
- helmet (segurança)
- cors (CORS)

**Banco de Dados:**
- PostgreSQL 15+ (recomendado)
- MongoDB 6+ (alternativa)

**Servidor:**
- IIS 10+ (Windows Server)
- Node.js via iisnode
- PM2 (process manager)

### Comandos Úteis

```bash
# Desenvolvimento
npm run dev                 # Iniciar frontend
cd functions && npm run build  # Compilar functions

# Build
npm run build              # Build para produção
npm run preview            # Preview do build

# Firebase
firebase deploy --only hosting    # Deploy frontend
firebase deploy --only functions  # Deploy functions
firebase deploy --only firestore  # Deploy rules
firebase deploy --only storage    # Deploy storage rules

# Exportar dados
firestore-export --accountCredentials serviceAccountKey.json --backupFile backup.json
```

---

## 🆘 Suporte

**Contato:** Equipe de Desenvolvimento  
**Última Atualização:** 20 de fevereiro de 2026  
**Versão:** 1.0

---

**Tempo de Leitura:** ~15 minutos  
**Objetivo Alcançado:** ✅ Documentação completa para migração Firebase → On-Premise
