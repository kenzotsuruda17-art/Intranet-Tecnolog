# Documento de Design

## Overview

Este design especifica a abordagem para verificar e documentar o estado atual da correção da vulnerabilidade "Bypassable Two-Factor Authentication (2FA)". A análise preliminar do código indica que a implementação está completa com:

- Cloud Functions `verify2FACodeSecure` e `clear2FAVerifiedClaim` implementadas
- Firestore Rules com função `has2FAAccess()` aplicada em 17+ coleções
- Frontend refatorado para usar Cloud Functions seguras

O foco deste spec é TESTAR, VALIDAR e DOCUMENTAR a implementação existente, não re-implementar.

## Architecture

### Arquitetura de Segurança Implementada

```
┌─────────────┐         ┌──────────────────┐         ┌─────────────┐
│   Login     │────────>│  Firebase Auth   │────────>│  Firestore  │
│             │         │                  │         │   (Rules)   │
└─────────────┘         └──────────────────┘         └─────────────┘
     │                           │                           │
     ├─> signInWithEmail        │                           │
     │   ✅ Autenticado          │                           │
     │   ❌ Claim = undefined    │                           │
     │                           │                           │
     ↓                           ↓                           ↓
┌─────────────┐         ┌──────────────────┐         
│  2FA Verify │────────>│  Cloud Function  │         
│             │         │verify2FACodeSecure│         
└─────────────┘         └──────────────────┘         
     │                           │                           
     ├─> Envia código OTP       │                           
     │                           ├─> Valida código          
     │                           ├─> Set Custom Claim       
     │                           │   twoFactorVerified=true 
     │                           │                           
     ↓                           ↓                           ↓
┌─────────────┐                                     ┌─────────────┐
│  App Access │────────────────────────────────────>│  Firestore  │
│             │                                     │   (Rules)   │
└─────────────┘                                     └─────────────┘
     │                                                      │
     ├─> Tenta acessar dados                               │
     │                                                      ├─> Valida:
     │                                                      │   - Autenticado? ✅
     │                                                      │   - Claim exists? ✅
     │                                                      │   - Claim = true? ✅
     │                                                      │
     └──────────────────────────────────────────────────────┘
                        ✅ Acesso permitido
```

### Componentes Existentes

1. **Cloud Functions (functions/src/index.ts)**
   - `verify2FACodeSecure` (linhas 567-636): Valida código e seta Custom Claim
   - `clear2FAVerifiedClaim` (linhas 637-660): Remove Custom Claim no logout

2. **Firestore Rules (firestore.rules)**
   - `has2FAAccess()` helper (linhas 33-41): Valida Custom Claim
   - Aplicado em 17+ coleções

3. **Frontend (src/context/AuthContext.tsx)**
   - `callVerify2FACodeSecure` callable (linha 472)
   - `callClear2FAVerifiedClaim` callable (linha 473)
   - `verify2FACode` function (linha 3117): Usa Cloud Function segura
   - `logout` function (linha 3150): Limpa Custom Claim

## Components and Interfaces

### 1. Verificador de Implementação

**Responsabilidade:** Analisar o código-fonte para confirmar que a implementação está completa.

**Interface:**
```typescript
interface ImplementationVerifier {
  verifyCloudFunctions(): VerificationResult;
  verifyFirestoreRules(): VerificationResult;
  verifyFrontendIntegration(): VerificationResult;
  generateReport(): ImplementationReport;
}

interface VerificationResult {
  component: string;
  status: 'implemented' | 'missing' | 'partial';
  details: string[];
  codeReferences: CodeReference[];
}

interface CodeReference {
  file: string;
  lineStart: number;
  lineEnd: number;
  snippet: string;
}

interface ImplementationReport {
  cloudFunctions: VerificationResult;
  firestoreRules: VerificationResult;
  frontend: VerificationResult;
  overallStatus: 'complete' | 'incomplete';
  timestamp: Date;
}
```

### 2. Testador de Bypass

**Responsabilidade:** Executar testes práticos para verificar se o bypass via console é impossível.

