import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Unlink, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OrgChartUser } from './hooks';
import { getInitials } from './utils';

interface DeallocationModalProps {
  isOpen: boolean;
  user: OrgChartUser | null;
  isDeAllocating: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal de confirmação de desalocação
 * Exibe o usuário que terá o gestor removido
 * Se for CEO (sem gestor), também limpa o campo position
 */
export const DeallocationModal: React.FC<DeallocationModalProps> = ({
  isOpen,
  user,
  isDeAllocating,
  onConfirm,
  onCancel
}) => {
  if (!isOpen || !user) return null;

  const isCEO = !user.managerUid;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onCancel}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Unlink className="h-6 w-6" />
                <h3 className="text-xl font-bold">Confirmar Desalocação</h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onCancel}
                disabled={isDeAllocating}
                className="text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm opacity-90">
              Você está prestes a remover o gestor deste usuário
            </p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Usuário a ser desalocado */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                Usuário
              </p>
              <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border-2 border-red-600">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || ''}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center">
                    <span className="text-base font-bold text-white">
                      {getInitials(user.firstName, user.lastName)}
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {user.position || 'Sem cargo'}
                  </p>
                </div>
              </div>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200 space-y-1">
                <p className="font-semibold">Esta ação irá:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Definir <code className="font-mono bg-yellow-100 dark:bg-yellow-900 px-1 rounded">managerUid = null</code> no Firestore</li>
                  {isCEO && (
                    <li>Limpar o campo <code className="font-mono bg-yellow-100 dark:bg-yellow-900 px-1 rounded">position</code> (CEO sem gestor)</li>
                  )}
                  <li>Mover o usuário para a lista de pendentes</li>
                  <li>Remover da hierarquia atual</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isDeAllocating}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isDeAllocating}
              variant="destructive"
              className="flex-1"
            >
              {isDeAllocating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Desalocando...
                </>
              ) : (
                <>
                  <Unlink className="h-4 w-4 mr-2" />
                  Confirmar Desalocação
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
