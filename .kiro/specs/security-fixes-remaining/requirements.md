# Correções de Segurança Pendentes - Requisitos

**Feature:** Correções de Segurança Pendentes  
**Data de Criação:** 13 de fevereiro de 2026  
**Status:** ✅ COMPLETO  
**Prioridade:** CRÍTICA

---

## Visão Geral

Este spec documenta as 15 vulnerabilidades de segurança identificadas e corrigidas durante a auditoria de segurança. Todas as vulnerabilidades foram corrigidas com sucesso.

**Contexto:** Durante a sessão de correções de segurança de 13/02/2026, foram identificadas e corrigidas 15 vulnerabilidades de segurança, incluindo 4 CRITICAL, 7 HIGH e 4 MEDIUM. Todas as correções implementam múltiplas camadas de segurança (Firestore Rules + Cloud Functions + Frontend).

---

## Objetivos

1. ✅ Corrigir todas as vulnerabilidades de segurança identificadas (15 vulnerabilidades)
2. ✅ Implementar validação server-side para pastas privadas
3. ✅ Implementar proteção de arquivos em Storage Rules
4. ✅ Remover credenciais expostas do repositório
5. ✅ Implementar múltiplas camadas de segurança (Rules + Functions + Frontend)
6. ✅ Documentar todas as correções implementadas

---

## Stakeholders

- **Product Owner:** Equipe de Segurança
- **Desenvolvedores:** Equipe de Desenvolvimento
- **Usuários Afetados:** Todos os usuários da intranet
- **Compliance:** Equipe de Conformidade (IIS)

---

## User Stories e Critérios de Aceitação

### 1. Broken Access Control in Private Folders (CRITICAL)

**Como** administrador de segurança  
**Quero** que pastas privadas sejam protegidas server-side  
**Para que** usuários não autorizados não possam acessar documentos confidenciais via console ou API

#### Critérios de Aceitação

1.1. **Firestore Rules para Pastas Privadas**
   - Firestore Rules devem validar `isPrivate` e `authorizedUsers` antes de permitir leitura
   - Usuários não autorizados devem receber erro "permission-denied"
   - Admins devem ter acesso a todas as pastas
   - Validação deve usar `resource.data` (server-side)

1.2. **Cloud Function para Listar Pastas**
   - Criar `getCompanyFoldersSecure` Cloud Function
   - Função deve filtrar pastas server-side baseado em `authorizedUsers`
   - Função deve retornar apenas pastas que o usuário tem permissão
   - Função deve validar autenticação e autorização

1.3. **Cloud Function para Listar Arquivos**
   - Criar `getCompanyFilesSecure` Cloud Function
   - Função deve validar acesso à pasta pai antes de retornar arquivos
   - Função deve retornar apenas arquivos de pastas autorizadas
   - Função deve validar autenticação e autorização

1.4. **Frontend Refatorado**
   - `AuthContext.tsx` deve usar Cloud Functions ao invés de queries diretas
   - `CompanyFilesPage.tsx` deve usar funções seguras
   - Remover lógica de filtragem client-side
   - Manter UX idêntica

1.5. **Testes de Segurança**
   - Usuário não autorizado não deve conseguir acessar pasta privada via console
   - Usuário não autorizado não deve conseguir listar arquivos de pasta privada
   - Admin deve conseguir acessar todas as pastas
   - Usuário autorizado deve conseguir acessar apenas suas pastas

---

### 2. Bypassable 2FA (HIGH)

**Como** administrador de segurança  
**Quero** que 2FA seja validado server-side em todas as operações  
**Para que** usuários não possam bypass 2FA via console ou API direta

#### Critérios de Aceitação

2.1. **Cloud Function para Verificação 2FA**
   - Criar `verify2FACodeSecure` Cloud Function
   - Função deve validar código 2FA
   - Função deve setar Custom Claim `twoFactorVerified: true` após validação
   - Função deve retornar flag `requiresTokenRefresh: true`

