# Sistema de Agendamento de Posts - Requisitos

**Feature:** Sistema de Agendamento de Posts  
**Data de Criação:** 13 de fevereiro de 2026  
**Status:** ✅ COMPLETO  
**Prioridade:** ALTA

---

## Visão Geral

Sistema completo de agendamento de posts para a rede social interna, com suporte a publicação automática, posts de aniversário automatizados e gerenciamento de posts agendados.

**Contexto:** A rede social interna necessitava de um sistema para agendar posts com antecedência, incluindo automação de posts de aniversário para celebrar colaboradores, sem depender de Cloud Functions agendadas (preparado para migração futura para servidor IIS).

---

## Objetivos

1. ✅ Implementar agendamento de posts com data/hora futura
2. ✅ Criar sistema de publicação automática de posts agendados
3. ✅ Automatizar criação de posts de aniversário
4. ✅ Implementar gerenciamento de posts agendados (Admin)
5. ✅ Suportar imagens e documentos em posts agendados
6. ✅ Implementar proteção de posts agendados (não visíveis antes da publicação)

---

## Stakeholders

- **Product Owner:** Equipe de RH
- **Desenvolvedores:** Equipe de Desenvolvimento
- **Usuários Finais:** Todos os colaboradores
- **Administradores:** Equipe de Comunicação Interna

---

## User Stories e Critérios de Aceitação

### 1. Agendamento de Posts

**Como** administrador  
**Quero** agendar posts para publicação futura  
**Para que** possa planejar comunicações com antecedência

#### Critérios de Aceitação

1.1. **Interface de Agendamento**
   - Botão "Agendar Post" visível apenas para Admin
   - Modal com campos: conteúdo, data, hora, imagem/documento
   - Validação de data futura obrigatória
   - Preview do post antes de agendar

1.2. **Criação de Post Agendado**
   - Post salvo em coleção `scheduledPosts`
   - Status inicial: `pending`
   - Campos: `content`, `scheduledFor`, `authorUid`, `status`, `imageUrl`, `documentUrl`
   - Upload de imagem/documento para Storage em `/scheduled-posts/{userId}/`

1.3. **Validações**
   - Data/hora deve ser futura
   - Conteúdo não pode estar vazio
   - Apenas Admin pode agendar
   - Imagem/documento opcional

1.4. **Feedback Visual**
   - Toast de sucesso ao agendar
   - Confirmação com data/hora agendada
   - Redirecionamento para lista de posts agendados

---

### 2. Publicação Automática

**Como** sistema  
**Quero** publicar automaticamente posts agendados quando chegar a data/hora  
**Para que** posts sejam publicados sem intervenção manual

#### Critérios de Aceitação

2.1. **Verificação Periódica**
   - Admin pode clicar em "Publicar Posts Pendentes"
   - Sistema verifica posts com `status=pending` e `scheduledFor <= now`
   - Publicação em lote de todos os posts pendentes

2.2. **Processo de Publicação**
   - Criar documento em `posts` com dados do post agendado
   - Copiar imagem/documento para `/posts/{postId}/` no Storage
   - Atualizar status do post agendado para `published`
   - Registrar `publishedAt` timestamp

2.3. **Tratamento de Erros**
   - Logs detalhados de erros
   - Posts com erro mantêm status `pending`
   - Retry automático na próxima verificação
   - Notificação de admin em caso de falha

2.4. **Performance**
   - Publicação de múltiplos posts em paralelo
   - Limite de 10 posts por verificação
   - Timeout de 30 segundos por post

---

### 3. Posts de Aniversário Automatizados

**Como** administrador  
**Quero** que o sistema crie automaticamente posts de aniversário  
**Para que** todos os colaboradores sejam celebrados

#### Critérios de Aceitação

3.1. **Verificação de Aniversários**
   - Botão "Verificar Aniversários do Mês" na página de posts agendados
   - Sistema busca todos os usuários com aniversário no mês atual
   - Verifica se já existe post agendado para cada aniversariante
   - Cria posts apenas para quem ainda não tem