**Interface:**
```typescript
interface BypassTester {
  testConsoleAccess(userId: string, collection: string): TestResult;
  testWithout2FA(): TestResult;
  testWith2FA(): TestResult;
  testAfterLogout(): TestResult;
  generateTestReport(): TestReport;
}

interface TestResult {
  testName: string;
  expected: 'blocked' | 'allowed';
  actual: 'blocked' | 'allowed';
  passed: boolean;
  error?: string;
  timestamp: Date;
}

interface TestReport {
  tests: TestResult[];
  passRate: number;
  failedTests: TestResult[];
  timestamp: Date;
}
```

### 3. Verificador de Deploy

**Responsabilidade:** Verificar se as correções estão deployadas em produção.

**Interface:**
```typescript
interface DeploymentVerifier {
  checkCloudFunctionsDeployed(): DeploymentStatus;
  checkFirestoreRulesDeployed(): DeploymentStatus;
  checkFrontendDeployed(): DeploymentStatus;
  generateDeploymentReport(): DeploymentReport;
}

interface DeploymentStatus {
  component: string;
  deployed: boolean;
  version?: string;
  lastDeployment?: Date;
  details: string[];
}

interface DeploymentReport {
  cloudFunctions: DeploymentStatus;
  firestoreRules: DeploymentStatus;
  frontend: DeploymentStatus;
  overallStatus: 'deployed' | 'not_deployed' | 'partial';
  timestamp: Date;
}
```

### 4. Atualizador de Documentação

**Responsabilidade:** Consolidar e atualizar a documentação baseado nas verificações.

**Interface:**
```typescript
interface DocumentationUpdater {
  analyzeExistingDocs(): DocumentationAnalysis;
  resolveConflicts(analysis: DocumentationAnalysis): Resolution[];
  generateConsolidatedDoc(
    implementation: ImplementationReport,
    tests: TestReport,
    deployment: DeploymentReport
  ): ConsolidatedDocument;
  updateExistingDocs(doc: ConsolidatedDocument): void;
}

interface DocumentationAnalysis {
  documents: DocumentInfo[];
  conflicts: Conflict[];
  missingInfo: string[];
}

interface DocumentInfo {
  path: string;
  status: string;
  lastModified: Date;
  claims: string[];
}

interface Conflict {
  documents: string[];
  conflictingClaims: string[];
  resolution: string;
}

interface ConsolidatedDocument {
  title: string;
  status: string;
  implementationEvidence: ImplementationReport;
  testResults: TestReport;
  deploymentStatus: DeploymentReport;
  recommendations: string[];
  timestamp: Date;
}
```

### 5. Monitor de Logs

**Responsabilidade:** Analisar logs para verificar funcionamento em produção.

**Interface:**
```typescript
interface LogMonitor {
  fetchCloudFunctionLogs(functionName: string, hours: number): Log[];
  fetchFirestoreLogs(hours: number): Log[];
  analyzeBypassAttempts(logs: Log[]): BypassAttempt[];
  generateMonitoringReport(): MonitoringReport;
}

interface Log {
  timestamp: Date;
  level: 'info' | 'warn' | 'error';
  message: string;
  userId?: string;
  metadata?: Record<string, any>;
}

interface BypassAttempt {
  timestamp: Date;
  userId: string;
  collection: string;
  blocked: boolean;
  reason: string;
}

interface MonitoringReport {
  totalVerifications: number;
  successfulVerifications: number;
  failedVerifications: number;
  bypassAttempts: BypassAttempt[];
  recommendations: string[];
  timestamp: Date;
}
```

## Data Models

### VerificationResult
```typescript
{
  component: "Cloud Functions",
  status: "implemented",
  details: [
    "verify2FACodeSecure found at line 567",
    "clear2FAVerifiedClaim found at line 637",
    "Both functions set/clear twoFactorVerified claim"
  ],
  codeReferences: [
    {
      file: "functions/src/index.ts",
      lineStart: 567,
      lineEnd: 636,
      snippet: "export const verify2FACodeSecure = ..."
    }
  ]
}
```