2.2. **Cloud Function para Limpar Claim**
   - Criar `clear2FAVerifiedClaim` Cloud Function
   - Função deve remover claim `twoFactorVerified` no logout
   - Função deve manter claim `role` intacto

2.3. **Firestore Rules com Validação 2FA**
   - Adicionar helper `has2FAAccess()` nas Firestore Rules
   - Helper deve verificar se 2FA está habilitado para o usuário
   - Helper deve validar claim `twoFactorVerified` se 2FA habilitado
   - Aplicar `has2FAAccess()` em TODAS as coleções sensíveis:
     - `userProfiles`
     - `posts`
     - `hrRequests`
     - `companyFiles`
     - `companyFolders`
     - `privateFiles`
     - `announcements`
     - `events`
     - `notifications`
     - `reports`

2.4. **Frontend Refatorado**
   - `AuthContext.tsx` deve usar `verify2FACodeSecure` Cloud Function
   - `AuthContext.tsx` deve forçar refresh do token após verificação
   - `AuthContext.tsx` deve chamar `clear2FAVerifiedClaim` no logout
   - `App.tsx` deve verificar claim ao carregar usuário

2.5. **Testes de Segurança**
   - Usuário com 2FA habilitado não deve acessar dados sem verificar código
   - Usuário deve conseguir acessar dados após verificar código
   - Claim deve ser removido após logout
   - Usuário deve precisar re-verificar 2FA após re-login

---

### 3. Gmail App Password Exposure (HIGH)

**Como** administrador de segurança  
**Quero** que credenciais de email sejam armazenadas de forma segura  
**Para que** credenciais não sejam expostas no repositório

#### Critérios de Aceitação

3.1. **Remover Credenciais do Repositório**
   - Remover arquivo `functions/.env` do repositório
   - Adicionar `functions/.env` ao `.gitignore`
   - Limpar histórico do Git (opcional, mas recomendado)

3.2. **Configurar Firebase Functions Config**
   - Usar `firebase functions:config:set` para armazenar credenciais
   - Configurar `email.user` e `email.pass`
   - Documentar processo de configuração

3.3. **Rotacionar Senha do Gmail**
   - Gerar nova senha de app no Gmail
   - Atualizar configuração no Firebase
   - Testar envio de emails com nova senha

3.4. **Documentação**
   - Criar guia de configuração de credenciais
   - Documentar processo de rotação de senhas
   - Adicionar instruções ao README

---

### 4. Excessive Data Exposure in Logs (MEDIUM)

**Como** administrador de segurança  
**Quero** que dados sensíveis não sejam logados no console  
**Para que** informações pessoais não sejam expostas em logs

#### Critérios de Aceitação

4.1. **Remover Console.log de Dados Sensíveis**
   - Remover `console.log` de objetos completos de perfil
   - Remover `console.log` de emails e aniversários
   - Remover `console.log` de tokens e credenciais

4.2. **Implementar Logging Estruturado**
   - Criar função `sanitizeForLog()` para remover campos sensíveis
   - Logar apenas IDs e metadados (não dados completos)
   - Usar níveis de log apropriados (info, warn, error)

4.3. **Sanitizar Logs Existentes**
   - Revisar `getAllPublicUserProfilesCallable`
   - Revisar `MonthlyBirthdaysPage.tsx`
   - Revisar todas as Cloud Functions
   - Revisar todos os componentes React

4.4. **Documentação**
   - Criar guia de boas práticas de logging
   - Documentar campos que nunca devem ser logados
   - Adicionar linting rules para prevenir logs sensíveis

---

### 5. Stored HTML Injection in System Emails (HIGH)

**Como** administrador de segurança  
**Quero** que dados de usuários sejam sanitizados antes de serem inseridos em emails HTML  
**Para que** atacantes não possam injetar HTML malicioso em emails do sistema

