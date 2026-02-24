# Documento de Requisitos

## Introdução

Este documento especifica os requisitos para verificar e documentar o estado atual da correção da vulnerabilidade "Bypassable Two-Factor Authentication (2FA)". A análise do código mostra que a implementação está completa, mas a documentação apresenta conflitos. Este spec foca em TESTAR e VALIDAR a implementação existente, não em re-implementar.

## Glossário

- **Sistema**: Sistema de autenticação 2FA da intranet
- **Custom Claim**: Atributo personalizado no token JWT do Firebase Auth
- **Cloud Function**: Função serverless executada no Firebase Functions
- **Firestore Rules**: Regras de segurança do banco de dados Firestore
- **2FA**: Two-Factor Authentication (Autenticação de Dois Fatores)
- **Bypass**: Contornar ou ignorar um mecanismo de segurança
- **Token JWT**: JSON Web Token usado para autenticação
- **Signed URL**: URL temporária com assinatura criptográfica

## Requisitos

### Requisito 1: Verificação da Implementação Server-Side

**User Story:** Como auditor de segurança, quero verificar que a validação 2FA está implementada server-side, para que não possa ser bypassada via console do navegador.

#### Acceptance Criteria

1. WHEN o código das Cloud Functions é analisado, THE Sistema SHALL ter a função `verify2FACodeSecure` que seta o Custom Claim `twoFactorVerified: true`
2. WHEN o código das Cloud Functions é analisado, THE Sistema SHALL ter a função `clear2FAVerifiedClaim` que remove o Custom Claim no logout
3. WHEN as Firestore Rules são analisadas, THE Sistema SHALL ter a função helper `has2FAAccess()` que valida o Custom Claim
4. WHEN as Firestore Rules são analisadas, THE Sistema SHALL aplicar validação 2FA em TODAS as coleções sensíveis (userProfiles, posts, hrRequests, companyFiles, companyFolders, privateFiles, announcements, events, notifications, reports, userDevices, scheduledBanners, appConfig, managerChangeLog, scheduledPosts)
5. WHEN o código do AuthContext é analisado, THE Sistema SHALL usar `callVerify2FACodeSecure` ao invés de validação client-side

### Requisito 2: Teste de Bypass via Console

**User Story:** Como auditor de segurança, quero testar se é possível bypassar o 2FA via console do navegador, para que possa confirmar que a vulnerabilidade foi corrigida.

#### Acceptance Criteria

1. WHEN um usuário com 2FA habilitado faz login mas não verifica o código 2FA, THEN THE Sistema SHALL bloquear acesso ao Firestore via console
2. WHEN um usuário tenta acessar `db.collection('posts').get()` sem verificar 2FA, THEN THE Sistema SHALL retornar erro "Missing or insufficient permissions"
3. WHEN um usuário tenta acessar `db.collection('hrRequests').get()` sem verificar 2FA, THEN THE Sistema SHALL retornar erro "Missing or insufficient permissions"
4. WHEN um usuário tenta acessar `db.collection('companyFiles').get()` sem verificar 2FA, THEN THE Sistema SHALL retornar erro "Missing or insufficient permissions"
5. WHEN um usuário verifica o código 2FA corretamente, THEN THE Sistema SHALL permitir acesso ao Firestore

### Requisito 3: Teste de Fluxo Normal

**User Story:** Como usuário com 2FA habilitado, quero que o fluxo de login funcione corretamente, para que eu possa acessar o sistema após verificar meu código 2FA.

#### Acceptance Criteria

1. WHEN um usuário faz login com email e senha, THEN THE Sistema SHALL autenticar no Firebase Auth mas não setar o Custom Claim `twoFactorVerified`
2. WHEN um usuário verifica o código 2FA correto, THEN THE Sistema SHALL setar o Custom Claim `twoFactorVerified: true` via Cloud Function
3. WHEN o Custom Claim é setado, THEN THE Sistema SHALL forçar atualização do token JWT no frontend
4. WHEN o token é atualizado, THEN THE Sistema SHALL permitir acesso às coleções do Firestore
5. WHEN um usuário faz logout, THEN THE Sistema SHALL remover o Custom Claim `twoFactorVerified` via Cloud Function

### Requisito 4: Teste de Persistência do Claim

**User Story:** Como auditor de segurança, quero verificar que o Custom Claim persiste entre reloads mas é removido no logout, para que a segurança seja mantida em diferentes sessões.

#### Acceptance Criteria

