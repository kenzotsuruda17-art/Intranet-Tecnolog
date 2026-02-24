// Hooks
export { useOrgChartData, useAdminActions } from './hooks';
export type { OrgChartUser, HierarchyLevel, TeamLevel } from './hooks';

// Componentes principais
export { OrgChartView } from './OrgChartView';
export { UserCard } from './UserCard';
export { MacroView } from './MacroView';
export { MicroView } from './MicroView';

// Componentes de administração
export { AdminSidebar } from './AdminSidebar';
export { AllocationModal } from './AllocationModal';
export { DeallocationModal } from './DeallocationModal';
export { AddUserButton } from './AddUserButton';
export { RemoveUserButton } from './RemoveUserButton';

// Componente de debug (temporário - remover após validação)
export { OrgChartDebug } from './OrgChartDebug';