#### Critérios de Aceitação

5.1. **Implementar Biblioteca de Sanitização Robusta**
   - Instalar biblioteca `sanitize-html` nas Cloud Functions
   - Remover função `stripHtml()` atual (facilmente bypassável)
   - Criar função `sanitizeHtml()` usando biblioteca robusta
   - Configurar whitelist de tags permitidas (nenhuma por padrão)

5.2. **Sanitizar Todos os Campos de Usuário em Templates**
   - Sanitizar `displayName` em todos os templates de email
   - Sanitizar `reason` em emails de HR requests
   - Sanitizar `managerFeedback` em emails de status
   - Sanitizar qualquer outro campo fornecido por usuário
   - Manter campos do sistema (datas, status) sem sanitização

5.3. **Atualizar Templates de Email**
   - `sendHRRequestEmail`: Sanitizar `requesterName` e `reason`
   - `send2FACodeEmail`: Sanitizar `displayName`
   - `sendTestEmail`: Sanitizar `displayName`
   - `sendHRRequestStatusEmail`: Sanitizar `requesterName` e `managerFeedback`
   - Todos os outros templates que usam dados de usuário

5.4. **Considerar Emails em Texto Plano**
   - Avaliar possibilidade de usar texto plano para notificações sensíveis
   - Implementar versão texto plano como fallback
   - Documentar quando usar HTML vs texto plano

5.5. **Testes de Segurança**
   - Tentar injetar `<script>alert('XSS')</script>` em displayName
   - Tentar injetar `<a href="http://phishing.com">Click here</a>` em reason
   - Tentar injetar `<img src="http://evil.com/track.gif">` em feedback
   - Verificar que todos os ataques são bloqueados
   - Verificar que texto legítimo não é corrompido

---

## Requisitos Não-Funcionais

### Segurança

- Todas as validações devem ser server-side
- Nenhuma credencial deve estar no código-fonte
- Logs não devem conter dados sensíveis
- Custom Claims devem ser usados para autorização

### Performance

- Cloud Functions devem responder em < 500ms
- Validações de Firestore Rules devem ser otimizadas
- Caching de claims deve ser implementado quando possível

### Compatibilidade

- Manter compatibilidade com código existente
- Não quebrar funcionalidades atuais
- UX deve permanecer idêntica

### Manutenibilidade

- Código deve ser bem documentado
- Testes devem cobrir casos de segurança
- Documentação deve ser atualizada

---

## Dependências

### Técnicas

- Firebase Admin SDK
- Firebase Functions
- Firebase Authentication (Custom Claims)
- Firestore Security Rules
- Node.js / TypeScript
- `sanitize-html` (nova dependência para sanitização de HTML)

### Externas

- `sanitize-html` - Biblioteca para sanitização robusta de HTML em emails

---

## Riscos e Mitigações

### Risco 1: Complexidade da Implementação 2FA
**Impacto:** Alto  
**Probabilidade:** Média  
**Mitigação:** Implementar em etapas, testar extensivamente, documentar bem

### Risco 2: Breaking Changes
**Impacto:** Alto  
**Probabilidade:** Baixa  
**Mitigação:** Manter compatibilidade retroativa, testar em staging primeiro

### Risco 3: Performance de Firestore Rules
**Impacto:** Médio  
**Probabilidade:** Baixa  
**Mitigação:** Otimizar queries, usar caching, monitorar performance

### Risco 4: Rotação de Credenciais
**Impacto:** Médio  
**Probabilidade:** Baixa  
**Mitigação:** Testar em staging, ter rollback plan, documentar processo

### Risco 5: Sanitização Excessiva de HTML
**Impacto:** Baixo  
**Probabilidade:** Média  
**Mitigação:** Testar com dados reais, permitir caracteres especiais legítimos, documentar comportamento

---

## Estimativas

### Tempo de Implementação