1. WHEN um usuário verifica 2FA e recarrega a página, THEN THE Sistema SHALL manter o Custom Claim `twoFactorVerified: true`
2. WHEN um usuário verifica 2FA e fecha/reabre o navegador, THEN THE Sistema SHALL manter o Custom Claim `twoFactorVerified: true`
3. WHEN um usuário faz logout, THEN THE Sistema SHALL remover o Custom Claim `twoFactorVerified`
4. WHEN um usuário faz logout e faz login novamente, THEN THE Sistema SHALL requerer nova verificação 2FA
5. WHEN um usuário sem 2FA habilitado faz login, THEN THE Sistema SHALL permitir acesso sem verificação 2FA

### Requisito 5: Verificação de Deploy

**User Story:** Como administrador do sistema, quero verificar se as correções estão deployadas em produção, para que possa confirmar que o ambiente está protegido.

#### Acceptance Criteria

1. WHEN as Cloud Functions são listadas no Firebase Console, THEN THE Sistema SHALL mostrar `verify2FACodeSecure` e `clear2FAVerifiedClaim` deployadas
2. WHEN as Firestore Rules são visualizadas no Firebase Console, THEN THE Sistema SHALL mostrar a função `has2FAAccess()` implementada
3. WHEN o código frontend em produção é inspecionado, THEN THE Sistema SHALL usar `callVerify2FACodeSecure` ao invés de validação local
4. WHEN os logs das Cloud Functions são verificados, THEN THE Sistema SHALL mostrar chamadas bem-sucedidas para `verify2FACodeSecure`
5. WHEN os logs do Firestore são verificados, THEN THE Sistema SHALL mostrar bloqueios de acesso para usuários sem Custom Claim 2FA

### Requisito 6: Atualização da Documentação

**User Story:** Como desenvolvedor, quero que a documentação reflita o estado real da implementação, para que não haja confusão sobre o status da correção.

#### Acceptance Criteria

1. WHEN a documentação é revisada, THEN THE Sistema SHALL ter um único documento de status consolidado
2. WHEN o documento de status é lido, THEN THE Sistema SHALL indicar claramente se a correção está implementada e deployada
3. WHEN conflitos são encontrados entre documentos, THEN THE Sistema SHALL resolver os conflitos baseado na verificação do código
4. WHEN a documentação é atualizada, THEN THE Sistema SHALL incluir evidências da implementação (trechos de código, screenshots de deploy)
5. WHEN a documentação é atualizada, THEN THE Sistema SHALL incluir instruções de teste para validação futura

### Requisito 7: Teste de Cobertura de Coleções

**User Story:** Como auditor de segurança, quero verificar que TODAS as coleções sensíveis estão protegidas por validação 2FA, para que não haja pontos cegos na segurança.

#### Acceptance Criteria

1. WHEN as Firestore Rules são analisadas, THEN THE Sistema SHALL aplicar `has2FAAccess()` na coleção `userProfiles`
2. WHEN as Firestore Rules são analisadas, THEN THE Sistema SHALL aplicar `has2FAAccess()` na coleção `posts` e suas subcoleções
3. WHEN as Firestore Rules são analisadas, THEN THE Sistema SHALL aplicar `has2FAAccess()` na coleção `hrRequests`
4. WHEN as Firestore Rules são analisadas, THEN THE Sistema SHALL aplicar `has2FAAccess()` nas coleções `companyFiles` e `companyFolders`
5. WHEN as Firestore Rules são analisadas, THEN THE Sistema SHALL aplicar `has2FAAccess()` nas coleções `privateFiles`, `announcements`, `events`, `notifications`, `reports`, `userDevices`, `scheduledBanners`, `appConfig`, `managerChangeLog`, `scheduledPosts`

### Requisito 8: Monitoramento e Logging

**User Story:** Como administrador do sistema, quero ter logs e métricas sobre o uso do 2FA, para que possa monitorar tentativas de bypass e problemas de autenticação.

#### Acceptance Criteria

1. WHEN a Cloud Function `verify2FACodeSecure` é executada, THEN THE Sistema SHALL registrar logs com timestamp, userId e resultado da verificação
2. WHEN a Cloud Function `clear2FAVerifiedClaim` é executada, THEN THE Sistema SHALL registrar logs com timestamp e userId
3. WHEN um acesso é bloqueado por falta de Custom Claim 2FA, THEN THE Sistema SHALL registrar o evento nos logs do Firestore
4. WHEN logs são consultados, THEN THE Sistema SHALL permitir filtrar por userId, tipo de operação e resultado
5. WHEN métricas são consultadas, THEN THE Sistema SHALL mostrar taxa de sucesso/falha de verificações 2FA
