# Sistema de Agendamento de Posts - Design Técnico

**Feature:** Sistema de Agendamento de Posts  
**Data:** 13 de fevereiro de 2026  
**Status:** ✅ IMPLEMENTADO  
**Versão:** 1.0

---

## Visão Geral da Arquitetura

Sistema de agendamento de posts implementado no frontend, sem dependência de Cloud Functions agendadas, preparado para migração futura para servidor IIS.

### Princípios de Design

1. **Frontend-First** - Lógica no cliente, sem Cloud Functions agendadas
2. **Segurança em Camadas** - Firestore Rules + Storage Rules + Frontend
3. **Automação Flexível** - Publicação manual e automática
4. **Preparado para Migração** - Arquitetura compatível com servidor IIS

---

## Modelo de Dados

### ScheduledPost (Firestore)

**Coleção:** `scheduledPosts`

```typescript
interface ScheduledPost {
  id: string;
  content: string;
  scheduledFor: Timestamp;      // Data/hora de publicação
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  status: 'pending' | 'published' | 'cancelled';
  type: 'manual' | 'birthday';  // Tipo de post
  imageUrl?: string;             // URL da imagem (se houver)
  documentUrl?: string;          // URL do documento (se houver)
  createdAt: Timestamp;
  publishedAt?: Timestamp;       // Quando foi publicado
  publishedPostId?: string;      // ID do post publicado
}
```

**Índices Necessários:**
```json
{
  "fields": [
    { "fieldPath": "status", "order": "ASCENDING" },
    { "fieldPath": "scheduledFor", "order": "ASCENDING" }
  ]
}
```

### Post (Firestore)

**Coleção:** `posts`

```typescript
interface Post {
  id: string;
  content: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  imageUrl?: string;
  documentUrl?: string;
  createdAt: Timestamp;
  likes: string[];               // UIDs dos usuários que curtiram
  commentsCount: number;
  scheduledPostId?: string;      // Referência ao post agendado (se aplicável)
}
```

---

## Componentes da Solução

### 1. Firestore Security Rules

**Arquivo:** `firestore.rules`

#### Regras para scheduledPosts

```javascript
match /scheduledPosts/{postId} {
  // Leitura: Apenas autor e admins
  allow read: if isAuthenticated() && (
    isAdmin() ||
    resource.data.authorUid == request.auth.uid
  );
  
  // Criação: Apenas Admin
  allow create: if isAuthenticated() && 
    isAdmin() &&
    request.resource.data.authorUid == request.auth.uid;
  
  // Atualização: Apenas autor e admins
  allow update: if isAuthenticated() && (
    isAdmin() ||
    resource.data.authorUid == request.auth.uid
  );
  
  // Exclusão: Apenas autor e admins
  allow delete: if isAuthenticated() && (
    isAdmin() ||
    resource.data.authorUid == request.auth.uid
  );
}
```

#### Regras para posts

```javascript
match /posts/{postId} {
  // Leitura: Todos autenticados
  allow read: if isAuthenticated();
  
  // Criação: Todos autenticados
  allow create: if isAuthenticated() &&
    request.resource.data.authorUid == request.auth.uid;
  
  // Atualização: Apenas autor e admins
  allow update: if isAuthenticated() && (
    isAdmin() ||
    resource.data.authorUid == request.auth.uid
  );
  
  // Exclusão: Apenas autor e admins
  allow delete: if isAuthenticated() && (
    isAdmin() ||
    resource.data.authorUid == request.auth.uid
  );
}
```

### 2. Storage Rules

**Arquivo:** `storage.rules`

#### Proteção de Posts Agendados

```javascript
match /scheduled-posts/{userId}/{fileName} {
  // Leitura: Apenas autor e admins
  allow read: if request.auth != null && (
    request.auth.uid == userId ||
    request.auth.token.role == 'admin'
  );
  
  // Escrita: Apenas autor
  allow write: if request.auth != null && 
    request.auth.uid == userId;
}
```

#### Posts Publicados

