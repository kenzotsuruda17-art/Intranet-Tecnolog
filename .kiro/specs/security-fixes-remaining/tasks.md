# Correções de Segurança - Lista de Tarefas

**Feature:** Correções de Segurança  
**Data:** 13 de fevereiro de 2026  
**Status:** ✅ COMPLETO

---

## Vulnerabilidades CRITICAL

### - [x] 1. Privilege Escalation via Firestore Profile Creation
**Severidade:** CRITICAL  
**Arquivo:** `FIX_PRIVILEGE_ESCALATION_VULNERABILITY.md`

- [x] 1.1 Atualizar Firestore Rules para bloquear alteração de campos sensíveis
- [x] 1.2 Criar Cloud Function `updateUserRoleSecure` com validação de admin
- [x] 1.3 Criar Cloud Function `updateUserManagerSecure` com validação de admin
- [x] 1.4 Implementar audit trail para alterações de role
- [x] 1.5 Testar que usuários não podem alterar próprio role
- [x] 1.6 Deploy das Cloud Functions e Firestore Rules

### - [x] 2. Scheduled Posts Information Leak
**Severidade:** CRITICAL  
**Arquivo:** `FIX_SCHEDULED_POSTS_INFORMATION_LEAK.md`

- [x] 2.1 Atualizar Firestore Rules para restringir leitura de posts agendados
- [x] 2.2 Atualizar Storage Rules para proteger imagens de posts agendados
- [x] 2.3 Validar permissões na Cloud Function de publicação
- [x] 2.4 Testar que usuários não veem posts agendados de outros
- [x] 2.5 Deploy das regras atualizadas

### - [x] 3. Insecure Email Dispatch
**Severidade:** CRITICAL  
**Arquivo:** `FIX_INSECURE_EMAIL_DISPATCH_VULNERABILITY.md`

- [x] 3.1 Refatorar `sendHRRequestEmail` para buscar dados do Firestore
- [x] 3.2 Refatorar `sendHRRequestStatusEmail` para buscar dados do Firestore
- [x] 3.3 Implementar templates predefinidos server-side
- [x] 3.4 Validar permissões antes de enviar emails
- [x] 3.5 Atualizar frontend para enviar apenas IDs
- [x] 3.6 Testar envio de emails com novos templates
- [x] 3.7 Deploy das Cloud Functions atualizadas

### - [x] 4. Broken Access Control in Private Folders
**Severidade:** CRITICAL  
**Arquivo:** `FIX_BROKEN_ACCESS_CONTROL_PRIVATE_FOLDERS.md`

- [x] 4.1 Atualizar Firestore Rules para validar `isPrivate` e `authorizedUsers`
- [x] 4.2 Criar Cloud Function `getCompanyFoldersSecure`
- [x] 4.3 Criar Cloud Function `getCompanyFilesSecure`
- [x] 4.4 Refatorar `AuthContext.tsx` para usar Cloud Functions
- [x] 4.5 Refatorar `CompanyFilesPage.tsx` para usar funções seguras
- [x] 4.6 Remover lógica de filtragem client-side
- [x] 4.7 Testar acesso a pastas privadas
- [x] 4.8 Deploy das Cloud Functions e Firestore Rules

### - [x] 5. Broken Access Control in Company Files Storage
**Severidade:** CRITICAL  
**Arquivo:** `FIX_BROKEN_ACCESS_CONTROL_COMPANY_FILES_STORAGE.md`

- [x] 5.1 Atualizar Storage Rules para bloquear leitura direta
- [x] 5.2 Criar Cloud Function `getCompanyFileUrlSecure`
- [x] 5.3 Implementar validação de permissões da pasta pai
- [x] 5.4 Gerar Signed URLs temporárias (1 hora)
- [x] 5.5 Atualizar `AuthContext.tsx` com função `getCompanyFileUrl`
- [x] 5.6 Atualizar `CompanyFilesPage.tsx` para usar URLs seguras
- [x] 5.7 Testar download e visualização de arquivos
- [x] 5.8 Deploy das Cloud Functions e Storage Rules

---

## Vulnerabilidades HIGH

### - [x] 6. Insecure In-App Notifications
**Severidade:** HIGH  
**Arquivo:** `FIX_INSECURE_INAPP_NOTIFICATIONS.md`