### TestResult
```typescript
{
  testName: "Console Access Without 2FA",
  expected: "blocked",
  actual: "blocked",
  passed: true,
  error: null,
  timestamp: "2026-02-13T10:30:00Z"
}
```

### DeploymentStatus
```typescript
{
  component: "Cloud Functions",
  deployed: true,
  version: "1.0.0",
  lastDeployment: "2026-02-13T09:00:00Z",
  details: [
    "verify2FACodeSecure: deployed",
    "clear2FAVerifiedClaim: deployed"
  ]
}
```

### ConsolidatedDocument
```typescript
{
  title: "Status: Bypassable 2FA - Verificação Completa",
  status: "✅ IMPLEMENTADO E DEPLOYADO",
  implementationEvidence: { /* ImplementationReport */ },
  testResults: { /* TestReport */ },
  deploymentStatus: { /* DeploymentReport */ },
  recommendations: [
    "Monitorar logs semanalmente",
    "Executar testes de bypass mensalmente",
    "Manter documentação atualizada"
  ],
  timestamp: "2026-02-13T11:00:00Z"
}
```

## Correctness Properties

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema - essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de correção verificáveis por máquina.*


### Property Reflection

Após análise do prework, identifiquei que a maioria dos critérios são testes de exemplo específicos (verificações pontuais) ao invés de propriedades universais. Isso é apropriado para este spec, pois estamos VERIFICANDO uma implementação existente, não testando comportamento genérico.

**Redundâncias Identificadas:**
- Critérios 2.2, 2.3, 2.4 são casos específicos de 2.1 (teste de bypass em diferentes coleções)
- Critério 4.3 é redundante com 3.5 (remoção de claim no logout)
- Critérios 7.1-7.5 são casos específicos de 1.4 (validação em coleções específicas)

**Consolidação:**
- Manter 2.1 como teste genérico de bypass, com 2.2-2.4 como sub-casos
- Remover 4.3 (já coberto por 3.5)
- Manter 1.4 como teste genérico de cobertura, com 7.1-7.5 como evidências

**Propriedades Não-Testáveis:**
- 8.4 e 8.5 são sobre ferramentas de observabilidade, não sobre o sistema em si

### Correctness Properties

Property 1: Implementação de Cloud Functions Verificável
*Para qualquer* análise do código-fonte em functions/src/index.ts, as funções `verify2FACodeSecure` e `clear2FAVerifiedClaim` devem existir e conter chamadas a `setCustomUserClaims` com o campo `twoFactorVerified`
**Validates: Requirements 1.1, 1.2**

Property 2: Implementação de Firestore Rules Verificável
*Para qualquer* análise do código-fonte em firestore.rules, a função helper `has2FAAccess()` deve existir e ser aplicada em todas as coleções sensíveis listadas (userProfiles, posts, hrRequests, companyFiles, companyFolders, privateFiles, announcements, events, notifications, reports, userDevices, scheduledBanners, appConfig, managerChangeLog, scheduledPosts)
**Validates: Requirements 1.3, 1.4, 7.1, 7.2, 7.3, 7.4, 7.5**

Property 3: Integração Frontend Verificável
*Para qualquer* análise do código-fonte em src/context/AuthContext.tsx, os callables `callVerify2FACodeSecure` e `callClear2FAVerifiedClaim` devem estar definidos e a função `verify2FACode` deve usar o callable ao invés de validação local
**Validates: Requirements 1.5**

Property 4: Bypass via Console Bloqueado
*Para qualquer* tentativa de acesso ao Firestore via console sem verificação 2FA (quando 2FA está habilitado), o sistema deve retornar erro "Missing or insufficient permissions" para todas as coleções sensíveis
**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 5: Fluxo 2FA Funcional
*Para qualquer* usuário com 2FA habilitado, o fluxo completo (login -> verificação 2FA -> acesso permitido) deve funcionar corretamente, com o Custom Claim sendo setado após verificação e permitindo acesso ao Firestore
**Validates: Requirements 2.5, 3.1, 3.2, 3.3, 3.4**