3.2. **Criação de Post de Aniversário**
   - Conteúdo personalizado com nome do colaborador
   - Foto do perfil do colaborador (versão WebP otimizada se disponível)
   - Data de publicação: dia do aniversário às 09:00
   - Status: `pending`
   - Tipo: `birthday` (para identificação)

3.3. **Template de Post**
   ```
   🎉 Hoje é aniversário do(a) [Nome]! 🎂
   
   Desejamos um dia incrível e muitas felicidades! 🎈
   
   #Aniversário #EquipeTecnolog
   ```

3.4. **Validações**
   - Não criar post duplicado para mesmo usuário/data
   - Usar foto WebP se disponível, senão foto original
   - Fallback para placeholder se não houver foto
   - Apenas Admin pode executar verificação

---

### 4. Gerenciamento de Posts Agendados

**Como** administrador  
**Quero** visualizar e gerenciar posts agendados  
**Para que** possa editar ou cancelar posts antes da publicação

#### Critérios de Aceitação

4.1. **Listagem de Posts Agendados**
   - Página dedicada `/scheduled-posts` (apenas Admin)
   - Lista todos os posts com status `pending`
   - Ordenação por data de publicação (mais próximos primeiro)
   - Informações: conteúdo, data/hora, autor, status

4.2. **Filtros e Busca**
   - Filtro por status: `pending`, `published`, `cancelled`
   - Filtro por tipo: `manual`, `birthday`
   - Busca por conteúdo
   - Ordenação por data

4.3. **Ações Disponíveis**
   - Visualizar preview do post
   - Editar post agendado (antes da publicação)
   - Cancelar post agendado
   - Publicar manualmente (antes da data)
   - Excluir post cancelado

4.4. **Edição de Post Agendado**
   - Alterar conteúdo
   - Alterar data/hora
   - Alterar imagem/documento
   - Validações iguais à criação

4.5. **Cancelamento de Post**
   - Confirmação obrigatória
   - Status alterado para `cancelled`
   - Post não é excluído (mantém histórico)
   - Arquivos removidos do Storage

---

### 5. Proteção de Posts Agendados

**Como** administrador de segurança  
**Quero** que posts agendados não sejam visíveis antes da publicação  
**Para que** informações confidenciais não vazem

#### Critérios de Aceitação

5.1. **Firestore Rules**
   - Apenas autor e admins podem ler posts agendados
   - Validação de `status` e `scheduledFor`
   - Deny by default para usuários comuns

5.2. **Storage Rules**
   - Imagens/documentos de posts agendados protegidos
   - Apenas autor e admins podem acessar
   - Path: `/scheduled-posts/{userId}/{fileName}`

5.3. **Frontend**
   - Posts agendados não aparecem no feed
   - Posts agendados não aparecem em buscas
   - Apenas Admin vê página de posts agendados
   - Redirecionamento se usuário comum tentar acessar

5.4. **Testes de Segurança**
   - Usuário comum não vê posts agendados via console
   - Usuário comum não acessa imagens de posts agendados
   - Admin vê todos os posts agendados
   - Autor vê apenas seus posts agendados

---

## Requisitos Não-Funcionais

### Performance

- Verificação de posts pendentes em < 5 segundos
- Publicação de post individual em < 2 segundos
- Criação de posts de aniversário em < 10 segundos
- Interface responsiva e fluida

### Usabilidade

- Interface intuitiva para agendamento
- Feedback visual claro de todas as ações
- Confirmações para ações destrutivas
- Mensagens de erro descritivas

### Segurança

- Posts agendados protegidos por Firestore Rules
- Imagens/documentos protegidos por Storage Rules
- Apenas Admin pode agendar e gerenciar
- Validação server-side de permissões

### Confiabilidade

- Sistema robusto de publicação automática
- Retry automático em caso de falha
- Logs detalhados para debugging
- Não perder posts agendados

---

## Dependências

### Técnicas

- Firebase Firestore
- Firebase Storage
- Firebase Authentication (Custom Claims)
- React + TypeScript
- Tailwind CSS
- date-fns (manipulação de datas)

### Coleções Firestore

- `scheduledPosts` - Posts agendados
- `posts` - Posts publicados
- `userProfiles` - Perfis de usuários (para aniversários)