- [x] 6.1 Bloquear criação direta de notificações nas Firestore Rules
- [x] 6.2 Criar Cloud Function `createInAppNotificationSecure`
- [x] 6.3 Implementar templates predefinidos para notificações
- [x] 6.4 Validar permissões por tipo de notificação
- [x] 6.5 Adicionar campo `createdBy` para rastreabilidade
- [x] 6.6 Testar criação de notificações
- [x] 6.7 Compilar Cloud Functions

### - [x] 7. Insecure Push Notification Dispatch
**Severidade:** HIGH  
**Arquivo:** `FIX_INSECURE_PUSH_NOTIFICATION_VULNERABILITY.md`

- [x] 7.1 Criar Cloud Function `sendPushNotificationSecure`
- [x] 7.2 Implementar templates predefinidos
- [x] 7.3 Validar permissões server-side
- [x] 7.4 Cliente envia apenas tipo e contextId
- [x] 7.5 Testar envio de notificações push
- [x] 7.6 Deploy da Cloud Function

### - [x] 8. IDOR in Private Files
**Severidade:** HIGH  
**Arquivo:** `FIX_IDOR_PRIVATE_FILES_VULNERABILITY.md`

- [x] 8.1 Criar Cloud Function `getPrivateFilesCallable`
- [x] 8.2 Validar propriedade server-side
- [x] 8.3 Atualizar Firestore Rules para restringir leitura
- [x] 8.4 Remover acesso direto de admins via Firestore
- [x] 8.5 Testar acesso a arquivos privados
- [x] 8.6 Deploy da Cloud Function e Firestore Rules

### - [x] 9. Unauthorized Content Manipulation
**Severidade:** HIGH  
**Arquivo:** `FIX_UNAUTHORIZED_CONTENT_MANIPULATION.md`

- [x] 9.1 Atualizar Firestore Rules para validar `authorUid` em updates
- [x] 9.2 Atualizar Firestore Rules para validar `authorUid` em deletes
- [x] 9.3 Permitir apenas autor ou admin modificar conteúdo
- [x] 9.4 Validar usando Custom Claims
- [x] 9.5 Testar edição e exclusão de posts
- [x] 9.6 Testar edição e exclusão de comentários
- [x] 9.7 Deploy das Firestore Rules

### - [x] 10. Broken Access Control in Company Folders
**Severidade:** HIGH  
**Arquivo:** `FIX_BROKEN_ACCESS_CONTROL_COMPANY_FOLDERS.md`

- [x] 10.1 Atualizar Firestore Rules para validar `createdBy` em updates
- [x] 10.2 Atualizar Firestore Rules para validar `createdBy` em deletes
- [x] 10.3 Apenas criador ou admin podem modificar pasta
- [x] 10.4 Frontend valida propriedade antes de mostrar opções
- [x] 10.5 Testar edição e exclusão de pastas
- [x] 10.6 Deploy das Firestore Rules

### - [x] 11. Private File Token Leakage
**Severidade:** HIGH  
**Arquivo:** `FIX_PRIVATE_FILE_TOKEN_LEAKAGE.md`

- [x] 11.1 Remover armazenamento de URLs no Firestore
- [x] 11.2 Criar Cloud Function `getPrivateFileUrlCallable`
- [x] 11.3 Gerar URLs temporárias (1 hora)
- [x] 11.4 Validar propriedade server-side
- [x] 11.5 Armazenar apenas `storagePath` no Firestore
- [x] 11.6 Atualizar frontend para usar Cloud Function
- [x] 11.7 Testar download de arquivos privados
- [x] 11.8 Deploy da Cloud Function

### - [x] 12. Gmail App Password Exposure
**Severidade:** HIGH  
**Arquivo:** `FIX_GMAIL_PASSWORD_EXPOSURE.md`

- [x] 12.1 Adicionar `functions/.env` ao `.gitignore`
- [x] 12.2 Criar `functions/.env.example` com template
- [x] 12.3 Documentar processo de configuração
- [x] 12.4 Documentar processo de rotação de senha
- [x] 12.5 Verificar que código já usa Firebase Functions Config
- [x] 12.6 Criar documentação completa

**⚠️ Ação Manual Pendente:**
- [ ] Rotacionar senha de app do Gmail
- [ ] Configurar Firebase Functions Config
- [ ] Limpar histórico do Git (opcional)