Property 6: Limpeza de Claim no Logout
*Para qualquer* usuário que faz logout, o Custom Claim `twoFactorVerified` deve ser removido e uma nova verificação 2FA deve ser requerida no próximo login
**Validates: Requirements 3.5, 4.4**

Property 7: Persistência de Claim Entre Sessões
*Para qualquer* usuário que verifica 2FA, o Custom Claim deve persistir entre reloads de página e fechamento/reabertura do navegador, até que o logout seja executado
**Validates: Requirements 4.1, 4.2**

Property 8: Usuários Sem 2FA Não Bloqueados
*Para qualquer* usuário que não tem 2FA habilitado (twoFactorEnabled = false), o acesso ao Firestore deve ser permitido sem verificação 2FA
**Validates: Requirements 4.5**

Property 9: Deploy Verificável
*Para qualquer* verificação do ambiente de produção, as Cloud Functions e Firestore Rules devem estar deployadas e o código frontend deve usar as Cloud Functions seguras
**Validates: Requirements 5.1, 5.2, 5.3**

Property 10: Logs de Operações 2FA
*Para qualquer* execução das Cloud Functions `verify2FACodeSecure` e `clear2FAVerifiedClaim`, logs devem ser registrados contendo timestamp, userId e resultado da operação
**Validates: Requirements 8.1, 8.2**

Property 11: Logs de Bloqueios de Acesso
*Para qualquer* tentativa de acesso bloqueada por falta de Custom Claim 2FA, um evento deve ser registrado nos logs do Firestore
**Validates: Requirements 8.3**

Property 12: Documentação Consolidada
*Para qualquer* revisão da documentação, deve existir um único documento de status consolidado que indica claramente o estado da implementação e deployment, com evidências e instruções de teste
**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

## Error Handling

### Cenários de Erro

1. **Cloud Function Não Encontrada**
   - Erro: Função `verify2FACodeSecure` ou `clear2FAVerifiedClaim` não existe
   - Tratamento: Reportar como "não implementado" no relatório de verificação
   - Ação: Implementar as funções conforme documentação

2. **Firestore Rules Sem Validação 2FA**
   - Erro: Função `has2FAAccess()` não existe ou não está aplicada em todas as coleções
   - Tratamento: Reportar coleções sem proteção no relatório
   - Ação: Atualizar firestore.rules para incluir validação

3. **Frontend Usando Validação Local**
   - Erro: Código frontend não usa `callVerify2FACodeSecure`
   - Tratamento: Reportar como "implementação insegura"
   - Ação: Refatorar frontend para usar Cloud Function

4. **Bypass Bem-Sucedido**
   - Erro: Teste de bypass via console permite acesso sem 2FA
   - Tratamento: Reportar como "vulnerabilidade ativa"
   - Ação: Revisar e corrigir Firestore Rules

5. **Claim Não Persiste**
   - Erro: Custom Claim é perdido após reload
   - Tratamento: Reportar como "problema de implementação"
   - Ação: Verificar se token está sendo atualizado corretamente

6. **Deploy Não Realizado**
   - Erro: Código implementado mas não deployado em produção
   - Tratamento: Reportar como "pendente de deploy"
   - Ação: Executar deploy das Cloud Functions e Firestore Rules

7. **Logs Ausentes**
   - Erro: Operações 2FA não geram logs
   - Tratamento: Reportar como "falta de observabilidade"
   - Ação: Adicionar logging nas Cloud Functions

8. **Documentação Conflitante**
   - Erro: Múltiplos documentos com status diferentes
   - Tratamento: Analisar código-fonte para determinar verdade
   - Ação: Consolidar documentação baseado em evidências

### Estratégias de Recuperação

1. **Implementação Parcial**
   - Se apenas alguns componentes estão implementados, priorizar os faltantes
   - Gerar relatório detalhado do que está faltando
   - Criar tasks específicas para completar implementação

2. **Deploy Parcial**
   - Se código está implementado mas não deployado, executar deploy
   - Verificar logs após deploy para confirmar funcionamento
   - Atualizar documentação com status de deploy