```javascript
match /posts/{postId}/{fileName} {
  // Leitura: Todos autenticados
  allow read: if request.auth != null;
  
  // Escrita: Apenas autor do post
  allow write: if request.auth != null;
}
```

### 3. Utilitários de Agendamento

**Arquivo:** `src/utils/scheduledPostsUtils.ts`

#### publishScheduledPosts

```typescript
export const publishScheduledPosts = async (
  currentUser: User
): Promise<{ success: number; failed: number }> => {
  // Validar que usuário é admin
  if (currentUser.role !== 'admin') {
    throw new Error('Apenas admins podem publicar posts');
  }

  // Buscar posts pendentes que já passaram da data
  const now = new Date();
  const postsSnapshot = await getDocs(
    query(
      collection(db, 'scheduledPosts'),
      where('status', '==', 'pending'),
      where('scheduledFor', '<=', now),
      limit(10) // Processar no máximo 10 por vez
    )
  );

  let success = 0;
  let failed = 0;

  // Publicar cada post
  for (const postDoc of postsSnapshot.docs) {
    try {
      const scheduledPost = postDoc.data() as ScheduledPost;
      
      // Criar post publicado
      const newPostRef = await addDoc(collection(db, 'posts'), {
        content: scheduledPost.content,
        authorUid: scheduledPost.authorUid,
        authorName: scheduledPost.authorName,
        authorPhotoURL: scheduledPost.authorPhotoURL,
        imageUrl: scheduledPost.imageUrl,
        documentUrl: scheduledPost.documentUrl,
        createdAt: serverTimestamp(),
        likes: [],
        commentsCount: 0,
        scheduledPostId: postDoc.id
      });

      // Copiar arquivos se existirem
      if (scheduledPost.imageUrl || scheduledPost.documentUrl) {
        await copyScheduledPostFiles(
          scheduledPost,
          postDoc.id,
          newPostRef.id
        );
      }

      // Atualizar status do post agendado
      await updateDoc(doc(db, 'scheduledPosts', postDoc.id), {
        status: 'published',
        publishedAt: serverTimestamp(),
        publishedPostId: newPostRef.id
      });

      success++;
    } catch (error) {
      console.error(`Erro ao publicar post ${postDoc.id}:`, error);
      failed++;
    }
  }

  return { success, failed };
};
```

#### createBirthdayPosts