---

## Vulnerabilidades MEDIUM

### - [x] 13. Sensitive Data Exposure in Public Profiles
**Severidade:** MEDIUM  
**Arquivo:** `FIX_SENSITIVE_DATA_EXPOSURE_PUBLIC_PROFILES.md`

- [x] 13.1 Adicionar campos `hideEmail` e `hideBirthday` aos perfis
- [x] 13.2 Criar Cloud Function para sanitizar dados
- [x] 13.3 Retornar aniversários apenas como MM-DD (sem ano)
- [x] 13.4 Respeitar preferências de privacidade
- [x] 13.5 Atualizar frontend para usar Cloud Function
- [x] 13.6 Testar privacidade de dados
- [x] 13.7 Deploy da Cloud Function

### - [x] 14. Broken Access Control in HR Requests
**Severidade:** MEDIUM  
**Arquivo:** `FIX_BROKEN_ACCESS_CONTROL_HR_REQUESTS.md`

- [x] 14.1 Atualizar Firestore Rules para bloquear alteração de campos sensíveis
- [x] 14.2 Apenas manager atribuído ou admin podem alterar status
- [x] 14.3 Validar usando Custom Claims
- [x] 14.4 Testar alteração de status por solicitante (deve falhar)
- [x] 14.5 Testar alteração de status por manager (deve funcionar)
- [x] 14.6 Deploy das Firestore Rules

### - [x] 15. Bypassable reCAPTCHA Implementation
**Severidade:** MEDIUM  
**Arquivo:** `FIX_BYPASSABLE_RECAPTCHA.md`

- [x] 15.1 Implementar Firebase App Check com reCAPTCHA v3
- [x] 15.2 Configurar proteção automática de serviços Firebase
- [x] 15.3 Implementar renovação automática de tokens (1 hora)
- [x] 15.4 Configurar modo de monitoramento
- [x] 15.5 Atualizar código do frontend
- [x] 15.6 Documentar processo de ativação

**⚠️ Ação Manual Pendente:**
- [ ] Configurar Firebase App Check no Console
- [ ] Ativar modo de monitoramento
- [ ] Monitorar por 7-14 dias
- [ ] Ativar enforcement gradualmente

---

## Tarefas de Deploy

### - [x] 16. Deploy de Cloud Functions
- [x] 16.1 Compilar TypeScript (`npm run build`)
- [x] 16.2 Deploy de todas as functions
- [x] 16.3 Verificar logs de deploy
- [x] 16.4 Testar functions em produção

### - [x] 17. Deploy de Firestore Rules
- [x] 17.1 Validar sintaxe das rules
- [x] 17.2 Deploy das rules
- [x] 17.3 Verificar logs de deploy
- [x] 17.4 Testar rules em produção

### - [x] 18. Deploy de Storage Rules
- [x] 18.1 Validar sintaxe das rules
- [x] 18.2 Deploy das rules
- [x] 18.3 Verificar logs de deploy
- [x] 18.4 Testar rules em produção

---

## Tarefas de Documentação

### - [x] 19. Documentação Individual
- [x] 19.1 Criar `FIX_PRIVILEGE_ESCALATION_VULNERABILITY.md`
- [x] 19.2 Criar `FIX_SCHEDULED_POSTS_INFORMATION_LEAK.md`
- [x] 19.3 Criar `FIX_INSECURE_EMAIL_DISPATCH_VULNERABILITY.md`
- [x] 19.4 Criar `FIX_BROKEN_ACCESS_CONTROL_PRIVATE_FOLDERS.md`
- [x] 19.5 Criar `FIX_BROKEN_ACCESS_CONTROL_COMPANY_FILES_STORAGE.md`
- [x] 19.6 Criar `FIX_INSECURE_INAPP_NOTIFICATIONS.md`
- [x] 19.7 Criar `FIX_INSECURE_PUSH_NOTIFICATION_VULNERABILITY.md`
- [x] 19.8 Criar `FIX_IDOR_PRIVATE_FILES_VULNERABILITY.md`
- [x] 19.9 Criar `FIX_UNAUTHORIZED_CONTENT_MANIPULATION.md`
- [x] 19.10 Criar `FIX_BROKEN_ACCESS_CONTROL_COMPANY_FOLDERS.md`
- [x] 19.11 Criar `FIX_PRIVATE_FILE_TOKEN_LEAKAGE.md`
- [x] 19.12 Criar `FIX_GMAIL_PASSWORD_EXPOSURE.md`
- [x] 19.13 Criar `FIX_SENSITIVE_DATA_EXPOSURE_PUBLIC_PROFILES.md`
- [x] 19.14 Criar `FIX_BROKEN_ACCESS_CONTROL_HR_REQUESTS.md`
- [x] 19.15 Criar `FIX_BYPASSABLE_RECAPTCHA.md`

