import { useState, useEffect, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/context/AuthContext';
import { extractFirstAndLastName, isMacroLevel } from '../utils';

// Tipos específicos para o organograma
export interface OrgChartUser extends UserProfile {
  firstName: string;
  lastName: string;
  directReports: OrgChartUser[];
  reportCount: number;
  orgLevel?: string; // Nível hierárquico separado do cargo real
}

// Níveis hierárquicos para a visão macro
export type HierarchyLevel = 'CEO' | 'Diretor' | 'Coordenador';

// Níveis para a visão micro (drill-down)
export type TeamLevel = 'Supervisor' | 'Analista' | 'Assistente' | 'Auxiliar' | 'Estagiário' | 'Jovem Aprendiz';

interface UseOrgChartDataReturn {
  // Dados
  allUsers: OrgChartUser[];
  macroUsers: OrgChartUser[]; // CEO, Diretores, Coordenadores
  unallocatedUsers: OrgChartUser[]; // Usuários sem gestor
  
  // Estados
  loading: boolean;
  error: string | null;
  
  // Funções
  getTeamMembers: (managerId: string) => OrgChartUser[];
  getUserById: (uid: string) => OrgChartUser | undefined;
  refreshData: () => Promise<void>;
}

/**
 * Hook principal para gerenciar dados do organograma
 * Busca todos os usuários do Firebase e organiza hierarquicamente
 */
export const useOrgChartData = (): UseOrgChartDataReturn => {
  const [allUsers, setAllUsers] = useState<OrgChartUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Transforma UserProfile em OrgChartUser com dados processados
   */
  const transformUser = (user: UserProfile, allUsersData: UserProfile[]): OrgChartUser => {
    const { firstName, lastName } = extractFirstAndLastName(user.displayName);
    
    // Conta quantos usuários reportam diretamente a este
    const directReports = allUsersData.filter(u => u.managerUid === user.uid);
    
    // Log detalhado para debug
    if (isMacroLevel(user.position, user.orgLevel)) {
      console.log(`🎯 Usuário Macro: ${firstName} ${lastName} (${user.position}) - ${directReports.length} subordinados`);
    }
    
    return {
      ...user,
      firstName,
      lastName,
      directReports: [], // Será preenchido depois
      reportCount: directReports.length
    };
  };

  /**
   * Busca todos os usuários do Firebase
   */
  const fetchAllUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Organograma: Iniciando busca na coleção userProfiles...');

      // BUSCA SIMPLES: Sem filtros, sem where, sem limit
      const usersRef = collection(db, 'userProfiles');
      const snapshot = await getDocs(usersRef);

      console.log(`📊 Organograma: ${snapshot.size} documentos encontrados na coleção userProfiles`);

      const usersData: UserProfile[] = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log(`👤 Usuário encontrado: ${data.displayName || 'Sem nome'} - Cargo: ${data.position || 'Sem cargo'} - Manager: ${data.managerUid || 'null'} - UID: ${doc.id}`);
        return {
          uid: doc.id,
          ...data
        } as UserProfile;
      });

      // Transforma todos os usuários
      const transformedUsers = usersData.map(user => transformUser(user, usersData));

      // DEBUG TOTAL: Mostra lista bruta
      console.log('🔍 LISTA BRUTA (allUsers):', transformedUsers);
      console.log('🔍 TOTAL DE USUÁRIOS:', transformedUsers.length);
      console.log('🔍 UIDs:', transformedUsers.map(u => u.uid));

      // Constrói a hierarquia (adiciona directReports)
      const usersMap = new Map(transformedUsers.map(u => [u.uid, u]));
      
      transformedUsers.forEach(user => {
        if (user.managerUid) {
          const manager = usersMap.get(user.managerUid);
          if (manager) {
            manager.directReports.push(user);
          }
        }
      });

      setAllUsers(transformedUsers);
      console.log(`✅ Organograma: ${transformedUsers.length} usuários carregados e processados`);
      console.log(`📋 Visão Macro: ${transformedUsers.filter(u => isMacroLevel(u.position, u.orgLevel)).length} usuários (CEO/Diretores/Coordenadores)`);
      
      // Log detalhado dos usuários não alocados
      const unallocated = transformedUsers.filter(u => !u.managerUid || u.managerUid === '' || u.managerUid === null);
      console.log(`⚠️ Não Alocados (sem gestor): ${unallocated.length} usuários`);
      
      if (unallocated.length > 0) {
        console.log('📝 Lista de usuários não alocados:');
        unallocated.forEach(u => {
          console.log(`  - ${u.firstName} ${u.lastName} (${u.position || 'Sem cargo'}) - Role: ${u.role || 'N/A'} - UID: ${u.uid}`);
        });
      }
    } catch (err) {
      console.error('❌ Erro ao buscar usuários:', err);
      setError('Falha ao carregar dados do organograma');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Busca membros do time de um coordenador específico
   */
  const getTeamMembers = useCallback((managerId: string): OrgChartUser[] => {
    return allUsers.filter(user => user.managerUid === managerId);
  }, [allUsers]);

  /**
   * Busca um usuário específico por ID
   */
  const getUserById = useCallback((uid: string): OrgChartUser | undefined => {
    return allUsers.find(user => user.uid === uid);
  }, [allUsers]);

  /**
   * Força atualização dos dados
   */
  const refreshData = useCallback(async () => {
    await fetchAllUsers();
  }, [fetchAllUsers]);

  // Carrega dados na montagem do componente
  useEffect(() => {
    fetchAllUsers();
  }, [fetchAllUsers]);

  // Calcula usuários da visão macro (CEO, Diretores, Coordenadores)
  const macroUsers = allUsers.filter(user => isMacroLevel(user.position, user.orgLevel));

  // Calcula usuários não alocados (sem gestor E não estão no organograma)
  // CRITÉRIO: managerUid deve ser null/undefined/vazio E não deve estar na visão macro
  const unallocatedUsers = allUsers.filter(user => {
    const hasNoManager = !user.managerUid || user.managerUid === '' || user.managerUid === null;
    const isInOrgChart = isMacroLevel(user.position, user.orgLevel); // Está no organograma como CEO/Diretor/Coordenador
    
    // Usuário só aparece na sidebar se NÃO tem gestor E NÃO está no organograma
    const shouldShow = hasNoManager && !isInOrgChart;
    
    // Log detalhado de cada usuário
    console.log(`🔍 Verificando ${user.firstName} ${user.lastName}:`, {
      uid: user.uid,
      position: user.position || 'Sem cargo',
      managerUid: user.managerUid || 'null',
      hasNoManager: hasNoManager,
      isInOrgChart: isInOrgChart,
      incluirNaSidebar: shouldShow ? '✅ SIM' : '❌ NÃO'
    });
    
    return shouldShow;
  });

  console.log('🔍 DEBUG FINAL - unallocatedUsers:', unallocatedUsers.length, unallocatedUsers.map(u => `${u.firstName} ${u.lastName} (${u.position || 'Sem cargo'}) - UID: ${u.uid}`));

  return {
    allUsers,
    macroUsers,
    unallocatedUsers,
    loading,
    error,
    getTeamMembers,
    getUserById,
    refreshData
  };
};