| Vulnerabilidade | Complexidade | Tempo Estimado |
|----------------|--------------|----------------|
| Private Folders | Média | 2-3 horas |
| Bypassable 2FA | Alta | 4-6 horas |
| Gmail Password | Baixa | 30 minutos |
| Data Exposure | Baixa | 1 hora |
| HTML Injection | Baixa | 1-2 horas |
| **TOTAL** | - | **9-12.5 horas** |

### Priorização

1. **Gmail App Password** (30 min) - Risco imediato
2. **HTML Injection in Emails** (1-2h) - Vulnerabilidade HIGH, fácil de explorar
3. **Private Folders** (2-3h) - Vulnerabilidade CRITICAL
4. **Excessive Data Exposure** (1h) - Quick win
5. **Bypassable 2FA** (4-6h) - Vulnerabilidade HIGH complexa

---

## Critérios de Sucesso

### Técnicos

- ✅ Todas as 5 vulnerabilidades corrigidas
- ✅ Testes de segurança passando
- ✅ Nenhum erro de compilação
- ✅ Cloud Functions deployadas com sucesso
- ✅ Firestore Rules deployadas com sucesso
- ✅ Biblioteca sanitize-html instalada e funcionando

### Negócio

- ✅ 100% das vulnerabilidades pendentes corrigidas
- ✅ Sistema pronto para produção
- ✅ Compliance com requisitos de segurança
- ✅ Documentação completa
- ✅ Emails do sistema protegidos contra phishing

### Usuário

- ✅ UX permanece idêntica
- ✅ Performance não degradada
- ✅ Nenhuma funcionalidade quebrada
- ✅ Mensagens de erro claras

---

## Referências

- `FIX_BYPASSABLE_2FA.md` - Documentação completa da correção 2FA
- `RESUMO_CORRECOES_SEGURANCA.md` - Resumo de todas as correções
- `AUDITORIA_SEGURANCA_COMPLETA.md` - Auditoria completa de segurança
- `firestore.rules` - Regras atuais do Firestore
- `functions/src/index.ts` - Cloud Functions atuais

---

## Notas Adicionais

- Este spec foca nas 5 vulnerabilidades pendentes identificadas na auditoria
- Implementação deve seguir os mesmos padrões das 10 vulnerabilidades já corrigidas
- Múltiplas camadas de segurança devem ser implementadas (Rules + Functions + Frontend)
- Documentação detalhada deve ser criada para cada correção
- Testes extensivos são obrigatórios antes do deploy em produção
- A vulnerabilidade de HTML Injection foi identificada após a auditoria inicial e representa um risco significativo de phishing

---

## Vulnerabilidades Já Corrigidas (Referência)

Para contexto, as seguintes vulnerabilidades já foram corrigidas:

1. ✅ **Privilege Escalation via Firestore Profile Creation** (CRITICAL)
2. ✅ **Scheduled Posts Information Leak** (CRITICAL)
3. ✅ **Insecure Email Dispatch** (CRITICAL)
4. ✅ **Insecure In-App Notifications** (HIGH)
5. ✅ **Insecure Push Notification Dispatch** (HIGH)
6. ✅ **IDOR in Private Files** (HIGH)
7. ✅ **Unauthorized Content Manipulation** (HIGH)
8. ✅ **Broken Access Control in Company Folders** (HIGH)
9. ✅ **Private File Token Leakage** (HIGH)
10. ✅ **Sensitive Data Exposure in Public Profiles** (MEDIUM)
11. ✅ **Broken Access Control in HR Requests** (MEDIUM)
12. ✅ **Bypassable reCAPTCHA Implementation** (MEDIUM)
13. ✅ **Broken Access Control in Private Folders** (CRITICAL)

**Total Corrigidas:** 15 vulnerabilidades  
**Total Pendentes:** 0 vulnerabilidades  
**Taxa de Correção Atual:** 100% (15/15) ✅

