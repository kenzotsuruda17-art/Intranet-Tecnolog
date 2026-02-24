import React from 'react';
import { motion } from 'framer-motion';
import { Users, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OrgChartUser } from './hooks';
import { getInitials } from './utils';
import { AddUserButton } from './AddUserButton';
import { RemoveUserButton } from './RemoveUserButton';

interface UserCardProps {
  user: OrgChartUser;
  showTeamButton?: boolean;
  onShowTeam?: () => void;
  variant?: 'default' | 'compact';
  // Admin mode
  isAdminMode?: boolean;
  onAddUser?: () => void;
  canAddUser?: boolean;
  onRemoveUser?: () => void;
  onEditPosition?: () => void;
}

/**
 * Card individual de usuário no organograma
 * Exibe foto, nome (primeiro + último) e cargo REAL do Firestore
 * IMPORTANTE: Sempre exibe user.position (cargo real), NUNCA orgLevel
 */
export const UserCard: React.FC<UserCardProps> = ({ 
  user, 
  showTeamButton = false,
  onShowTeam,
  variant = 'default',
  isAdminMode = false,
  onAddUser,
  canAddUser = false,
  onRemoveUser,
  onEditPosition
}) => {
  const isCompact = variant === 'compact';

  // Handler para navegação ao perfil
  const handleCardClick = (e: React.MouseEvent) => {
    // Não navega se clicar em botões ou links internos
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    // Navega para o perfil do usuário
    window.location.href = `/users/${user.uid}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      onClick={handleCardClick}
      className={`
        bg-white dark:bg-gray-800 
        rounded-xl shadow-lg hover:shadow-xl 
        transition-all duration-300
        border border-gray-200 dark:border-gray-700
        ${isCompact ? 'p-3' : 'p-4'}
        hover:scale-105
        relative
        cursor-pointer
      `}
    >
      {/* Botão de Adicionar (Admin Mode) - Apenas para gestores */}
      {isAdminMode && onAddUser && (
        <div className="absolute -top-3 -right-3 z-10">
          <AddUserButton onClick={onAddUser} disabled={!canAddUser} />
        </div>
      )}

      {/* Botão de Remover (Admin Mode) - Aparece sempre no modo admin */}
      {isAdminMode && onRemoveUser && (
        <div className="absolute -top-3 -left-3 z-10">
          <RemoveUserButton onClick={onRemoveUser} />
        </div>
      )}

      <div className="flex flex-col items-center text-center space-y-3">
        {/* Foto do Usuário */}
        <div className={`relative ${isCompact ? 'w-16 h-16' : 'w-20 h-20'}`}>
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={`${user.firstName} ${user.lastName}`}
              className="w-full h-full rounded-full object-cover border-4 border-primary/20"
              crossOrigin="anonymous"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center border-4 border-primary/20">
              <span className={`${isCompact ? 'text-lg' : 'text-xl'} font-bold text-white`}>
                {getInitials(user.firstName, user.lastName)}
              </span>
            </div>
          )}
          
          {/* Badge de contagem de subordinados */}
          {user.reportCount > 0 && (
            <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center border-2 border-white dark:border-gray-800">
              {user.reportCount}
            </div>
          )}
        </div>

        {/* Nome do Usuário */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2">
            <h3 className={`${isCompact ? 'text-sm' : 'text-base'} font-bold text-gray-900 dark:text-white`}>
              {user.firstName} {user.lastName}
            </h3>
            {/* Botão de Editar Cargo (Admin Mode) */}
            {isAdminMode && onEditPosition && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditPosition();
                }}
                className="text-gray-400 hover:text-primary transition-colors"
                title="Editar cargo"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>
          {/* CARGO REAL DO FIRESTORE - NUNCA USAR orgLevel AQUI */}
          <p className={`${isCompact ? 'text-xs' : 'text-sm'} text-gray-600 dark:text-gray-400 font-medium`}>
            {user.position || 'Sem cargo'}
          </p>
        </div>

        {/* Botão Exibir Time (apenas para coordenadores com subordinados) */}
        {showTeamButton && user.reportCount > 0 && onShowTeam && (
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onShowTeam();
            }}
            size="sm"
            variant="default"
            className="w-full !bg-blue-600 hover:!bg-blue-700 dark:!bg-blue-400 dark:hover:!bg-blue-500 !text-white shadow-md"
          >
            <Users className="h-4 w-4 mr-2" />
            Exibir Time ({user.reportCount})
          </Button>
        )}
      </div>
    </motion.div>
  );
};