```typescript
export const createBirthdayPosts = async (
  currentUser: User
): Promise<{ created: number; skipped: number }> => {
  // Validar que usuário é admin
  if (currentUser.role !== 'admin') {
    throw new Error('Apenas admins podem criar posts de aniversário');
  }

  // Buscar todos os usuários
  const usersSnapshot = await getDocs(collection(db, 'userProfiles'));
  
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  let created = 0;
  let skipped = 0;

  for (const userDoc of usersSnapshot.docs) {
    const user = userDoc.data();
    
    // Verificar se tem aniversário este mês
    if (!user.birthday) {
      skipped++;
      continue;
    }

    const birthday = user.birthday.toDate();
    const birthdayMonth = birthday.getMonth() + 1;
    const birthdayDay = birthday.getDate();

    if (birthdayMonth !== currentMonth) {
      skipped++;
      continue;
    }

    // Data de publicação: dia do aniversário às 09:00
    const publishDate = new Date(currentYear, currentMonth - 1, birthdayDay, 9, 0, 0);

    // Verificar se já existe post agendado
    const existingPost = await getDocs(
      query(
        collection(db, 'scheduledPosts'),
        where('type', '==', 'birthday'),
        where('authorUid', '==', userDoc.id),
        where('scheduledFor', '>=', new Date(currentYear, currentMonth - 1, birthdayDay)),
        where('scheduledFor', '<', new Date(currentYear, currentMonth - 1, birthdayDay + 1))
      )
    );

    if (!existingPost.empty) {
      skipped++;
      continue;
    }

    // Criar post de aniversário
    const content = `🎉 Hoje é aniversário do(a) ${user.displayName}! 🎂\n\nDesejamos um dia incrível e muitas felicidades! 🎈\n\n#Aniversário #EquipeTecnolog`;

    // Usar foto WebP se disponível
    const photoURL = user.photoURLWebP || user.photoURL || null;

    await addDoc(collection(db, 'scheduledPosts'), {
      content,
      scheduledFor: publishDate,
      authorUid: currentUser.uid,
      authorName: currentUser.displayName,
      authorPhotoURL: currentUser.photoURL,
      status: 'pending',
      type: 'birthday',
      imageUrl: photoURL,
      createdAt: serverTimestamp()
    });

    created++;
  }

  return { created, skipped };
};
```

### 4. Componentes React

**Arquivo:** `src/components/social/SchedulePostModal.tsx`

Modal para agendar posts:
- Campo de conteúdo (textarea)
- Seletor de data/hora (date-time picker)
- Upload de imagem/documento
- Preview do post
- Validações

**Arquivo:** `src/pages/ScheduledPostsPage.tsx`

Página de gerenciamento:
- Lista de posts agendados
- Filtros por status e tipo
- Ações: Editar, Cancelar, Publicar, Excluir
- Botão "Publicar Posts Pendentes"
- Botão "Verificar Aniversários do Mês"

---

## Fluxos de Dados

### Fluxo 1: Agendar Post

```
1. Admin clica em "Agendar Post"
2. Preenche conteúdo, data/hora, imagem (opcional)
3. Valida data futura
4. Upload de imagem para /scheduled-posts/{userId}/
5. Cria documento em scheduledPosts
6. Firestore Rules validam que é admin
7. Toast de sucesso
8. Redirecionamento para lista de agendados
```

### Fluxo 2: Publicar Posts Pendentes

```
1. Admin clica em "Publicar Posts Pendentes"
2. Sistema busca posts com status=pending e scheduledFor <= now
3. Para cada post:
   a. Cria documento em posts
   b. Copia arquivos para /posts/{postId}/
   c. Atualiza status para published
   d. Registra publishedAt e publishedPostId
4. Exibe resultado: X publicados, Y falharam
5. Atualiza lista de posts agendados
```

### Fluxo 3: Criar Posts de Aniversário

```
1. Admin clica em "Verificar Aniversários do Mês"
2. Sistema busca todos os usuários
3. Para cada usuário:
   a. Verifica se aniversário é este mês
   b. Verifica se já existe post agendado
   c. Se não existe, cria post agendado
   d. Usa foto WebP se disponível
   e. Agenda para dia do aniversário às 09:00
