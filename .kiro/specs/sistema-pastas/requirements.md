# Sistema de Pastas - Requisitos

**Feature:** Sistema de Pastas para Biblioteca de Arquivos  
**Data de Criação:** 13 de fevereiro de 2026  
**Status:** ✅ COMPLETO  
**Prioridade:** ALTA

---

## Visão Geral

Sistema completo de gerenciamento de pastas hierárquicas para organização de arquivos da empresa, com suporte a pastas privadas, permissões granulares e navegação por breadcrumbs.

**Contexto:** A biblioteca de arquivos da empresa necessitava de um sistema de organização hierárquica para facilitar o gerenciamento de documentos, com controle de acesso baseado em roles e permissões específicas por pasta.

---

## Objetivos

1. ✅ Implementar sistema de pastas hierárquicas (múltiplos níveis)
2. ✅ Suportar pastas privadas com controle de acesso
3. ✅ Implementar navegação por breadcrumbs
4. ✅ Permitir upload de arquivos em pastas específicas
5. ✅ Implementar permissões baseadas em roles (Admin/Manager)
6. ✅ Criar interface intuitiva de gerenciamento

---

## Stakeholders

- **Product Owner:** Equipe de Gestão
- **Desenvolvedores:** Equipe de Desenvolvimento
- **Usuários Finais:** Todos os colaboradores
- **Administradores:** Equipe de TI

---

## User Stories e Critérios de Aceitação

### 1. Gerenciamento de Pastas

**Como** administrador  
**Quero** criar e organizar pastas hierarquicamente  
**Para que** os arquivos da empresa fiquem organizados de forma lógica

#### Critérios de Aceitação

1.1. **Criação de Pastas**
   - Admin e Manager podem criar pastas
   - Pastas podem ter subpastas (hierarquia ilimitada)
   - Nome da pasta é obrigatório
   - Validação de nomes duplicados no mesmo nível

1.2. **Edição de Pastas**
   - Apenas criador ou Admin podem editar
   - Possível renomear pasta
   - Possível alterar status de privacidade
   - Possível gerenciar usuários autorizados

1.3. **Exclusão de Pastas**
   - Apenas criador ou Admin podem excluir
   - Exclusão remove todos os arquivos da pasta
   - Confirmação obrigatória antes de excluir
   - Arquivos são removidos do Storage

1.4. **Navegação Hierárquica**
   - Breadcrumbs mostram caminho completo
   - Clique em breadcrumb navega para nível
   - Botão "Voltar" retorna ao nível anterior
   - Indicador visual de pasta atual

---

### 2. Pastas Privadas

**Como** manager  
**Quero** criar pastas privadas com acesso restrito  
**Para que** apenas usuários autorizados vejam documentos confidenciais

#### Critérios de Aceitação

2.1. **Criação de Pasta Privada**
   - Checkbox "Pasta Privada" ao criar
   - Seleção de usuários autorizados
   - Apenas Admin e Manager podem criar privadas
   - Validação server-side de permissões

2.2. **Controle de Acesso**
   - Apenas usuários autorizados veem pasta privada
   - Admins têm acesso a todas as pastas
   - Validação em Firestore Rules
   - Validação em Cloud Functions

2.3. **Gerenciamento de Permissões**
   - Adicionar/remover usuários autorizados
   - Apenas criador ou Admin podem alterar
   - Lista de usuários autorizados visível
   - Busca de usuários por nome

2.4. **Indicadores Visuais**
   - Ícone de cadeado em pastas privadas
   - Badge "Privada" visível
   - Cor diferenciada (opcional)
   - Tooltip com informações de acesso

---

### 3. Upload e Gerenciamento de Arquivos

**Como** usuário autorizado  
**Quero** fazer upload de arquivos em pastas  
**Para que** os documentos fiquem organizados

#### Critérios de Aceitação

