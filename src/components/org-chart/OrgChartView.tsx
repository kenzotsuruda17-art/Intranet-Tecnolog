import React, { useState } from 'react';
import { Loader2, Shield } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MacroView } from './MacroView';
import { MicroView } from './MicroView';
import { AdminSidebar } from './AdminSidebar';
import { AllocationModal } from './AllocationModal';
import { DeallocationModal } from './DeallocationModal';
import { EditPositionModal } from './EditPositionModal';
import { useOrgChartData, useAdminActions, OrgChartUser } from './hooks';
import { useAuth } from '@/context/AuthContext';

/**
 * Componente principal do Organograma
 * Gerencia a transição entre visão macro e micro
 * Inclui modo administrativo com sidebar e alocação
 */
export const OrgChartView: React.FC = () => {
  const { userRole } = useAuth();
  const { macroUsers, unallocatedUsers, loading, error, getTeamMembers, refreshData } = useOrgChartData();
  const { allocateUser, deallocateUser, updateUserPosition, resetAllHierarchies, setAsInitialLeader, isAllocating } = useAdminActions();
  
  // Estados da visão
  const [selectedCoordinator, setSelectedCoordinator] = useState<OrgChartUser | null>(null);
  const [teamMembers, setTeamMembers] = useState<OrgChartUser[]>([]);
  
  // Estados do modo admin
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<OrgChartUser | null>(null);
  const [targetManager, setTargetManager] = useState<OrgChartUser | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Estados de desalocação
  const [userToRemove, setUserToRemove] = useState<OrgChartUser | null>(null);
  const [isDeallocationModalOpen, setIsDeallocationModalOpen] = useState(false);

  // Estados de edição de cargo
  const [userToEditPosition, setUserToEditPosition] = useState<OrgChartUser | null>(null);
  const [isEditPositionModalOpen, setIsEditPositionModalOpen] = useState(false);

  const isAdmin = userRole === 'admin';

  // Handler para exibir o time de um coordenador
  const handleShowTeam = (coordinator: OrgChartUser) => {
    const members = getTeamMembers(coordinator.uid);
    setTeamMembers(members);
    setSelectedCoordinator(coordinator);
    console.log(`📋 Exibindo time de ${coordinator.firstName} ${coordinator.lastName}: ${members.length} membros`);
  };

  // Handler para voltar à visão macro
  const handleCloseMicroView = () => {
    setSelectedCoordinator(null);
    setTeamMembers([]);
    console.log('🔙 Voltando para visão macro');
  };

  // Handler para selecionar usuário da sidebar
  const handleSelectUser = (user: OrgChartUser) => {
    if (selectedUser?.uid === user.uid) {
      setSelectedUser(null);
      console.log('❌ Usuário desmarcado');
    } else {
      setSelectedUser(user);
      console.log(`✅ Usuário selecionado: ${user.firstName} ${user.lastName}`);
    }
  };

  // Handler para clicar no botão "+" de um gestor
  const handleAddUserToManager = (manager: OrgChartUser) => {
    if (!selectedUser) {
      console.warn('⚠️ Nenhum usuário selecionado na sidebar');
      return;
    }
    
    setTargetManager(manager);
    setIsModalOpen(true);
    console.log(`🎯 Preparando alocação: ${selectedUser.firstName} → ${manager.firstName}`);
  };

  // Handler para confirmar alocação
  const handleConfirmAllocation = async (position: string) => {
    if (!selectedUser || !targetManager) return;

    console.log(`🔄 Alocando ${selectedUser.firstName} ${selectedUser.lastName} para ${targetManager.firstName} ${targetManager.lastName} como ${position}`);
    
    const success = await allocateUser(selectedUser.uid, targetManager.uid, position);
    
    if (success) {
      // Fecha modal e limpa seleções
      setIsModalOpen(false);
      setSelectedUser(null);
      setTargetManager(null);
      
      // Atualiza dados do organograma
      await refreshData();
      console.log('✅ Organograma atualizado após alocação');
    }
  };

  // Handler para cancelar alocação
  const handleCancelAllocation = () => {
    setIsModalOpen(false);
    setTargetManager(null);
    console.log('❌ Alocação cancelada');
  };

  // Handler para remover usuário (desalocar)
  const handleRemoveUser = (user: OrgChartUser) => {
    setUserToRemove(user);
    setIsDeallocationModalOpen(true);
    console.log(`🗑️ Preparando desalocação: ${user.firstName} ${user.lastName}`);
  };

  // Handler para confirmar desalocação
  const handleConfirmDeallocation = async () => {
    if (!userToRemove) return;

    const isCEO = !userToRemove.managerUid;
    console.log(`🔄 Desalocando ${userToRemove.firstName} ${userToRemove.lastName}${isCEO ? ' (CEO - limpando cargo)' : ''}`);
    
    const success = await deallocateUser(userToRemove.uid, isCEO);
    
    if (success) {
      // Fecha modal e limpa seleções
      setIsDeallocationModalOpen(false);
      setUserToRemove(null);
      
      // Atualiza dados do organograma
      await refreshData();
      console.log('✅ Organograma atualizado após desalocação');
    }
  };

  // Handler para cancelar desalocação
  const handleCancelDeallocation = () => {
    setIsDeallocationModalOpen(false);
    setUserToRemove(null);
    console.log('❌ Desalocação cancelada');
  };

  // Handler para editar cargo
  const handleEditPosition = (user: OrgChartUser) => {
    setUserToEditPosition(user);
    setIsEditPositionModalOpen(true);
    console.log(`✏️ Preparando edição de cargo: ${user.firstName} ${user.lastName}`);
  };

  // Handler para confirmar edição de cargo
  const handleConfirmEditPosition = async (position: string) => {
    if (!userToEditPosition) return;

    console.log(`🔄 Atualizando cargo de ${userToEditPosition.firstName} ${userToEditPosition.lastName} para ${position}`);
    
    const success = await updateUserPosition(userToEditPosition.uid, position);
    
    if (success) {
      // Fecha modal e limpa seleções
      setIsEditPositionModalOpen(false);
      setUserToEditPosition(null);
      
      // Atualiza dados do organograma
      await refreshData();
      console.log('✅ Organograma atualizado após edição de cargo');
    }
  };

  // Handler para cancelar edição de cargo
  const handleCancelEditPosition = () => {
    setIsEditPositionModalOpen(false);
    setUserToEditPosition(null);
    console.log('❌ Edição de cargo cancelada');
  };

  // Handler para resetar todas as hierarquias
  const handleResetAllHierarchies = async () => {
    console.log('🚨 RESET: Iniciando reset de todas as hierarquias...');
    
    const success = await resetAllHierarchies();
    
    if (success) {
      // Limpa seleções
      setSelectedUser(null);
      
      // Atualiza dados do organograma
      await refreshData();
      console.log('✅ Organograma atualizado após reset completo');
    }
  };

  // Handler para definir líder inicial (CEO)
  const handleSetAsInitialLeader = async (user: OrgChartUser) => {
    console.log(`👑 Definindo ${user.firstName} ${user.lastName} como líder inicial...`);
    
    const success = await setAsInitialLeader(user.uid, 'CEO');
    
    if (success) {
      // Limpa seleções
      setSelectedUser(null);
      
      // Atualiza dados do organograma
      await refreshData();
      console.log('✅ Organograma atualizado - primeiro líder definido!');
    }
  };

  // Handler para toggle do modo admin
  const handleToggleAdminMode = async () => {
    const newMode = !isAdminMode;
    setIsAdminMode(newMode);
    
    if (newMode) {
      setIsSidebarOpen(true);
      console.log('🔧 Modo Admin ATIVADO - Forçando refresh dos dados...');
      // FORÇA REFRESH: Busca dados atualizados do Firestore
      await refreshData();
      console.log('✅ Dados atualizados do Firestore');
    } else {
      setIsSidebarOpen(false);
      setSelectedUser(null);
      console.log('🔧 Modo Admin DESATIVADO');
    }
  };

  return (
    <div className="relative">
      {/* Botão de Modo Admin (sempre visível para admins) */}
      {isAdmin && (
        <div className="flex justify-end mb-4">
          <Button
            onClick={handleToggleAdminMode}
            variant={isAdminMode ? 'default' : 'outline'}
            className={isAdminMode ? 'bg-orange-600 hover:bg-orange-700' : ''}
            disabled={loading}
          >
            <Shield className="h-4 w-4 mr-2" />
            {isAdminMode ? 'Modo Admin Ativo' : 'Ativar Modo Admin'}
          </Button>
        </div>
      )}

      {/* Sidebar de Usuários Não Alocados (sempre disponível no modo admin) */}
      {isAdmin && isAdminMode && (
        <AdminSidebar
          unallocatedUsers={unallocatedUsers}
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          onSelectUser={handleSelectUser}
          selectedUserId={selectedUser?.uid || null}
          onResetAll={handleResetAllHierarchies}
          isResetting={isAllocating}
          totalUsersInOrg={macroUsers.length}
          onSetAsInitialLeader={handleSetAsInitialLeader}
        />
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Carregando organograma...</span>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">❌ {error}</p>
          </CardContent>
        </Card>
      )}

      {/* Empty state - apenas na área do gráfico */}
      {!loading && !error && macroUsers.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg mb-2">
                Nenhum usuário encontrado no organograma
              </p>
              {isAdmin && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {isAdminMode 
                    ? 'Use a sidebar para alocar o primeiro usuário (CEO)' 
                    : 'Ative o Modo Admin para começar a construir o organograma'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Visão Macro (renderizada apenas se houver usuários) */}
      {!loading && !error && macroUsers.length > 0 && (
        <div className="w-full flex flex-col items-center justify-center">
          <MacroView 
            users={macroUsers} 
            onShowTeam={handleShowTeam}
            isAdminMode={isAdminMode}
            onAddUserToManager={handleAddUserToManager}
            canAddUser={!!selectedUser}
            onRemoveUser={handleRemoveUser}
            onEditPosition={handleEditPosition}
          />
        </div>
      )}

      {/* Visão Micro (overlay quando um coordenador é selecionado) */}
      {selectedCoordinator && (
        <MicroView
          coordinator={selectedCoordinator}
          teamMembers={teamMembers}
          onClose={handleCloseMicroView}
          isAdminMode={isAdminMode}
          onRemoveUser={handleRemoveUser}
          onEditPosition={handleEditPosition}
        />
      )}

      {/* Modal de Confirmação de Alocação */}
      <AllocationModal
        isOpen={isModalOpen}
        manager={targetManager}
        selectedUser={selectedUser}
        isAllocating={isAllocating}
        onConfirm={handleConfirmAllocation}
        onCancel={handleCancelAllocation}
      />

      {/* Modal de Confirmação de Desalocação */}
      <DeallocationModal
        isOpen={isDeallocationModalOpen}
        user={userToRemove}
        isDeAllocating={isAllocating}
        onConfirm={handleConfirmDeallocation}
        onCancel={handleCancelDeallocation}
      />

      {/* Modal de Edição de Cargo */}
      <EditPositionModal
        isOpen={isEditPositionModalOpen}
        user={userToEditPosition}
        isUpdating={isAllocating}
        onConfirm={handleConfirmEditPosition}
        onCancel={handleCancelEditPosition}
      />
    </div>
  );
};
