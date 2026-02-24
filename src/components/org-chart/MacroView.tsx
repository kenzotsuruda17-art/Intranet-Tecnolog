import React from 'react';
import { motion } from 'framer-motion';
import { UserCard } from './UserCard';
import { OrgChartUser } from './hooks';

interface MacroViewProps {
  users: OrgChartUser[];
  onShowTeam: (user: OrgChartUser) => void;
  // Admin mode
  isAdminMode?: boolean;
  onAddUserToManager?: (manager: OrgChartUser) => void;
  canAddUser?: boolean;
  onRemoveUser?: (user: OrgChartUser) => void;
  onEditPosition?: (user: OrgChartUser) => void;
}

/**
 * Visão Macro do Organograma
 * Exibe CEO no topo, Diretores no meio, Coordenadores embaixo
 * Com linhas de conexão hierárquica
 * 
 * IMPORTANTE: Usa orgLevel para POSICIONAMENTO, mas exibe position real no card
 */
export const MacroView: React.FC<MacroViewProps> = ({ 
  users, 
  onShowTeam,
  isAdminMode = false,
  onAddUserToManager,
  canAddUser = false,
  onRemoveUser,
  onEditPosition
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [startPos, setStartPos] = React.useState({ x: 0, y: 0 });
  const [scrollPos, setScrollPos] = React.useState({ x: 0, y: 0 });

  // Handler para iniciar o drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    setIsDragging(true);
    setStartPos({
      x: e.clientX,
      y: e.clientY
    });
    setScrollPos({
      x: containerRef.current.scrollLeft,
      y: containerRef.current.scrollTop
    });
  };

  // Handler para arrastar
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    
    const dx = e.clientX - startPos.x;
    const dy = e.clientY - startPos.y;
    
    containerRef.current.scrollLeft = scrollPos.x - dx;
    containerRef.current.scrollTop = scrollPos.y - dy;
  };

  // Handler para soltar
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handler para sair do container
  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  // Separa usuários por nível hierárquico
  // Verifica PRIMEIRO o orgLevel (se existir), depois o position
  const ceos = users.filter(u => {
    const levelToCheck = u.orgLevel || u.position || '';
    const level = levelToCheck.toLowerCase();
    return level.includes('ceo') || level.includes('presidente');
  });
  
  const directors = users.filter(u => {
    const levelToCheck = u.orgLevel || u.position || '';
    const level = levelToCheck.toLowerCase();
    return (level.includes('diretor') || level.includes('diretora')) &&
           !level.includes('vice');
  });
  
  const coordinators = users.filter(u => {
    const levelToCheck = u.orgLevel || u.position || '';
    const level = levelToCheck.toLowerCase();
    return level.includes('coordenador') || level.includes('coordenadora');
  });

  return (
    <div 
      ref={containerRef}
      className="w-full h-full overflow-auto"
      style={{ 
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none'
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      data-view="macro"
    >
      <div className="inline-block min-w-full py-8 px-4">
        <div className="flex flex-col items-center space-y-4" style={{ minWidth: 'max-content' }}>
          {/* CEO Level */}
        {ceos.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center w-full space-y-4"
          >
            <div className="flex justify-center items-start w-full gap-8">
              {ceos.map(ceo => (
                <div key={ceo.uid} className="w-64">
                  <UserCard 
                    user={ceo}
                    isAdminMode={isAdminMode}
                    onAddUser={() => onAddUserToManager?.(ceo)}
                    canAddUser={canAddUser}
                    onRemoveUser={() => onRemoveUser?.(ceo)}
                    onEditPosition={() => onEditPosition?.(ceo)}
                  />
                </div>
              ))}
            </div>
            {/* Conector vertical centralizado */}
            {directors.length > 0 && (
              <div className="w-[3px] h-8 bg-blue-600 dark:bg-blue-500 mx-auto" />
            )}
          </motion.div>
        )}

        {/* Directors Level */}
        {directors.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col items-center w-full space-y-4"
          >
            {/* Container flex justify-center com gap para espaçamento */}
            <div className="flex justify-center items-start w-full gap-8">
              {directors.map((director, index) => {
                const isFirst = index === 0;
                const isLast = index === directors.length - 1;
                const isSingle = directors.length === 1;
                
                return (
                  <div key={director.uid} className="flex flex-col items-center">
                    {/* Wrapper de Conector */}
                    {!isSingle && (
                      <div className="relative w-full h-8">
                        {/* Linha Vertical (Subida) */}
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[3px] h-full bg-blue-600 dark:bg-blue-500" />
                        {/* Segmento Horizontal (Viga) */}
                        {isFirst && (
                          <div className="absolute top-0 left-1/2 w-1/2 h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                        {isLast && (
                          <div className="absolute top-0 left-0 w-1/2 h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                        {!isFirst && !isLast && (
                          <div className="absolute top-0 left-0 w-full h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                      </div>
                    )}
                    {/* Card */}
                    <div className="w-64">
                      <UserCard 
                        user={director}
                        isAdminMode={isAdminMode}
                        onAddUser={() => onAddUserToManager?.(director)}
                        canAddUser={canAddUser}
                        onRemoveUser={() => onRemoveUser?.(director)}
                        onEditPosition={() => onEditPosition?.(director)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Conector vertical centralizado para próximo nível */}
            {coordinators.length > 0 && (
              <div className="w-[3px] h-8 bg-blue-600 dark:bg-blue-500 mx-auto" />
            )}
          </motion.div>
        )}

        {/* Coordinators Level */}
        {coordinators.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-col items-center w-full space-y-4"
          >
            {/* Linha horizontal superior conectando todos os coordenadores */}
            {coordinators.length > 1 && (
              <div className="relative w-full h-8 flex justify-center">
                <div 
                  className="relative flex justify-between items-start"
                  style={{ width: `${coordinators.length * 288 - 32}px` }}
                >
                  {coordinators.map((_, index) => {
                    const isFirst = index === 0;
                    const isLast = index === coordinators.length - 1;
                    
                    return (
                      <div key={index} className="relative" style={{ width: '256px' }}>
                        {/* Linha vertical descendo */}
                        <div className="absolute left-1/2 -translate-x-1/2 w-[3px] h-8 bg-blue-600 dark:bg-blue-500" />
                        {/* Segmento horizontal */}
                        {isFirst && (
                          <div className="absolute top-0 left-1/2 w-[calc(50%+144px)] h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                        {isLast && (
                          <div className="absolute top-0 right-1/2 w-[calc(50%+144px)] h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                        {!isFirst && !isLast && (
                          <div className="absolute top-0 left-0 w-full h-[3px] bg-blue-600 dark:bg-blue-500" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Cards dos coordenadores em linha horizontal - sem quebra */}
            <div className="flex justify-center items-start gap-8" style={{ minWidth: 'max-content' }}>
              {coordinators.map((coordinator) => (
                <div key={coordinator.uid} className="flex flex-col items-center flex-shrink-0">
                  <div className="w-64">
                    <UserCard 
                      user={coordinator}
                      showTeamButton={true}
                      onShowTeam={() => onShowTeam(coordinator)}
                      isAdminMode={isAdminMode}
                      onAddUser={() => onAddUserToManager?.(coordinator)}
                      canAddUser={canAddUser}
                      onRemoveUser={() => onRemoveUser?.(coordinator)}
                      onEditPosition={() => onEditPosition?.(coordinator)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Mensagem se não houver usuários */}
        {ceos.length === 0 && directors.length === 0 && coordinators.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">
              Nenhum usuário encontrado na visão macro
            </p>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