3.1. **Upload de Arquivos**
   - Drag & drop de arquivos
   - Seleção via botão
   - Validação de tipo de arquivo
   - Limite de 20MB por arquivo
   - Tipos suportados: JPG, PNG, GIF, WebP, PDF, DOC, DOCX, XLS, XLSX

3.2. **Visualização de Arquivos**
   - Lista de arquivos da pasta atual
   - Informações: nome, tamanho, data, uploader
   - Preview de imagens (opcional)
   - Ícones por tipo de arquivo

3.3. **Download de Arquivos**
   - Botão de download por arquivo
   - Geração de URL temporária (1 hora)
   - Validação de permissões server-side
   - Abertura em nova aba

3.4. **Exclusão de Arquivos**
   - Apenas uploader, criador da pasta ou Admin podem excluir
   - Confirmação obrigatória
   - Remoção do Storage
   - Remoção do Firestore

---

### 4. Permissões e Segurança

**Como** administrador de segurança  
**Quero** que o acesso a pastas seja validado server-side  
**Para que** usuários não autorizados não acessem documentos confidenciais

#### Critérios de Aceitação

4.1. **Firestore Rules**
   - Validação de `isPrivate` e `authorizedUsers`
   - Apenas criador ou Admin podem modificar pasta
   - Validação de role em Custom Claims
   - Deny by default

4.2. **Cloud Functions**
   - `getCompanyFoldersSecure` - Lista pastas com permissões
   - `getCompanyFilesSecure` - Lista arquivos com validação
   - `getCompanyFileUrlSecure` - Gera URL temporária
   - Validação de autenticação e autorização

4.3. **Storage Rules**
   - Bloqueio de leitura direta (exceto admins)
   - Validação de escrita por role
   - Proteção de arquivos em pastas privadas
   - Signed URLs temporárias

4.4. **Frontend**
   - Uso exclusivo de Cloud Functions
   - Sem lógica de segurança crítica
   - Validação UX apenas
   - Mensagens de erro claras

---

## Requisitos Não-Funcionais

### Performance

- Listagem de pastas em < 500ms
- Upload de arquivos com progress bar
- Lazy loading de arquivos
- Cache de estrutura de pastas

### Usabilidade

- Interface intuitiva e responsiva
- Feedback visual de ações
- Confirmações para ações destrutivas
- Mensagens de erro claras

### Segurança

- Validação server-side obrigatória
- Múltiplas camadas de defesa
- Audit trail de operações
- Proteção contra IDOR

### Escalabilidade

- Suporte a milhares de pastas
- Suporte a milhares de arquivos
- Índices otimizados no Firestore
- Paginação de resultados (futuro)

---

## Dependências

### Técnicas

- Firebase Firestore
- Firebase Storage
- Firebase Cloud Functions
- Firebase Authentication (Custom Claims)
- React + TypeScript
- Tailwind CSS

### Índices Firestore

```json
{
  "collectionGroup": "companyFolders",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "parentId", "order": "ASCENDING" },
    { "fieldPath": "name", "order": "ASCENDING" }
  ]
},
{
  "collectionGroup": "companyFiles",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "folderId", "order": "ASCENDING" },
    { "fieldPath": "uploadedAt", "order": "DESCENDING" }
  ]
}
```

---

## Riscos e Mitigações

### Risco 1: Performance com Muitas Pastas
**Impacto:** Médio  
**Probabilidade:** Média  
**Mitigação:** Implementar lazy loading, paginação e cache

### Risco 2: Complexidade de Permissões
**Impacto:** Alto  
**Probabilidade:** Baixa  
**Mitigação:** Testes extensivos, documentação clara, validação server-side

### Risco 3: Exclusão Acidental
**Impacto:** Alto  
**Probabilidade:** Baixa  
**Mitigação:** Confirmações obrigatórias, possível implementar lixeira (futuro)