3. **Testes Falhando**
   - Se testes de bypass falham (bypass é possível), investigar causa raiz
   - Verificar se Firestore Rules estão corretas
   - Verificar se Custom Claims estão sendo setados
   - Executar testes adicionais para isolar problema

## Testing Strategy

### Abordagem Dual: Verificação Estática + Testes Dinâmicos

Este spec requer uma abordagem diferente da maioria dos specs, pois estamos VERIFICANDO uma implementação existente ao invés de implementar nova funcionalidade. Portanto, a estratégia de testes combina:

1. **Verificação Estática de Código** (análise de arquivos)
2. **Testes de Integração** (execução real com Firebase)
3. **Verificação de Deploy** (inspeção do ambiente de produção)
4. **Análise de Logs** (observabilidade)

### Testes de Verificação Estática

**Objetivo:** Confirmar que o código-fonte contém a implementação esperada

**Ferramentas:**
- Leitura de arquivos (fs.readFile)
- Regex para buscar funções e padrões
- AST parsing para análise mais robusta (opcional)

**Testes:**

1. **Verificar Cloud Functions**
   ```typescript
   test('verify2FACodeSecure exists and sets claim', () => {
     const code = fs.readFileSync('functions/src/index.ts', 'utf-8');
     expect(code).toContain('export const verify2FACodeSecure');
     expect(code).toContain('setCustomUserClaims');
     expect(code).toContain('twoFactorVerified: true');
   });
   
   test('clear2FAVerifiedClaim exists and removes claim', () => {
     const code = fs.readFileSync('functions/src/index.ts', 'utf-8');
     expect(code).toContain('export const clear2FAVerifiedClaim');
     expect(code).toContain('setCustomUserClaims');
     expect(code).toContain('twoFactorVerified: false');
   });
   ```

2. **Verificar Firestore Rules**
   ```typescript
   test('has2FAAccess helper exists', () => {
     const rules = fs.readFileSync('firestore.rules', 'utf-8');
     expect(rules).toContain('function has2FAAccess()');
     expect(rules).toContain('twoFactorVerified');
   });
   
   test('all sensitive collections use has2FAAccess', () => {
     const rules = fs.readFileSync('firestore.rules', 'utf-8');
     const collections = [
       'userProfiles', 'posts', 'hrRequests', 'companyFiles',
       'companyFolders', 'privateFiles', 'announcements', 'events',
       'notifications', 'reports', 'userDevices', 'scheduledBanners',
       'appConfig', 'managerChangeLog', 'scheduledPosts'
     ];
     
     collections.forEach(collection => {
       const collectionRules = extractCollectionRules(rules, collection);
       expect(collectionRules).toContain('has2FAAccess()');
     });
   });
   ```

3. **Verificar Frontend**
   ```typescript
   test('AuthContext uses secure callables', () => {
     const code = fs.readFileSync('src/context/AuthContext.tsx', 'utf-8');
     expect(code).toContain('callVerify2FACodeSecure');
     expect(code).toContain('callClear2FAVerifiedClaim');
     expect(code).toContain('verify2FACodeSecure');
   });
   ```

### Testes de Integração

**Objetivo:** Verificar que a implementação funciona corretamente em runtime

**Ferramentas:**
- Firebase Test SDK
- Firebase Emulator Suite (para testes locais)
- Ambiente de staging (para testes em produção)

**Setup:**
```typescript
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'test-project',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf-8'),
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});
```

**Testes:**

1. **Teste de Bypass Bloqueado**
   ```typescript
   test('console access blocked without 2FA', async () => {
     // Criar usuário com 2FA habilitado
     const user = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       // twoFactorVerified não setado (undefined)
     });
     
     // Tentar acessar posts
     const posts = user.firestore().collection('posts');
     await expect(posts.get()).rejects.toThrow('Missing or insufficient permissions');
   });
   
   test('access allowed after 2FA verification', async () => {
     // Criar usuário com 2FA verificado
     const user = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       twoFactorVerified: true, // Claim setado
     });
     
     // Acessar posts deve funcionar
     const posts = user.firestore().collection('posts');
     await expect(posts.get()).resolves.toBeDefined();
   });
   ```

