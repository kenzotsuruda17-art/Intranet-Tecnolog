# Correções de Segurança - Design Técnico

**Feature:** Correções de Segurança  
**Data:** 13 de fevereiro de 2026  
**Status:** ✅ IMPLEMENTADO  
**Versão:** 1.0

---

## Visão Geral da Arquitetura

Este documento descreve a arquitetura técnica implementada para corrigir 15 vulnerabilidades de segurança identificadas na auditoria. A abordagem utiliza múltiplas camadas de defesa:

1. **Firestore Security Rules** - Primeira linha de defesa, validação server-side
2. **Cloud Functions** - Lógica de negócio segura, validação de permissões
3. **Frontend** - Interface segura, validação UX

---

## Princípios de Design

### Defesa em Profundidade
- Múltiplas camadas de segurança
- Falha segura (deny by default)
- Validação server-side obrigatória

### Zero Trust
- Nunca confiar em dados do cliente
- Validar todas as operações no servidor
- Usar Custom Claims para autorização

### Princípio do Menor Privilégio
- Usuários têm apenas permissões necessárias
- Admins têm controle total
- Managers têm acesso limitado

---

## Componentes da Solução

### 1. Firestore Security Rules

**Arquivo:** `firestore.rules`

#### Helpers de Autenticação
```javascript
function isAuthenticated() {
  return request.auth != null;
}

function isAdmin() {
  return isAuthenticated() && request.auth.token.role == 'admin';
}

function isManager() {
  return isAuthenticated() && request.auth.token.role == 'manager';
}
```

#### Proteção de Perfis de Usuário
- Bloqueio de alteração de campos sensíveis: `role`, `email`, `managerUid`
- Apenas admins podem alterar roles
- Validação usando Custom Claims

#### Proteção de Posts Agendados
- Apenas autor e admins podem ler posts agendados
- Validação de `scheduledFor` e `published`

#### Proteção de Pastas Privadas
- Validação de `isPrivate` e `authorizedUsers`
- Apenas usuários autorizados podem acessar
- Admins têm acesso total

#### Proteção de Arquivos Privados
- Apenas proprietário pode ler/escrever
- Validação de `userId`

#### Proteção de Solicitações de RH
- Apenas solicitante, manager atribuído e admins podem ler
- Apenas manager e admins podem alterar status

#### Bloqueio de Notificações Diretas
- Criação de notificações bloqueada para usuários
- Apenas Cloud Functions podem criar notificações

### 2. Storage Rules

**Arquivo:** `storage.rules`

#### Proteção de Posts Agendados
```javascript
match /scheduled-posts/{userId}/{allPaths=**} {
  allow read: if request.auth != null && 
    (request.auth.uid == userId || isAdmin());
  allow write: if request.auth != null && request.auth.uid == userId;
}
```

#### Proteção de Arquivos da Empresa
```javascript
match /company-files/{folderId}/{fileName} {
  allow read: if isAdmin(); // Apenas admins leem diretamente
  allow write: if isAuthenticated() && (isAdmin() || isManager());
}
```