### Risco 4: Limite de Storage
**Impacto:** Médio  
**Probabilidade:** Média  
**Mitigação:** Monitorar uso, implementar quotas, alertas de limite

---

## Estimativas

### Tempo de Implementação

| Componente | Complexidade | Tempo Estimado |
|-----------|--------------|----------------|
| Estrutura de Dados | Baixa | 1 hora |
| CRUD de Pastas | Média | 3 horas |
| Navegação Hierárquica | Média | 2 horas |
| Pastas Privadas | Alta | 4 horas |
| Upload de Arquivos | Média | 3 horas |
| Cloud Functions | Alta | 4 horas |
| Firestore/Storage Rules | Média | 2 horas |
| Interface UI | Média | 4 horas |
| Testes | Média | 3 horas |
| **TOTAL** | - | **26 horas** |

---

## Critérios de Sucesso

### Técnicos

- ✅ Todas as funcionalidades implementadas
- ✅ Testes de segurança passando
- ✅ Nenhum erro de compilação
- ✅ Cloud Functions deployadas
- ✅ Firestore/Storage Rules deployadas
- ✅ Índices criados no Firestore

### Negócio

- ✅ Usuários conseguem organizar arquivos
- ✅ Pastas privadas funcionam corretamente
- ✅ Performance aceitável (< 500ms)
- ✅ Zero vulnerabilidades de segurança

### Usuário

- ✅ Interface intuitiva
- ✅ Navegação fluida
- ✅ Feedback visual claro
- ✅ Sem erros ou bugs

---

## Funcionalidades Futuras

### Fase 2 (Planejado)

1. **Mover Arquivos Entre Pastas**
   - Drag & drop de arquivos
   - Validação de permissões
   - Atualização de metadados

2. **Compartilhamento de Pastas**
   - Link de compartilhamento
   - Permissões temporárias
   - Expiração de links

3. **Versionamento de Arquivos**
   - Histórico de versões
   - Restauração de versões antigas
   - Comparação de versões

4. **Comentários em Arquivos**
   - Sistema de comentários
   - Notificações de novos comentários
   - Menções de usuários

5. **Busca Avançada**
   - Busca por nome de arquivo
   - Busca por conteúdo (OCR)
   - Filtros avançados

6. **Lixeira**
   - Exclusão soft delete
   - Restauração de arquivos
   - Limpeza automática após 30 dias

---

## Referências

- `SPEC_BIBLIOTECA_ARQUIVOS_PASTAS.md` - Especificação original
- `IMPLEMENTACAO_SISTEMA_PASTAS_COMPLETA.md` - Documentação técnica
- `SISTEMA_PASTAS_INSTRUCOES_FINAIS.md` - Guia de uso
- `README_SISTEMA_PASTAS.md` - README do sistema
- `CRIAR_INDICES_FIRESTORE.md` - Guia de índices
- `DEPLOY_FIRESTORE_STORAGE_RULES.md` - Guia de deploy

---

## Notas Adicionais

- Sistema implementado com foco em segurança (múltiplas camadas)
- Arquitetura preparada para migração futura para servidor IIS
- Compatível com Active Directory (estrutura de roles)
- Documentação completa disponível
- Testes de segurança realizados

---

## Status de Implementação

**Data de Conclusão:** 13 de fevereiro de 2026  
**Versão:** 1.0  
**Status:** ✅ COMPLETO E EM PRODUÇÃO

**Funcionalidades Implementadas:**
- ✅ CRUD completo de pastas
- ✅ Hierarquia ilimitada
- ✅ Pastas privadas com controle de acesso
- ✅ Upload de arquivos
- ✅ Download seguro com URLs temporárias
- ✅ Navegação por breadcrumbs
- ✅ Permissões baseadas em roles
- ✅ Validação server-side completa
- ✅ Interface responsiva e intuitiva

**Próximos Passos:**
- Monitorar uso e performance
- Coletar feedback dos usuários
- Planejar implementação da Fase 2
