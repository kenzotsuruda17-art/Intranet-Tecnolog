import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, ChevronLeft, ChevronRight, Search, AlertCircle, RotateCcw, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OrgChartUser } from './hooks';
import { getInitials } from './utils';

interface AdminSidebarProps {
  unallocatedUsers: OrgChartUser[];
  isOpen: boolean;
  onToggle: () => void;
  onSelectUser: (user: OrgChartUser) => void;
  selectedUserId: string | null;
  onResetAll?: () => void;
  isResetting?: boolean;
  totalUsersInOrg?: number;
  onSetAsInitialLeader?: (user: OrgChartUser) => void;
}

/**
 * Sidebar administrativa com lista de usuários não alocados
 * Visível apenas para admins
 */
export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  unallocatedUsers,
  isOpen,
  onToggle,
  onSelectUser,
  selectedUserId,
  onResetAll,
  isResetting = false,
  totalUsersInOrg = 0,
  onSetAsInitialLeader
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Handler para o botão de reset
  const handleResetClick = () => {
    if (window.confirm('⚠️ ATENÇÃO: Isso removerá TODOS os usuários do organograma (define managerUid = null para todos).\n\nTodos voltarão para a lista de pendentes.\n\nConfirmar?')) {
      onResetAll?.();
    }
  };

  // Verifica se o organograma está vazio
  const isOrgEmpty = totalUsersInOrg === 0;
  const selectedUser = unallocatedUsers.find(u => u.uid === selectedUserId);

  // Filtra usuários pela busca
  const filteredUsers = unallocatedUsers.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      user.displayName?.toLowerCase().includes(searchLower) ||
      user.position?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower)
    );
  });

  return (
    <>
      {/* Toggle Button (sempre visível) */}
      <motion.div
        initial={{ x: -100 }}
        animate={{ x: 0 }}
        className="fixed left-4 top-24 z-40"
      >
        <Button
          onClick={onToggle}
          size="icon"
          className="bg-orange-600 hover:bg-orange-700 text-white shadow-lg rounded-full w-12 h-12"
          title={isOpen ? 'Fechar sidebar' : 'Abrir sidebar de pendentes'}
        >
          {isOpen ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <ChevronRight className="h-5 w-5" />
          )}
        </Button>
        {!isOpen && unallocatedUsers.length > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center border-2 border-white">
            {unallocatedUsers.length}
          </div>
        )}
      </motion.div>

      {/* Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop (mobile) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/20 z-30 lg:hidden"
              onClick={onToggle}
            />

            {/* Sidebar Content */}
            <motion.div
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 bottom-0 w-80 bg-white dark:bg-gray-800 shadow-2xl z-40 flex flex-col border-r border-gray-200 dark:border-gray-700"
            >
              {/* Header */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-orange-600 to-red-600 text-white">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    <h3 className="font-bold text-lg">Usuários Pendentes</h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggle}
                    className="text-white hover:bg-white/20"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                </div>
                <p className="text-sm opacity-90">
                  {unallocatedUsers.length} {unallocatedUsers.length === 1 ? 'usuário' : 'usuários'} sem gestor
                </p>
                
                {/* Botão de Pânico - Reset */}
                {onResetAll && (
                  <div className="mt-3">
                    <Button
                      onClick={handleResetClick}
                      disabled={isResetting}
                      variant="destructive"
                      size="sm"
                      className="w-full bg-red-700 hover:bg-red-800 text-white"
                    >
                      {isResetting ? (
                        <>
                          <RotateCcw className="h-4 w-4 mr-2 animate-spin" />
                          Resetando...
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Resetar Todos os Gestores
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              {/* Search */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Buscar usuário..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* User List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {/* Botão Especial: Definir como Líder Inicial (quando organograma vazio) */}
                {isOrgEmpty && selectedUser && onSetAsInitialLeader && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mb-4 p-4 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg"
                  >
                    <div className="text-white text-center space-y-3">
                      <Crown className="h-8 w-8 mx-auto" />
                      <p className="text-sm font-semibold">
                        Organograma vazio! Defina o primeiro líder:
                      </p>
                      <p className="text-xs opacity-90">
                        {selectedUser.firstName} {selectedUser.lastName}
                      </p>
                      <Button
                        onClick={() => onSetAsInitialLeader(selectedUser)}
                        className="w-full bg-white text-purple-600 hover:bg-gray-100 font-bold"
                      >
                        <Crown className="h-4 w-4 mr-2" />
                        Definir como Líder Inicial (CEO)
                      </Button>
                    </div>
                  </motion.div>
                )}

                {filteredUsers.length === 0 ? (
                  <div className="text-center py-8">
                    {searchTerm ? (
                      <p className="text-gray-500 dark:text-gray-400 text-sm">
                        Nenhum usuário encontrado
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <AlertCircle className="h-12 w-12 mx-auto text-green-600" />
                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                          Todos os usuários estão alocados!
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  filteredUsers.map((user, index) => (
                    <motion.div
                      key={user.uid}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => onSelectUser(user)}
                      className={`
                        p-3 rounded-lg border-2 cursor-pointer transition-all
                        ${selectedUserId === user.uid
                          ? 'border-orange-600 bg-orange-50 dark:bg-orange-950/30'
                          : 'border-gray-200 dark:border-gray-700 hover:border-orange-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        {/* Foto ou Iniciais */}
                        {user.photoURL ? (
                          <img
                            src={user.photoURL}
                            alt={user.displayName || ''}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-600 to-red-600 flex items-center justify-center">
                            <span className="text-sm font-bold text-white">
                              {getInitials(user.firstName, user.lastName)}
                            </span>
                          </div>
                        )}

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                            {user.position || 'Sem cargo'}
                          </p>
                        </div>

                        {/* Selected Indicator */}
                        {selectedUserId === user.uid && (
                          <div className="w-2 h-2 rounded-full bg-orange-600 animate-pulse" />
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <p>
                    Clique em um usuário para selecioná-lo, depois clique no botão "+" de um gestor para alocá-lo.
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
