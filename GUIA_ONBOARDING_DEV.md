# 🚀 Guia de Onboarding - Novo Desenvolvedor

**Bem-vindo ao projeto Intranet Tecnolog!**

Este guia vai te ajudar a entender o projeto em 20 minutos.

---

## ⏱️ Roteiro de Leitura (20 minutos)

### 1️⃣ Comece Aqui (5 min)
📖 **Leia:** `INDEX.md`
- Visão geral da documentação
- Índice de todos os documentos
- Estrutura do projeto

### 2️⃣ Entenda a Arquitetura (15 min)
📖 **Leia:** `README_ARQUITETURA.md`
- Arquitetura completa do sistema
- Stack tecnológica
- Estrutura de pastas
- Fluxos principais
- Guia de migração Firebase → On-Premise

### 3️⃣ Opcional: Segurança (10 min)
📖 **Leia:** `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`
- Resumo das 15 vulnerabilidades verificadas
- 13/15 corrigidas (87%)
- Ações pendentes

---

## 📚 Documentação Disponível

### Essenciais (Leia Primeiro)
1. **INDEX.md** - Índice de navegação (5 min)
2. **README_ARQUITETURA.md** - Arquitetura completa (15 min) ⭐
3. **VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md** - Segurança (10 min)

### Complementares (Leia Depois)
4. **RESUMO_EXECUTIVO_FINAL.md** - Status do projeto (5 min)
5. **AUDITORIA_FINAL_PROJETO.md** - Auditoria completa (10 min)
6. **CHECKLIST_FINALIZACAO.md** - Checklist de tarefas (5 min)
7. **PROJETO_FINALIZADO.txt** - Resumo visual (3 min)

### Referência Histórica
8. **FAXINA_COMPLETA.md** - Resumo da limpeza de arquivos
9. **ARQUIVOS_PARA_DELETAR.md** - Lista de arquivos deletados

---

## 🎯 O Que Você Vai Encontrar

### ✅ Código Limpo
- **17.000 linhas** de código TypeScript/React
- **50+ componentes** React bem estruturados
- **20+ páginas** funcionais
- **9 Cloud Functions** documentadas
- **0 funções mortas** ou código não utilizado

### ✅ Documentação Completa
- Arquitetura detalhada
- Fluxos de dados
- Regras de negócio
- Guia de migração
- Resumo de segurança

### ✅ Segurança Implementada
- **3 camadas** de segurança (Firestore Rules + Cloud Functions + Frontend)
- **13/15 vulnerabilidades** corrigidas (87%)
- Validações em múltiplas camadas
- Audit trail completo

### ✅ Estrutura Organizada
- Pastas bem definidas
- Componentes reutilizáveis
- Hooks customizados
- Utilitários separados

---

## 🛠️ Stack Tecnológica

### Frontend
- **React 18.3.1** + **TypeScript 5.9.3**
- **Vite 6.3.4** (build tool)
- **Tailwind CSS** + **shadcn/ui** (UI)
- **React Router DOM 7.9.4** (rotas)

### Backend (Firebase)
- **Firebase Auth** (autenticação + 2FA)
- **Firestore** (banco NoSQL)
- **Firebase Storage** (arquivos)
- **Cloud Functions** (Node.js 20)

### Ferramentas
- **ESLint** (linting)
- **Jest** (testes)
- **TypeScript** (tipagem)

---

## 📁 Estrutura de Pastas

```
intranet-tecnolog/
├── src/
│   ├── components/        # Componentes React
│   │   ├── org-chart/    # Organograma (20+ arquivos)
│   │   ├── social/       # Feed social
│   │   └── ui/           # shadcn/ui components
│   ├── pages/            # 20+ páginas
│   ├── context/          # Context API (Auth)
│   ├── hooks/            # Hooks customizados
│   ├── lib/              # Firebase config
│   ├── utils/            # Utilitários
│   └── types/            # TypeScript types
├── functions/
│   └── src/
│       └── index.ts      # 9 Cloud Functions
├── public/               # Assets estáticos
├── .kiro/
│   └── specs/           # Specs de features
├── firestore.rules       # Regras de segurança
├── storage.rules         # Regras de storage
└── [documentação]        # 11 arquivos .md
```

---

## 🔑 Funcionalidades Principais

### 1. Autenticação
- Login com email/senha
- 2FA opcional (TOTP)
- Recuperação de senha
- Onboarding de novos usuários

### 2. Sistema de Permissões
- **Admin:** Acesso total
- **Manager:** Gerencia equipe + aprovações
- **User:** Acesso básico

### 3. Organograma Hierárquico
- Visualização macro/micro
- Drag & drop de usuários
- Edição de cargos
- Filtros avançados

### 4. Feed Social
- Posts com imagens
- Comentários
- Agendamento de posts (Admin)
- Notificações

### 5. Sistema de RH
- Solicitações de férias/atestados
- Aprovações por manager
- Anexos seguros
- Histórico completo

### 6. Gestão de Arquivos
- Arquivos públicos (empresa)
- Pastas privadas (manager)
- Upload com compressão
- Controle de acesso

### 7. Calendário
- Eventos da empresa
- Aniversários
- Integração com feed

### 8. Notificações
- In-app (tempo real)
- Push notifications
- Histórico de notificações

### 9. Dashboard Manager
- Visão da equipe
- Aprovações pendentes
- Changelog de alterações

### 10. Audit Trail
- Log de todas as ações
- Rastreabilidade completa
- Compliance

---

## 🔒 Camadas de Segurança

### 1ª Camada: Firestore Rules
- Validação de permissões
- Validação de campos sensíveis
- Validação de 2FA
- **Impossível de bypassar**

