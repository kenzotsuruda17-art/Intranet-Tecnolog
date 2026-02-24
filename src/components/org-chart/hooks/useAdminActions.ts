import { useState, useCallback } from 'react';
import { doc, updateDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { showSuccess, showError } from '@/utils/toast';
import { useAuth } from '@/context/AuthContext';

interface UseAdminActionsReturn {
  // Estados
  isAllocating: boolean;
  allocationError: string | null;
  
  // Ações
  allocateUser: (userId: string, managerId: string, position?: string) => Promise<boolean>;
  deallocateUser: (userId: string, clearPosition?: boolean) => Promise<boolean>;
  reassignUser: (userId: string, newManagerId: string) => Promise<boolean>;
  updateUserPosition: (userId: string, position: string) => Promise<boolean>;
  resetAllHierarchies: () => Promise<boolean>;
  setAsInitialLeader: (userId: string, position: string) => Promise<boolean>;
}

/**
 * Hook para ações administrativas no organograma
 * Permite alocar, desalocar e realocar usuários na hierarquia
 */
export const useAdminActions = (): UseAdminActionsReturn => {
  const { userRole, updateAnyUserProfile } = useAuth();
  const [isAllocating, setIsAllocating] = useState(false);
  const [allocationError, setAllocationError] = useState<string | null>(null);

  /**
   * Verifica se o usuário atual é admin
   */
  const checkAdminPermission = (): boolean => {
    if (userRole !== 'admin') {
      showError('Apenas administradores podem realizar esta ação');
      setAllocationError('Permissão negada');
      return false;
    }
    return true;
  };

  /**
   * Aloca um usuário a um gestor
   * @param userId - ID do usuário a ser alocado
   * @param managerId - ID do gestor que receberá o usuário
   * @param orgLevel - Nível hierárquico (CEO, Diretor, Coordenador, etc.) APENAS para posicionamento
   */
  const allocateUser = useCallback(async (
    userId: string, 
    managerId: string,
    orgLevel?: string
  ): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    // Validações
    if (!userId || !managerId) {
      showError('IDs de usuário e gestor são obrigatórios');
      return false;
    }

    if (userId === managerId) {
      showError('Um usuário não pode ser gestor de si mesmo');
      return false;
    }

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log(`🔄 Alocando usuário ${userId} ao gestor ${managerId}${orgLevel ? ` (nível: ${orgLevel})` : ''}`);

      // REGRA DE OURO: NUNCA sobrescrever o campo position
      // Sempre usar orgLevel para hierarquia
      const updateData: any = {
        managerUid: managerId
      };
      
      // Se um nível hierárquico foi fornecido, salva no campo orgLevel
      // O campo position NUNCA é alterado aqui
      if (orgLevel) {
        updateData.orgLevel = orgLevel;
        console.log(`  ℹ️ Salvando nível hierárquico em orgLevel: "${orgLevel}"`);
        console.log(`  ✅ Campo position será PRESERVADO (não será alterado)`);
      }

      await updateAnyUserProfile(userId, updateData);

      showSuccess('Usuário alocado com sucesso!');
      console.log(`✅ Usuário ${userId} alocado ao gestor ${managerId} (cargo original preservado)`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao alocar usuário:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao alocar usuário: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole, updateAnyUserProfile]);

  /**
   * Remove a alocação de um usuário (remove o gestor)
   * @param userId - ID do usuário a ser desalocado
   * @param clearPosition - Se true, também limpa o campo position (para CEO)
   */
  const deallocateUser = useCallback(async (userId: string, clearPosition: boolean = false): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    if (!userId) {
      showError('ID do usuário é obrigatório');
      return false;
    }

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log(`🔄 Desalocando usuário ${userId}${clearPosition ? ' (limpando cargo)' : ''}`);

      // PASSO 1: Verificar se o usuário tem subordinados
      const usersRef = collection(db, 'userProfiles');
      const snapshot = await getDocs(usersRef);
      const subordinates = snapshot.docs.filter(doc => doc.data().managerUid === userId);

      if (subordinates.length > 0) {
        console.log(`⚠️ Usuário ${userId} tem ${subordinates.length} subordinados. Desvinculando...`);
        
        // Desvincular todos os subordinados (remove o managerUid e orgLevel deles)
        const unlinkPromises = subordinates.map(async (subDoc) => {
          const subRef = doc(db, 'userProfiles', subDoc.id);
          await updateDoc(subRef, {
            managerUid: null,
            orgLevel: null
          });
          console.log(`  ✅ Subordinado ${subDoc.data().displayName || subDoc.id} desvinculado`);
        });

        await Promise.all(unlinkPromises);
        console.log(`✅ Todos os ${subordinates.length} subordinados foram desvinculados`);
      }

      // PASSO 2: Remove o gestor E o orgLevel para garantir que o usuário saia da visão macro
      const updateData: any = {
        managerUid: null,
        orgLevel: null  // CRÍTICO: Limpa o orgLevel para remover da hierarquia
      };
      
      // Se for CEO ou líder inicial, também limpa o cargo
      if (clearPosition) {
        updateData.position = null;
      }

      await updateAnyUserProfile(userId, updateData);

      showSuccess(subordinates.length > 0 
        ? `Usuário desalocado e ${subordinates.length} subordinado(s) desvinculado(s)!`
        : 'Usuário desalocado com sucesso!');
      console.log(`✅ Usuário ${userId} desalocado (managerUid e orgLevel = null)`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao desalocar usuário:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao desalocar usuário: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole, updateAnyUserProfile]);

  /**
   * Realoca um usuário para um novo gestor
   * @param userId - ID do usuário a ser realocado
   * @param newManagerId - ID do novo gestor
   */
  const reassignUser = useCallback(async (
    userId: string, 
    newManagerId: string
  ): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    // Validações
    if (!userId || !newManagerId) {
      showError('IDs de usuário e novo gestor são obrigatórios');
      return false;
    }

    if (userId === newManagerId) {
      showError('Um usuário não pode ser gestor de si mesmo');
      return false;
    }

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log(`🔄 Realocando usuário ${userId} para o gestor ${newManagerId}`);

      // Atualiza o gestor
      await updateAnyUserProfile(userId, {
        managerUid: newManagerId
      });

      showSuccess('Usuário realocado com sucesso!');
      console.log(`✅ Usuário ${userId} realocado para o gestor ${newManagerId}`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao realocar usuário:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao realocar usuário: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole, updateAnyUserProfile]);

  /**
   * Atualiza apenas o cargo de um usuário (sem mexer na hierarquia)
   * @param userId - ID do usuário
   * @param position - Novo cargo
   */
  const updateUserPosition = useCallback(async (userId: string, position: string): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    if (!userId || !position) {
      showError('ID do usuário e cargo são obrigatórios');
      return false;
    }

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log(`🔄 Atualizando cargo do usuário ${userId} para ${position}`);

      // Atualiza apenas o campo position
      await updateAnyUserProfile(userId, {
        position: position
      });

      showSuccess('Cargo atualizado com sucesso!');
      console.log(`✅ Cargo do usuário ${userId} atualizado para ${position}`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao atualizar cargo:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao atualizar cargo: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole, updateAnyUserProfile]);

  /**
   * BOTÃO DE PÂNICO: Reseta todas as hierarquias
   * Define managerUid = null e orgLevel = null para TODOS os usuários
   * Útil para testes e reset completo do organograma
   */
  const resetAllHierarchies = useCallback(async (): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log('🚨 RESET: Iniciando reset de todas as hierarquias...');

      // Busca todos os usuários da coleção userProfiles
      const usersRef = collection(db, 'userProfiles');
      const snapshot = await getDocs(usersRef);

      console.log(`🚨 RESET: ${snapshot.size} usuários encontrados`);

      // Atualiza cada usuário para remover o gestor E o orgLevel
      const updatePromises = snapshot.docs.map(async (docSnapshot) => {
        const userRef = doc(db, 'userProfiles', docSnapshot.id);
        await updateDoc(userRef, {
          managerUid: null,
          orgLevel: null  // CRÍTICO: Também limpa o orgLevel
        });
        console.log(`  ✅ ${docSnapshot.data().displayName || docSnapshot.id}: managerUid = null, orgLevel = null`);
      });

      await Promise.all(updatePromises);

      showSuccess(`Reset completo! ${snapshot.size} usuários removidos do organograma.`);
      console.log(`🚨 RESET COMPLETO: ${snapshot.size} usuários agora estão sem gestor e sem orgLevel`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao resetar hierarquias:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao resetar hierarquias: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole]);

  /**
   * Define o primeiro líder do organograma (sem gestor)
   * Atualiza apenas o cargo, mantém managerUid = null
   * @param userId - ID do usuário a ser definido como líder
   * @param position - Cargo do líder (geralmente "CEO")
   */
  const setAsInitialLeader = useCallback(async (userId: string, position: string): Promise<boolean> => {
    if (!checkAdminPermission()) return false;

    if (!userId || !position) {
      showError('ID do usuário e cargo são obrigatórios');
      return false;
    }

    try {
      setIsAllocating(true);
      setAllocationError(null);

      console.log(`👑 Definindo ${userId} como líder inicial com cargo: ${position}`);

      // Atualiza apenas o position, mantém managerUid = null
      await updateAnyUserProfile(userId, {
        position: position,
        managerUid: null  // Explicitamente null (líder não tem gestor)
      });

      showSuccess(`Líder inicial definido com sucesso!`);
      console.log(`✅ ${userId} agora é ${position} (sem gestor)`);
      
      return true;
    } catch (err) {
      console.error('❌ Erro ao definir líder inicial:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setAllocationError(errorMessage);
      showError(`Falha ao definir líder inicial: ${errorMessage}`);
      return false;
    } finally {
      setIsAllocating(false);
    }
  }, [userRole, updateAnyUserProfile]);

  return {
    isAllocating,
    allocationError,
    allocateUser,
    deallocateUser,
    reassignUser,
    updateUserPosition,
    resetAllHierarchies,
    setAsInitialLeader
  };
};