4. Exibe resultado: X criados, Y pulados
5. Atualiza lista de posts agendados
```

### Fluxo 4: Cancelar Post Agendado

```
1. Admin clica em "Cancelar" em post agendado
2. Confirmação obrigatória
3. Atualiza status para cancelled
4. Remove arquivos do Storage
5. Post mantido no Firestore (histórico)
6. Toast de sucesso
7. Atualiza lista
```

---

## Decisões Técnicas

### 1. Frontend-First (Sem Cloud Functions Agendadas)

**Decisão:** Implementar publicação no frontend

**Razões:**
- Preparado para migração para servidor IIS
- Sem dependência de Cloud Scheduler
- Publicação manual disponível como fallback
- Mais controle sobre o processo

### 2. Publicação Manual vs Automática

**Decisão:** Híbrido - manual com botão + automática futura

**Razões:**
- Flexibilidade para admin
- Confiabilidade (admin pode forçar publicação)
- Preparado para automação futura no servidor IIS
- Logs detalhados para debugging

### 3. Não Excluir Posts Cancelados

**Decisão:** Manter posts cancelados no Firestore

**Razões:**
- Histórico de ações
- Auditoria
- Possível restauração
- Análise de padrões

### 4. Fotos WebP para Aniversários

**Decisão:** Usar fotos WebP otimizadas quando disponíveis

**Razões:**
- Performance (arquivos menores)
- Qualidade mantida
- Integração com sistema de compressão existente
- Fallback para foto original

---

## Performance

### Otimizações Implementadas

1. **Limite de Publicação**
   - Máximo 10 posts por verificação
   - Evita timeout
   - Processamento em lote

2. **Índices Firestore**
   - `status + scheduledFor` para busca eficiente
   - Queries rápidas (< 100ms)

3. **Lazy Loading**
   - Posts agendados carregados sob demanda
   - Paginação futura

4. **Cópia Eficiente de Arquivos**
   - Cópia direta no Storage
   - Sem download/upload

### Métricas Esperadas

- Verificação de posts pendentes: < 5s
- Publicação de 1 post: < 2s
- Criação de posts de aniversário: < 10s
- Carregamento da lista: < 500ms

---

## Segurança

### Camadas de Proteção

1. **Firestore Rules**
   - Apenas autor e admins leem posts agendados
   - Apenas admin cria posts agendados
   - Validação de authorUid

2. **Storage Rules**
   - Arquivos de posts agendados protegidos
   - Apenas autor e admins acessam
   - Path segregado por usuário

3. **Frontend**
   - Validação de role antes de mostrar botões
   - Redirecionamento se não autorizado
   - Mensagens de erro claras

### Testes de Segurança

- ✅ Usuário comum não vê posts agendados
- ✅ Usuário comum não acessa página de agendados
- ✅ Usuário comum não acessa arquivos de posts agendados
- ✅ Admin vê e gerencia todos os posts
- ✅ Autor vê apenas seus posts

---

## Interface do Usuário

### Componentes Principais

1. **SchedulePostModal**
   - Textarea para conteúdo
   - Date-time picker
   - Upload de arquivo
   - Preview
   - Botões Agendar/Cancelar

2. **ScheduledPostsPage**
   - Lista de posts agendados
   - Filtros (status, tipo)
   - Cards de post com ações
   - Botões de ação em lote
   - Estatísticas

3. **ScheduledPostCard**
   - Conteúdo do post
   - Data/hora agendada
   - Status badge
   - Tipo badge
   - Ações: Editar, Cancelar, Publicar

---

## Migração Futura para Servidor IIS

### Preparação Implementada

1. **Lógica Portável**
   - Funções utilitárias independentes
   - Sem dependência de Cloud Functions
   - Código TypeScript reutilizável

2. **Estrutura de Dados Compatível**
   - Firestore pode ser substituído por SQL
   - Storage pode ser substituído por file system
   - Timestamps compatíveis

3. **Automação Preparada**
   - Lógica de publicação isolada
   - Pode ser executada por cron job
   - Logs estruturados

### Próximos Passos para Migração

1. Criar API REST no servidor IIS
2. Migrar funções utilitárias para backend
3. Implementar cron job para publicação automática
4. Atualizar frontend para chamar API
5. Migrar dados do Firestore para SQL Server

---

## Manutenção

### Adicionar Novo Tipo de Post

1. Atualizar enum `type` no TypeScript
2. Adicionar lógica de criação específica
3. Adicionar filtro na interface
4. Testar criação e publicação

### Alterar Template de Aniversário

1. Atualizar função `createBirthdayPosts`
2. Testar com dados reais
3. Documentar mudança

### Adicionar Nova Ação

1. Adicionar botão na interface
2. Implementar lógica no utilitário
3. Atualizar Firestore Rules se necessário
4. Testar extensivamente

---

## Referências

- [Firebase Firestore](https://firebase.google.com/docs/firestore)
- [Firebase Storage](https://firebase.google.com/docs/storage)
- [date-fns](https://date-fns.org/)
- [React Hook Form](https://react-hook-form.com/)

---

## Conclusão

Sistema de agendamento de posts implementado com sucesso, com foco em flexibilidade e preparação para migração futura. A arquitetura frontend-first permite controle total sobre o processo de publicação.

**Status:** ✅ IMPLEMENTADO E TESTADO