2. **Teste de Fluxo Completo**
   ```typescript
   test('complete 2FA flow works', async () => {
     // 1. Login (sem claim)
     const user = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
     });
     
     // 2. Acesso bloqueado
     await expect(user.firestore().collection('posts').get())
       .rejects.toThrow('Missing or insufficient permissions');
     
     // 3. Verificar 2FA (simular Cloud Function)
     // Nota: Em teste real, chamaríamos a Cloud Function
     // Aqui simulamos o resultado
     const userWithClaim = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       twoFactorVerified: true,
     });
     
     // 4. Acesso permitido
     await expect(userWithClaim.firestore().collection('posts').get())
       .resolves.toBeDefined();
   });
   ```

3. **Teste de Persistência**
   ```typescript
   test('claim persists between sessions', async () => {
     // Criar usuário com claim
     const user1 = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       twoFactorVerified: true,
     });
     
     // Acessar dados
     await expect(user1.firestore().collection('posts').get())
       .resolves.toBeDefined();
     
     // Simular reload (novo contexto com mesmo token)
     const user2 = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       twoFactorVerified: true, // Claim ainda presente
     });
     
     // Acesso ainda permitido
     await expect(user2.firestore().collection('posts').get())
       .resolves.toBeDefined();
   });
   ```

4. **Teste de Logout**
   ```typescript
   test('claim removed after logout', async () => {
     // Usuário com claim
     const userBefore = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       twoFactorVerified: true,
     });
     
     // Acesso permitido
     await expect(userBefore.firestore().collection('posts').get())
       .resolves.toBeDefined();
     
     // Simular logout (claim removido)
     const userAfter = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: true,
       // twoFactorVerified removido
     });
     
     // Acesso bloqueado
     await expect(userAfter.firestore().collection('posts').get())
       .rejects.toThrow('Missing or insufficient permissions');
   });
   ```

5. **Teste de Usuário Sem 2FA**
   ```typescript
   test('users without 2FA not blocked', async () => {
     // Usuário sem 2FA habilitado
     const user = testEnv.authenticatedContext('user1', {
       twoFactorEnabled: false,
     });
     
     // Acesso permitido sem verificação
     await expect(user.firestore().collection('posts').get())
       .resolves.toBeDefined();
   });
   ```

### Testes de Deploy

**Objetivo:** Verificar que as correções estão deployadas em produção

**Ferramentas:**
- Firebase CLI
- Firebase Admin SDK
- Scripts de verificação

**Testes:**

1. **Verificar Cloud Functions Deployadas**
   ```bash
   # Via CLI
   firebase functions:list | grep verify2FACodeSecure
   firebase functions:list | grep clear2FAVerifiedClaim
   ```
   
   ```typescript
   // Via script
   test('cloud functions deployed', async () => {
     const functions = await admin.functions().listFunctions();
     const functionNames = functions.map(f => f.name);
     
     expect(functionNames).toContain('verify2FACodeSecure');
     expect(functionNames).toContain('clear2FAVerifiedClaim');
   });
   ```

2. **Verificar Firestore Rules Deployadas**
   ```bash
   # Via CLI
   firebase firestore:rules:get > current-rules.txt
   grep "has2FAAccess" current-rules.txt
   ```
   
   ```typescript
   // Via script
   test('firestore rules deployed', async () => {
     const rules = await admin.securityRules().getFirestoreRuleset();
     expect(rules.source).toContain('has2FAAccess');
   });
   ```

3. **Verificar Frontend Deployado**
   ```typescript
   // Inspecionar bundle em produção
   test('frontend uses secure callables', async () => {
     const response = await fetch('https://your-app.com/assets/main.js');
     const code = await response.text();
     
     expect(code).toContain('verify2FACodeSecure');
     expect(code).toContain('clear2FAVerifiedClaim');
   });
   ```

### Testes de Logs

**Objetivo:** Verificar que operações 2FA são registradas corretamente

**Ferramentas:**
- Firebase CLI (firebase functions:log)
- Cloud Logging API
- Scripts de análise

**Testes:**

