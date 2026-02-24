import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Edit, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { OrgChartUser } from './hooks';
import { getInitials } from './utils';

interface EditPositionModalProps {
  isOpen: boolean;
  user: OrgChartUser | null;
  isUpdating: boolean;
  onConfirm: (position: string) => void;
  onCancel: () => void;
}

// Lista de cargos disponíveis
const AVAILABLE_POSITIONS = [
  'CEO',
  'Diretor(a)',
  'Coordenador(a)',
  'Supervisor(a)',
  'Analista',
  'Assistente',
  'Auxiliar',
  'Estagiário(a)',
  'Jovem Aprendiz'
];

/**
 * Modal de edição de cargo
 * Permite alterar apenas o cargo do usuário sem mexer na hierarquia
 */
export const EditPositionModal: React.FC<EditPositionModalProps> = ({
  isOpen,
  user,
  isUpdating,
  onConfirm,
  onCancel
}) => {
  const [selectedPosition, setSelectedPosition] = useState<string>(
    user?.position || ''
  );

  // Atualiza o cargo selecionado quando o usuário muda
  React.useEffect(() => {
    if (user?.position) {
      setSelectedPosition(user.position);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleConfirm = () => {
    if (!selectedPosition) {
      return;
    }
    onConfirm(selectedPosition);
  };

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
          <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Edit className="h-6 w-6" />
                <h3 className="text-xl font-bold">Editar Cargo</h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onCancel}
                disabled={isUpdating}
                className="text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm opacity-90">
              Altere o cargo do usuário sem modificar a hierarquia
            </p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Usuário */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                Usuário
              </p>
              <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || ''}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
                    <span className="text-base font-bold text-white">
                      {getInitials(user.firstName, user.lastName)}
                    </span>
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Cargo atual: {user.position || 'Sem cargo'}
                  </p>
                </div>
              </div>
            </div>

            {/* Seletor de Cargo */}
            <div>
              <Label htmlFor="position" className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2 block">
                Novo Cargo
              </Label>
              <Select
                value={selectedPosition}
                onValueChange={setSelectedPosition}
                disabled={isUpdating}
              >
                <SelectTrigger id="position" className="w-full">
                  <SelectValue placeholder="Selecione o cargo" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_POSITIONS.map((position) => (
                    <SelectItem key={position} value={position}>
                      {position}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Este cargo será atualizado no Firestore
              </p>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                <p className="font-semibold">Esta ação irá:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Atualizar apenas o campo <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 rounded">position</code></li>
                  <li>Manter a hierarquia atual (gestor não será alterado)</li>
                  <li>Atualizar a exibição no organograma</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isUpdating}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isUpdating || !selectedPosition || selectedPosition === user.position}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Atualizando...
                </>
              ) : (
                <>
                  <Edit className="h-4 w-4 mr-2" />
                  Confirmar Alteração
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