---

## Riscos e Mitigações

### Risco 1: Posts Não Publicados no Horário
**Impacto:** Médio  
**Probabilidade:** Baixa  
**Mitigação:** Verificação manual disponível, logs detalhados, retry automático

### Risco 2: Duplicação de Posts de Aniversário
**Impacto:** Baixo  
**Probabilidade:** Baixa  
**Mitigação:** Validação de posts existentes antes de criar

### Risco 3: Vazamento de Posts Agendados
**Impacto:** Alto  
**Probabilidade:** Muito Baixa  
**Mitigação:** Múltiplas camadas de segurança (Rules + Frontend)

### Risco 4: Perda de Posts Agendados
**Impacto:** Alto  
**Probabilidade:** Muito Baixa  
**Mitigação:** Backup automático do Firestore, não excluir posts cancelados

---

## Estimativas

### Tempo de Implementação

| Componente | Complexidade | Tempo Estimado |
|-----------|--------------|----------------|
| Estrutura de Dados | Baixa | 1 hora |
| Interface de Agendamento | Média | 3 horas |
| Publicação Automática | Alta | 4 horas |
| Posts de Aniversário | Média | 3 horas |
| Gerenciamento | Média | 3 horas |
| Firestore/Storage Rules | Baixa | 1 hora |
| Testes | Média | 2 horas |
| **TOTAL** | - | **17 horas** |

---

## Critérios de Sucesso

### Técnicos

- ✅ Todas as funcionalidades implementadas
- ✅ Testes de segurança passando
- ✅ Nenhum erro de compilação
- ✅ Firestore/Storage Rules deployadas
- ✅ Sistema de publicação funcionando

### Negócio

- ✅ Admins conseguem agendar posts
- ✅ Posts publicados automaticamente
- ✅ Posts de aniversário criados automaticamente
- ✅ Zero vazamento de informações

### Usuário

- ✅ Interface intuitiva
- ✅ Feedback visual claro
- ✅ Sem erros ou bugs
- ✅ Posts publicados no horário correto

---

## Funcionalidades Futuras

### Fase 2 (Planejado)

1. **Agendamento Recorrente**
   - Posts semanais/mensais
   - Templates de posts
   - Calendário de publicações

2. **Aprovação de Posts**
   - Workflow de aprovação
   - Múltiplos aprovadores
   - Notificações de aprovação

3. **Analytics de Posts Agendados**
   - Estatísticas de publicação
   - Engajamento previsto
   - Melhores horários

4. **Integração com Calendário**
   - Visualização em calendário
   - Drag & drop para reagendar
   - Conflitos de horário

---

## Referências

- `IMPLEMENTACAO_AGENDAMENTO_POSTS.md` - Documentação técnica
- `SISTEMA_AGENDAMENTO_POSTS_COMPLETO.md` - Implementação completa
- `SISTEMA_AGENDAMENTO_POSTS_RESUMO.md` - Resumo do sistema
- `ADD_SCHEDULED_POSTS_BUTTON_FEED.md` - Adição de botão no feed

---

## Notas Adicionais

- Sistema implementado no frontend (sem Cloud Functions agendadas)
- Preparado para migração futura para servidor IIS
- Publicação manual disponível como fallback
- Posts de aniversário usam fotos WebP otimizadas
- Sistema mantém histórico de posts cancelados

---

## Status de Implementação

**Data de Conclusão:** 13 de fevereiro de 2026  
**Versão:** 1.0  
**Status:** ✅ COMPLETO E EM PRODUÇÃO

**Funcionalidades Implementadas:**
- ✅ Agendamento de posts com data/hora
- ✅ Upload de imagens/documentos
- ✅ Publicação automática de posts pendentes
- ✅ Criação automática de posts de aniversário
- ✅ Gerenciamento completo de posts agendados
- ✅ Proteção de posts agendados (Firestore/Storage Rules)
- ✅ Interface intuitiva e responsiva

**Próximos Passos:**
- Monitorar publicações automáticas
- Coletar feedback dos usuários
- Planejar implementação da Fase 2
