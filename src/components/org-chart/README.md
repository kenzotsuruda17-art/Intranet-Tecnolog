# 🏢 Organograma Dinâmico - Intranet Tecnolog

## 📋 Visão Geral

Sistema de organograma hierárquico para aproximadamente 180 colaboradores, com visualização macro/micro e modo administrativo.

## 🎯 Requisitos Implementados

### ✅ Fase 1: Hooks de Dados (CONCLUÍDA)

#### `useOrgChartData.ts`
Hook principal para gerenciamento de dados do organograma.

**Funcionalidades:**
- ✅ Busca todos os usuários do Firebase (coleção `users`)
- ✅ Extração de primeiro e último nome (regra: sempre primeiro + último, mesmo para nomes curtos)
- ✅ Filtragem automática de visão macro (CEO, Diretores, Coordenadores)
- ✅ Identificação de usuários não alocados (`managerUid === null`)
- ✅ Construção de hierarquia com contagem de subordinados diretos
- ✅ Cache e otimização de queries

**Retorna:**
```typescript
{
  allUsers: OrgChartUser[];        // Todos os usuários
  macroUsers: OrgChartUser[];      // CEO, Diretores, Coordenadores
  unallocatedUsers: OrgChartUser[]; // Sem gestor
  loading: boolean;
  error: string | null;
  getTeamMembers: (managerId: string) => OrgChartUser[];
  getUserById: (uid: string) => OrgChartUser | undefined;
  refreshData: () => Promise<void>;
}
```

#### `useAdminActions.ts`
Hook para ações administrativas de alocação.

**Funcionalidades:**
- ✅ Verificação de permissão admin
- ✅ Alocar usuário a um gestor (`allocateUser`)
- ✅ Desalocar usuário (`deallocateUser`)
- ✅ Realocar usuário para novo gestor (`reassignUser`)
- ✅ Validações de segurança (não pode ser gestor de si mesmo)
- ✅ Feedback visual com toasts

**Retorna:**
```typescript
{
  isAllocating: boolean;
  allocationError: string | null;
  allocateUser: (userId: string, managerId: string) => Promise<boolean>;
  deallocateUser: (userId: string) => Promise<boolean>;
  reassignUser: (userId: string, newManagerId: string) => Promise<boolean>;
}
```

## 📁 Estrutura de Arquivos

```
src/components/org-chart/
├── hooks/
│   ├── useOrgChartData.ts    ✅ Hook de dados (CONCLUÍDO)
│   ├── useAdminActions.ts    ✅ Hook de admin (CONCLUÍDO)
│   └── index.ts              ✅ Exports centralizados
├── OrgChartDebug.tsx         ✅ Componente de teste (TEMPORÁRIO)
├── MacroView.tsx             ⏳ Visão CEO/Diretores/Coord. (PRÓXIMO)
├── MicroView.tsx             ⏳ Visão drill-down (PRÓXIMO)
├── UserCard.tsx              ⏳ Card individual (PRÓXIMO)
├── AdminPanel.tsx            ⏳ Painel de alocação (PRÓXIMO)
└── README.md                 ✅ Esta documentação
```

## 🔍 Componente de Debug

O arquivo `OrgChartDebug.tsx` é um componente temporário para validar:
- ✅ Conexão com Firebase (coleção `userProfiles`)
- ✅ Extração de nomes (primeiro + último)
- ✅ Filtragem de visão macro
- ✅ Identificação de não alocados
- ✅ Contagem de subordinados

**Remover após validação visual!**

## 🧪 Como Testar

1. Acesse `/org-chart` na aplicação
2. Verifique as estatísticas:
   - Total de usuários carregados
   - Quantidade na visão macro
   - Usuários não alocados
3. Confira se os nomes estão no formato "Primeiro Último"
4. Valide a contagem de subordinados

## 📊 Estrutura de Dados

### `OrgChartUser`
```typescript
interface OrgChartUser extends UserProfile {
  firstName: string;           // Extraído de displayName
  lastName: string;            // Extraído de displayName
  directReports: OrgChartUser[]; // Subordinados diretos
  reportCount: number;         // Contagem de subordinados
}
```

### Campos do Firebase (`UserProfile`)
- `uid`: ID único
- `displayName`: Nome completo
- `position`: Cargo
- `photoURL`: URL da foto
- `managerUid`: ID do gestor (usado como `reportsTo`)
- `email`: Email
- `department`: Departamento

## 🎨 Próximos Passos

### Fase 2: Componentes Visuais
1. **UserCard.tsx** - Card com foto, cargo e nome
2. **MacroView.tsx** - Grid/lista de CEO, Diretores, Coordenadores
3. **MicroView.tsx** - Modal/expansão com time completo
4. **AdminPanel.tsx** - Interface de alocação

### Fase 3: Integração
1. Substituir `OrgChartDebug` pelos componentes finais
2. Adicionar animações e transições
3. Implementar drag-and-drop (opcional)
4. Testes finais com 180 usuários

## 🔧 Tecnologias

- **React** - Framework UI
- **TypeScript** - Type safety
- **Firebase Firestore** - Banco de dados
- **Tailwind CSS** - Estilização
- **Shadcn/ui** - Componentes base

## 📝 Notas Importantes

1. **Campo `managerUid`**: Usado como `reportsTo` (semanticamente equivalente)
2. **Extração de nomes**: Sempre retorna primeiro + último, mesmo para nomes únicos
3. **Visão macro**: Detecta por keywords no cargo (CEO, Diretor, Coordenador)
4. **Performance**: Otimizado para ~180 usuários com queries indexadas
5. **Modo admin**: Apenas usuários com `role === 'admin'` podem alocar

## 🐛 Debug

Para logs detalhados, abra o console do navegador:
- `✅` = Sucesso
- `❌` = Erro
- `🔄` = Processando

---

**Status Atual**: Fase 1 Concluída ✅  
**Próximo**: Criar componentes visuais (UserCard, MacroView, MicroView)