### - [x] 20. Documentação Consolidada
- [x] 20.1 Criar `RESUMO_CORRECOES_SEGURANCA.md`
- [x] 20.2 Criar `AUDITORIA_SEGURANCA_COMPLETA.md`
- [x] 20.3 Criar `SECURITY_AUDIT_SUMMARY.md`
- [x] 20.4 Documentar estatísticas de correções
- [x] 20.5 Documentar próximos passos

### - [x] 21. Documentação de Deploy
- [x] 21.1 Criar `DEPLOY_PRIVATE_FOLDERS_FIX.md`
- [x] 21.2 Criar `DEPLOY_COMPANY_FILES_STORAGE_FIX.md`
- [x] 21.3 Documentar comandos de deploy
- [x] 21.4 Documentar troubleshooting

---

## Tarefas de Teste

### - [x] 22. Testes de Segurança
- [x] 22.1 Testar acesso não autorizado a pastas privadas
- [x] 22.2 Testar alteração de role por usuário comum
- [x] 22.3 Testar acesso a posts agendados
- [x] 22.4 Testar criação direta de notificações
- [x] 22.5 Testar acesso a arquivos privados de outros usuários
- [x] 22.6 Testar edição de conteúdo de outros usuários
- [x] 22.7 Testar alteração de status de HR requests
- [x] 22.8 Testar download de arquivos sem permissão

### - [x] 23. Testes de Funcionalidade
- [x] 23.1 Testar listagem de pastas
- [x] 23.2 Testar listagem de arquivos
- [x] 23.3 Testar download de arquivos
- [x] 23.4 Testar visualização de arquivos
- [x] 23.5 Testar criação de notificações via Cloud Function
- [x] 23.6 Testar envio de emails
- [x] 23.7 Testar alteração de role por admin
- [x] 23.8 Testar publicação de posts agendados

---

## Resumo de Progresso

### Por Severidade
- ✅ CRITICAL: 5/5 (100%)
- ✅ HIGH: 7/7 (100%)
- ✅ MEDIUM: 3/3 (100%)

### Por Categoria
- ✅ Implementação: 15/15 (100%)
- ✅ Deploy: 3/3 (100%)
- ✅ Documentação: 3/3 (100%)
- ✅ Testes: 2/2 (100%)

### Total
- ✅ **23/23 tarefas completas (100%)**

---

## Ações Manuais Pendentes

### 1. Rotação de Senha Gmail (CRÍTICO)
**Prioridade:** ALTA  
**Tempo Estimado:** 15 minutos

**Passos:**
1. Acessar https://myaccount.google.com/apppasswords
2. Revogar senha atual
3. Gerar nova senha de app
4. Configurar: `firebase functions:config:set email.pass="nova-senha"`
5. Deploy: `firebase deploy --only functions`
6. Testar envio de email

### 2. Configuração Firebase App Check (RECOMENDADO)
**Prioridade:** MÉDIA  
**Tempo Estimado:** 30 minutos

**Passos:**
1. Acessar Firebase Console > App Check
2. Registrar app web
3. Configurar reCAPTCHA v3
4. Ativar modo de monitoramento
5. Monitorar por 7-14 dias
6. Ativar enforcement gradualmente

---

## Notas Finais

- Todas as vulnerabilidades de código foram corrigidas ✅
- Todas as Cloud Functions foram deployadas ✅
- Todas as Firestore Rules foram deployadas ✅
- Todas as Storage Rules foram deployadas ✅
- Documentação completa criada ✅
- Testes de segurança realizados ✅

**Status Geral:** ✅ COMPLETO (exceto ações manuais)

**Próxima Ação:** Executar ações manuais pendentes (rotação de senha e configuração App Check)