### 2ª Camada: Storage Rules
- Validação de propriedade
- Validação via Firestore
- Restrição de anexos RH

### 3ª Camada: Cloud Functions
- Sanitização de dados
- Validações complexas
- Custom Claims
- Audit trail

### 4ª Camada: Frontend
- Validações de UX
- React escapa HTML automaticamente
- Uso de Cloud Functions seguras

---

## 🚨 Ações Urgentes

### 🔴 URGENTE (Esta Semana)
1. **Rotacionar senha Gmail comprometida**
   - Ver: `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`
   - Seção: "Vulnerabilidade 5"

### 🟡 RECOMENDADO (Próxima Semana)
2. **Deploy das correções finais**
   - Firestore Rules atualizadas
   - Storage Rules atualizadas
   - Cloud Functions atualizadas

### 🟢 OPCIONAL (Futuro)
3. **Refatorar feed social**
   - Validação de `authorName` via Cloud Function
   - Ver: `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`

4. **Adicionar validação de magic bytes**
   - Validação de tipo de arquivo no upload
   - Ver: `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`

---

## 🔧 Setup do Ambiente

### 1. Instalar Dependências
```bash
# Frontend
npm install

# Cloud Functions
cd functions
npm install
cd ..
```

### 2. Configurar Variáveis de Ambiente
```bash
# Copiar exemplo
cp .env.local.example .env.local

# Editar .env.local com suas credenciais Firebase
```

### 3. Configurar Firebase
```bash
# Login no Firebase
firebase login

# Selecionar projeto
firebase use intranet-tecnolog
```

### 4. Rodar Localmente
```bash
# Frontend (porta 5173)
npm run dev

# Cloud Functions (emulador)
cd functions
npm run serve
```

### 5. Deploy
```bash
# Deploy completo
firebase deploy

# Deploy apenas Firestore Rules
firebase deploy --only firestore:rules

# Deploy apenas Storage Rules
firebase deploy --only storage

# Deploy apenas Functions
firebase deploy --only functions
```

---

## 📖 Fluxos Principais

### Fluxo de Autenticação
1. Usuário faz login → Firebase Auth
2. Cloud Function verifica 2FA (se habilitado)
3. Cloud Function cria Custom Claims (role)
4. Frontend recebe token com claims
5. Firestore Rules validam permissões

### Fluxo de Post Social
1. Usuário cria post → Frontend
2. Cloud Function `createPost` sanitiza dados
3. Firestore salva post
4. Cloud Function `notifyNewPost` notifica seguidores
5. Frontend atualiza feed em tempo real

### Fluxo de Aprovação RH
1. User cria solicitação → Firestore
2. Manager recebe notificação
3. Manager aprova/rejeita → Cloud Function
4. Cloud Function valida permissões
5. Cloud Function atualiza status + notifica user

### Fluxo de Upload de Arquivo
1. Frontend comprime imagem (se necessário)
2. Upload para Firebase Storage
3. Storage Rules validam permissões
4. Firestore salva metadados
5. Frontend exibe arquivo

---

## 🎓 Dicas para Começar

### 1. Explore o Código
- Comece por `src/App.tsx` (rotas)
- Veja `src/context/AuthContext.tsx` (autenticação)
- Explore `src/pages/` (páginas principais)
- Analise `functions/src/index.ts` (Cloud Functions)

### 2. Entenda as Regras
- Leia `firestore.rules` (validações de banco)
- Leia `storage.rules` (validações de storage)
- Veja como Custom Claims são usados

### 3. Teste Localmente
- Rode o frontend com `npm run dev`
- Use o Firebase Emulator para testar functions
- Teste diferentes permissões (Admin/Manager/User)

### 4. Consulte a Documentação
- `README_ARQUITETURA.md` é sua referência principal
- Use `INDEX.md` para navegar
- Consulte specs em `.kiro/specs/` para features específicas

---

## 🚀 Próximo Passo: Migração

O projeto está atualmente no Firebase, mas o objetivo é migrar para servidor on-premise (IIS + Node.js).

**Guia completo de migração:** `README_ARQUITETURA.md` (Seção 8)

**Tempo estimado:** 5-8 semanas

**Fases:**
1. Preparação (1-2 semanas)
2. Backend (2-3 semanas)
3. Frontend (1-2 semanas)
4. Deploy e Testes (1 semana)

---

## 📞 Suporte

### Documentação
- Toda documentação está em português (ptbr)
- 11 arquivos essenciais
- Tempo total de leitura: ~1 hora

### Código
- Código comentado em pontos críticos
- TypeScript para tipagem forte
- ESLint configurado

### Specs
- Features documentadas em `.kiro/specs/`
- Requirements + Design + Tasks
- Histórico de implementação

---

## ✅ Checklist de Onboarding

- [ ] Ler `INDEX.md` (5 min)
- [ ] Ler `README_ARQUITETURA.md` (15 min)
- [ ] Instalar dependências
- [ ] Configurar `.env.local`
- [ ] Rodar projeto localmente
- [ ] Explorar código fonte
- [ ] Ler `firestore.rules` e `storage.rules`
- [ ] Testar funcionalidades principais
- [ ] Ler `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`
- [ ] Planejar ações urgentes

---

## 🎉 Pronto!

Você agora tem todas as informações necessárias para:

✅ Entender a arquitetura  
✅ Navegar no código  
✅ Fazer manutenções  
✅ Adicionar features  
✅ Planejar a migração  

**Boa sorte e bom código!** 🚀

---

**Data:** 24 de fevereiro de 2026  
**Versão:** 1.0  
**Status:** ✅ PRONTO PARA ONBOARDING