1. **Verificar Logs de Verificação 2FA**
   ```bash
   # Via CLI
   firebase functions:log --only verify2FACodeSecure --limit 10
   ```
   
   ```typescript
   // Via script
   test('2FA verification logged', async () => {
     const logs = await fetchCloudFunctionLogs('verify2FACodeSecure', 24); // últimas 24h
     
     expect(logs.length).toBeGreaterThan(0);
     expect(logs[0]).toHaveProperty('timestamp');
     expect(logs[0]).toHaveProperty('userId');
     expect(logs[0].message).toContain('2FA verificado');
   });
   ```

2. **Verificar Logs de Bloqueios**
   ```typescript
   test('access blocks logged', async () => {
     const logs = await fetchFirestoreLogs(24); // últimas 24h
     const blocks = logs.filter(log => 
       log.message.includes('permission-denied') &&
       log.message.includes('twoFactorVerified')
     );
     
     expect(blocks.length).toBeGreaterThan(0);
   });
   ```

### Configuração de Testes

**Mínimo de Iterações:** N/A (não são property-based tests)

**Ambiente de Teste:**
- Firebase Emulator Suite para testes locais
- Projeto Firebase de staging para testes de integração
- Projeto Firebase de produção para verificação de deploy (read-only)

**Pré-requisitos:**
```bash
# Instalar Firebase Emulator
npm install -g firebase-tools
firebase init emulators

# Instalar dependências de teste
npm install --save-dev @firebase/rules-unit-testing jest
```

**Executar Testes:**
```bash
# Testes de verificação estática
npm run test:verification

# Testes de integração (com emulator)
firebase emulators:exec "npm run test:integration"

# Testes de deploy (staging)
npm run test:deploy:staging

# Testes de logs (produção - read-only)
npm run test:logs:production
```

### Relatórios de Teste

Cada execução de testes deve gerar um relatório consolidado:

```typescript
interface TestReport {
  timestamp: Date;
  environment: 'local' | 'staging' | 'production';
  verification: {
    cloudFunctions: 'pass' | 'fail';
    firestoreRules: 'pass' | 'fail';
    frontend: 'pass' | 'fail';
  };
  integration: {
    bypassBlocked: 'pass' | 'fail';
    flowWorks: 'pass' | 'fail';
    persistenceWorks: 'pass' | 'fail';
    logoutWorks: 'pass' | 'fail';
  };
  deployment: {
    cloudFunctionsDeployed: 'pass' | 'fail';
    firestoreRulesDeployed: 'pass' | 'fail';
    frontendDeployed: 'pass' | 'fail';
  };
  logs: {
    verificationsLogged: 'pass' | 'fail';
    blocksLogged: 'pass' | 'fail';
  };
  overallStatus: 'pass' | 'fail';
  failedTests: string[];
  recommendations: string[];
}
```

### Testes Manuais

Alguns testes requerem verificação manual:

1. **Teste de Bypass via Console do Navegador**
   - Fazer login com usuário que tem 2FA habilitado
   - Não verificar código 2FA
   - Abrir console do navegador
   - Tentar: `firebase.firestore().collection('posts').get()`
   - Resultado esperado: Erro "Missing or insufficient permissions"

2. **Teste de Fluxo Completo**
   - Fazer login
   - Verificar código 2FA
   - Navegar pelo sistema
   - Verificar que todas as funcionalidades funcionam
   - Fazer logout
   - Fazer login novamente
   - Verificar que 2FA é requerido novamente

3. **Verificação de Deploy no Firebase Console**
   - Acessar Firebase Console
   - Verificar Functions > verify2FACodeSecure e clear2FAVerifiedClaim
   - Verificar Firestore > Rules > has2FAAccess()
   - Verificar Logs > Cloud Functions > chamadas recentes

### Documentação de Testes

Todos os testes devem ser documentados com:
- Objetivo do teste
- Pré-condições
- Passos de execução
- Resultado esperado
- Resultado obtido
- Status (pass/fail)
- Screenshots (quando aplicável)
- Logs relevantes

Esta documentação será incluída no documento consolidado final.
