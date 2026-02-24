/**
 * Utilitários para o organograma
 */

/**
 * Extrai primeiro e último nome de um nome completo
 * Regra: Sempre retorna primeiro e último, mesmo para nomes curtos
 * 
 * Exemplos:
 * - "João Silva" → { firstName: "João", lastName: "Silva" }
 * - "Maria" → { firstName: "Maria", lastName: "Maria" }
 * - "José da Silva Santos" → { firstName: "José", lastName: "Santos" }
 * - "" → { firstName: "Usuário", lastName: "Sem Nome" }
 */
export const extractFirstAndLastName = (fullName: string | null): { firstName: string; lastName: string } => {
  if (!fullName || fullName.trim() === '') {
    return { firstName: 'Usuário', lastName: 'Sem Nome' };
  }

  const nameParts = fullName.trim().split(/\s+/);
  
  if (nameParts.length === 1) {
    // Nome único: usa como primeiro e último
    return { firstName: nameParts[0], lastName: nameParts[0] };
  }
  
  // Primeiro e último nome
  return {
    firstName: nameParts[0],
    lastName: nameParts[nameParts.length - 1]
  };
};

/**
 * Determina se um cargo pertence à visão macro (CEO, Diretor, Coordenador)
 * Verifica tanto o campo position quanto orgLevel
 */
export const isMacroLevel = (position: string | null, orgLevel?: string | null): boolean => {
  // Verifica primeiro o orgLevel (campo específico para hierarquia)
  if (orgLevel) {
    const orgLevelLower = orgLevel.toLowerCase();
    const macroKeywords = [
      'ceo',
      'diretor',
      'diretora',
      'coordenador',
      'coordenadora',
      'presidente',
      'vice-presidente'
    ];
    
    if (macroKeywords.some(keyword => orgLevelLower.includes(keyword))) {
      return true;
    }
  }
  
  // Se não tem orgLevel, verifica o position
  if (!position) return false;
  
  const positionLower = position.toLowerCase();
  const macroKeywords = [
    'ceo',
    'diretor',
    'diretora',
    'coordenador',
    'coordenadora',
    'presidente',
    'vice-presidente'
  ];
  
  return macroKeywords.some(keyword => positionLower.includes(keyword));
};

/**
 * Formata o nome para exibição no card (Primeiro Último)
 */
export const formatDisplayName = (firstName: string, lastName: string): string => {
  return `${firstName} ${lastName}`;
};

/**
 * Gera iniciais a partir do primeiro e último nome
 */