#### Proteção de Arquivos Privados
```javascript
match /private-files/{userId}/{fileName} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

### 3. Cloud Functions

**Arquivo:** `functions/src/index.ts`

#### Funções de Segurança Implementadas

##### 1. `updateUserRoleSecure`
- **Propósito:** Atualizar role de usuário com validação
- **Validação:** Apenas admins
- **Audit Trail:** Registra alterações

##### 2. `updateUserManagerSecure`
- **Propósito:** Atualizar manager de usuário
- **Validação:** Apenas admins
- **Audit Trail:** Registra alterações

##### 3. `getCompanyFoldersSecure`
- **Propósito:** Listar pastas com validação de permissões
- **Validação:** Filtra pastas privadas server-side
- **Retorno:** Apenas pastas autorizadas

##### 4. `getCompanyFilesSecure`
- **Propósito:** Listar arquivos com validação de pasta pai
- **Validação:** Verifica permissões da pasta
- **Retorno:** Apenas arquivos de pastas autorizadas

##### 5. `getCompanyFileUrlSecure`
- **Propósito:** Gerar URL temporária para arquivo
- **Validação:** Verifica permissões da pasta pai
- **Retorno:** Signed URL com expiração de 1 hora

##### 6. `getPrivateFileUrlCallable`
- **Propósito:** Gerar URL temporária para arquivo privado
- **Validação:** Verifica propriedade do arquivo
- **Retorno:** Signed URL com expiração de 1 hora

##### 7. `getPrivateFilesCallable`
- **Propósito:** Listar arquivos privados do usuário
- **Validação:** Apenas proprietário
- **Retorno:** Lista de arquivos com URLs temporárias

##### 8. `createInAppNotificationSecure`
- **Propósito:** Criar notificação in-app com template
- **Validação:** Permissões por tipo de notificação
- **Templates:** Predefinidos server-side

##### 9. `sendPushNotificationSecure`
- **Propósito:** Enviar notificação push com template
- **Validação:** Permissões por tipo
- **Templates:** Predefinidos server-side

##### 10. `sendHRRequestEmail`
- **Propósito:** Enviar email de solicitação de RH
- **Validação:** Busca dados do Firestore
- **Template:** Predefinido server-side

##### 11. `sendHRRequestStatusEmail`
- **Propósito:** Enviar email de status de solicitação
- **Validação:** Busca dados do Firestore
- **Template:** Predefinido server-side

### 4. Frontend

**Arquivos Modificados:**
- `src/context/AuthContext.tsx`
- `src/pages/CompanyFilesPage.tsx`
- `src/pages/PrivateFilesPage.tsx`
- `src/pages/HRRequestsPage.tsx`

#### Mudanças Implementadas

##### AuthContext
- Adicionadas funções para chamar Cloud Functions seguras
- Removidas queries diretas ao Firestore para dados sensíveis
- Implementado cache de permissões

##### CompanyFilesPage
- Usa `getCompanyFoldersSecure` para listar pastas
- Usa `getCompanyFilesSecure` para listar arquivos
- Usa `getCompanyFileUrlSecure` para download/visualização
- Removida lógica de filtragem client-side

##### PrivateFilesPage
- Usa `getPrivateFilesCallable` para listar arquivos
- Usa `getPrivateFileUrlCallable` para download/visualização
- Removido armazenamento de URLs no Firestore

---

## Fluxos de Segurança

### Fluxo 1: Acesso a Pasta Privada

```
1. Usuário clica em pasta
2. Frontend chama getCompanyFilesSecure(folderId)
3. Cloud Function:
   a. Busca pasta no Firestore
   b. Verifica se isPrivate
   c. Valida se userId está em authorizedUsers
   d. Se autorizado, retorna arquivos
   e. Se não autorizado, retorna erro
4. Frontend exibe arquivos ou mensagem de erro
```

### Fluxo 2: Download de Arquivo da Empresa

```
1. Usuário clica em download
2. Frontend chama getCompanyFileUrlSecure(folderId, fileName)
3. Cloud Function:
   a. Busca pasta no Firestore
   b. Verifica permissões (igual fluxo 1)
   c. Gera Signed URL temporária (1 hora)
   d. Retorna URL
4. Frontend abre URL em nova aba
5. Storage Rules permitem acesso via Signed URL
```

### Fluxo 3: Criação de Notificação In-App

```
1. Sistema precisa notificar usuário
2. Backend chama createInAppNotificationSecure({
     userId, type, contextId
   })
3. Cloud Function:
   a. Valida permissões do caller
   b. Busca template predefinido
   c. Busca dados do contexto (post, HR request, etc)
   d. Gera mensagem e link
   e. Cria documento no Firestore
4. Usuário recebe notificação
```

### Fluxo 4: Atualização de Role

```
1. Admin clica em "Alterar Role"
2. Frontend chama updateUserRoleSecure(userId, newRole)
3. Cloud Function:
   a. Valida que caller é admin (Custom Claim)
   b. Atualiza Custom Claim do usuário
   c. Atualiza documento no Firestore
   d. Registra audit trail