export const getInitials = (firstName: string, lastName: string): string => {
  return `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase();
};

/**
 * Ranking de cargos para ordenação hierárquica na MicroView
 * Quanto MAIOR o peso, MAIS ALTO na hierarquia
 */
export const POSITION_RANK: Record<string, number> = {
  'supervisor': 600,
  'supervisora': 600,
  'analista': 500,
  'assistente': 400,
  'auxiliar': 300,
  'estagiário': 200,
  'estagiária': 200,
  'jovem aprendiz': 100,
};

/**
 * Obtém o peso hierárquico de um cargo
 * Retorna 0 se o cargo não estiver no ranking
 */
export const getPositionRank = (position: string | null): number => {
  if (!position) return 0;
  
  const positionLower = position.toLowerCase().trim();
  
  // Busca exata primeiro
  if (POSITION_RANK[positionLower]) {
    return POSITION_RANK[positionLower];
  }
  
  // Busca por palavra-chave contida no cargo
  for (const [key, rank] of Object.entries(POSITION_RANK)) {
    if (positionLower.includes(key)) {
      return rank;
    }
  }
  
  return 0; // Cargo não reconhecido
};

/**
 * Ordena usuários por hierarquia de cargo (maior para menor)
 * Supervisores aparecem primeiro, depois Analistas, etc.
 */
export const sortByPositionRank = <T extends { position: string | null }>(users: T[]): T[] => {
  return [...users].sort((a, b) => {
    const rankA = getPositionRank(a.position);
    const rankB = getPositionRank(b.position);
    
    // Ordena do maior para o menor (hierarquia descendente)
    return rankB - rankA;
  });
};

/**
 * Agrupa usuários por nível hierárquico E por cargo exato
 * Retorna um array de arrays, onde cada sub-array contém usuários do mesmo cargo
 * Pessoas com o mesmo cargo ficam juntas na mesma linha
 */
export const groupByPositionRank = <T extends { position: string | null }>(users: T[]): T[][] => {
  const sorted = sortByPositionRank(users);
  const groups: T[][] = [];
  
  // Agrupa por cargo exato (position normalizado)
  const positionGroups = new Map<string, T[]>();
  
  sorted.forEach(user => {
    const positionKey = (user.position || 'Sem Cargo').toLowerCase().trim();
    
    if (!positionGroups.has(positionKey)) {
      positionGroups.set(positionKey, []);
    }
    positionGroups.get(positionKey)!.push(user);
  });
  
  // Converte o Map em array de arrays, mantendo a ordem hierárquica
  positionGroups.forEach(group => {
    groups.push(group);
  });
  
  return groups;
};

/**
 * Agrupa usuários por departamento
 * Retorna um objeto onde a chave é o nome do departamento e o valor é o array de usuários
 */
export const groupByDepartment = <T extends { department?: string | null }>(users: T[]): Record<string, T[]> => {
  const groups: Record<string, T[]> = {};
  
  users.forEach(user => {
    const dept = user.department || 'Sem Departamento';
    if (!groups[dept]) {
      groups[dept] = [];
    }
    groups[dept].push(user);
  });
  
  return groups;
};

/**
 * Agrupa usuários primeiro por departamento, depois por hierarquia dentro de cada departamento
 * Retorna um array de objetos com departamento e grupos hierárquicos
 */
export const groupByDepartmentAndRank = <T extends { department?: string | null; position: string | null }>(
  users: T[]
): Array<{ department: string; hierarchyGroups: T[][] }> => {
  const departmentGroups = groupByDepartment(users);
  
  return Object.entries(departmentGroups).map(([department, deptUsers]) => ({
    department,
    hierarchyGroups: groupByPositionRank(deptUsers)
  }));
};

/**
 * Valida se um usuário pode ser alocado a um gestor
 * Previne loops hierárquicos
 */
export const canAllocateUser = (
  userId: string,
  managerId: string,
  allUsers: Array<{ uid: string; managerUid?: string | null }>
): { valid: boolean; reason?: string } => {
  // Não pode ser gestor de si mesmo
  if (userId === managerId) {
    return { valid: false, reason: 'Um usuário não pode ser gestor de si mesmo' };
  }

  // Verifica se o gestor existe
  const manager = allUsers.find(u => u.uid === managerId);
  if (!manager) {
    return { valid: false, reason: 'Gestor não encontrado' };
  }

  // Verifica se criaria um loop hierárquico
  // (o novo gestor não pode ser subordinado do usuário)
  const isDescendant = (potentialDescendant: string, ancestor: string): boolean => {
    const user = allUsers.find(u => u.uid === potentialDescendant);
    if (!user || !user.managerUid) return false;
    if (user.managerUid === ancestor) return true;
    return isDescendant(user.managerUid, ancestor);
  };

  if (isDescendant(managerId, userId)) {
    return { valid: false, reason: 'Isso criaria um loop hierárquico' };
  }

  return { valid: true };
};

// Testes unitários (comentados - descomentar para testar)
/*
console.log('=== Testes de Extração de Nomes ===');
console.log(extractFirstAndLastName('João Silva')); // { firstName: "João", lastName: "Silva" }
console.log(extractFirstAndLastName('Maria')); // { firstName: "Maria", lastName: "Maria" }
console.log(extractFirstAndLastName('José da Silva Santos')); // { firstName: "José", lastName: "Santos" }
console.log(extractFirstAndLastName('')); // { firstName: "Usuário", lastName: "Sem Nome" }
console.log(extractFirstAndLastName(null)); // { firstName: "Usuário", lastName: "Sem Nome" }

console.log('\n=== Testes de Nível Macro ===');
console.log(isMacroLevel('CEO')); // true
console.log(isMacroLevel('Diretor de TI')); // true
console.log(isMacroLevel('Coordenadora de RH')); // true
console.log(isMacroLevel('Analista')); // false
console.log(isMacroLevel(null)); // false

console.log('\n=== Testes de Iniciais ===');
console.log(getInitials('João', 'Silva')); // "JS"
console.log(getInitials('Maria', 'Santos')); // "MS"
*/