4. Frontend atualiza UI
5. Usuário precisa fazer refresh do token
```

---

## Decisões Técnicas

### 1. Signed URLs vs Tokens Permanentes

**Decisão:** Usar Signed URLs temporárias (1 hora)

**Razões:**
- Tokens permanentes podem vazar
- Signed URLs expiram automaticamente
- Melhor controle de acesso
- Conformidade com princípio de menor privilégio

### 2. Cloud Functions vs Firestore Rules Only

**Decisão:** Usar ambos (defesa em profundidade)

**Razões:**
- Firestore Rules são primeira linha de defesa
- Cloud Functions permitem lógica complexa
- Múltiplas camadas aumentam segurança
- Facilita auditoria e logging

### 3. Custom Claims vs Firestore Lookup

**Decisão:** Usar Custom Claims para roles

**Razões:**
- Performance (sem query adicional)
- Validação em Firestore Rules
- Sincronização automática
- Padrão recomendado pelo Firebase

### 4. Templates Predefinidos vs Conteúdo Dinâmico

**Decisão:** Templates predefinidos server-side

**Razões:**
- Previne phishing
- Consistência de mensagens
- Facilita manutenção
- Melhor UX

---

## Segurança por Camada

### Camada 1: Firestore Rules
- ✅ Validação de autenticação
- ✅ Validação de autorização (Custom Claims)
- ✅ Bloqueio de campos sensíveis
- ✅ Validação de propriedade

### Camada 2: Cloud Functions
- ✅ Validação de permissões
- ✅ Lógica de negócio segura
- ✅ Geração de URLs temporárias
- ✅ Templates predefinidos
- ✅ Audit trail

### Camada 3: Frontend
- ✅ Validação UX
- ✅ Mensagens de erro claras
- ✅ Uso de Cloud Functions seguras
- ✅ Sem lógica de segurança crítica

---

## Tratamento de Erros

### Erros de Permissão
```typescript
if (!isAuthorized) {
  throw new functions.https.HttpsError(
    'permission-denied',
    'Você não tem permissão para acessar este recurso'
  );
}
```

### Erros de Validação
```typescript
if (!folderId) {
  throw new functions.https.HttpsError(
    'invalid-argument',
    'folderId é obrigatório'
  );
}
```

### Erros de Recurso Não Encontrado
```typescript
if (!folder.exists) {
  throw new functions.https.HttpsError(
    'not-found',
    'Pasta não encontrada'
  );
}
```

---

## Performance

### Otimizações Implementadas

1. **Cache de Custom Claims**
   - Claims cacheados no token
   - Refresh apenas quando necessário

2. **Signed URLs com Expiração**
   - URLs válidas por 1 hora
   - Reduz chamadas ao Storage

3. **Queries Otimizadas**
   - Índices criados no Firestore
   - Queries limitadas ao necessário

4. **Lazy Loading**
   - Arquivos carregados sob demanda
   - Pastas carregadas progressivamente

### Métricas Esperadas

- Latência de Cloud Functions: 100-300ms
- Geração de Signed URL: 50-100ms
- Validação de Firestore Rules: <10ms

---

## Monitoramento e Auditoria

### Logs Implementados

1. **Alterações de Role**
   - Quem alterou
   - Quando alterou
   - Valor anterior e novo

2. **Acessos a Arquivos**
   - Quem acessou
   - Qual arquivo
   - Quando acessou

3. **Criação de Notificações**
   - Quem criou
   - Para quem
   - Tipo de notificação

### Alertas Recomendados

- Múltiplas tentativas de acesso negado
- Alterações de role fora do horário comercial
- Acesso a arquivos sensíveis
- Falhas de autenticação

---

## Testes de Segurança

### Testes Realizados

1. ✅ Usuário não autorizado não acessa pasta privada
2. ✅ Usuário não pode alterar próprio role
3. ✅ Signed URLs expiram após 1 hora
4. ✅ Notificações não podem ser criadas diretamente
5. ✅ Posts agendados não são visíveis antes da publicação
6. ✅ Arquivos privados não são acessíveis por outros usuários
7. ✅ Solicitações de RH não podem ser alteradas pelo solicitante

### Testes Pendentes

- [ ] Teste de carga em Cloud Functions
- [ ] Teste de penetração completo
- [ ] Auditoria de segurança externa

---

## Dependências

### Bibliotecas
- `firebase-admin`: ^12.0.0
- `firebase-functions`: ^5.0.0
- `@google-cloud/storage`: ^7.0.0

### Serviços Firebase
- Authentication (Custom Claims)
- Firestore (Security Rules)
- Cloud Storage (Storage Rules)
- Cloud Functions

---

## Configuração de Produção

### Variáveis de Ambiente

```bash
# Firebase Functions Config
firebase functions:config:set email.user="[email]"
firebase functions:config:set email.pass="[app-password]"
```

### Deploy

```bash
# Cloud Functions
firebase deploy --only functions

# Firestore Rules
firebase deploy --only firestore:rules

# Storage Rules
firebase deploy --only storage
```

---

## Manutenção

### Rotação de Credenciais

1. Gerar nova senha de app no Gmail
2. Atualizar Firebase Functions Config
3. Deploy das functions
4. Testar envio de emails

### Atualização de Regras

1. Modificar `firestore.rules` ou `storage.rules`
2. Testar localmente com emulador
3. Deploy para produção
4. Monitorar logs por 24h

### Adição de Novas Permissões

1. Adicionar Custom Claim se necessário
2. Atualizar Firestore Rules
3. Criar/atualizar Cloud Function
4. Atualizar frontend
5. Documentar mudança

---

## Referências

- [Firebase Security Rules](https://firebase.google.com/docs/rules)
- [Custom Claims](https://firebase.google.com/docs/auth/admin/custom-claims)
- [Cloud Functions Security](https://firebase.google.com/docs/functions/security)
- [Storage Security](https://firebase.google.com/docs/storage/security)

---

## Conclusão

A arquitetura implementada fornece múltiplas camadas de segurança, seguindo as melhores práticas do Firebase e princípios de segurança modernos. Todas as 15 vulnerabilidades identificadas foram corrigidas com sucesso.

**Status:** ✅ IMPLEMENTADO E TESTADO
