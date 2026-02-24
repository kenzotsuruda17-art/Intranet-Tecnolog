import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserPlus, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { OrgChartUser } from './hooks';
import { getInitials } from './utils';

interface AllocationModalProps {
  isOpen: boolean;
  manager: OrgChartUser | null;
  selectedUser: OrgChartUser | null;
  isAllocating: boolean;
  onConfirm: (position: string) => void;
  onCancel: () => void;
}

// Lista de cargos disponíveis
const AVAILABLE_POSITIONS = [
  'Diretor(a)',
  'CEO',
  'Coordenador(a)',
  'Supervisor(a)',
  'Analista',
  'Assistente',
  'Auxiliar',
  'Estagiário(a)',
  'Jovem Aprendiz'
];

/**
 * Modal de confirmação de alocação
 * Exibe o gestor e o usuário a ser alocado
 * Permite selecionar o cargo do usuário
 */
export const AllocationModal: React.FC<AllocationModalProps> = ({
  isOpen,
  manager,
  selectedUser,
  isAllocating,
  onConfirm,
  onCancel
}) => {
  const [selectedPosition, setSelectedPosition] = useState<string>(
    selectedUser?.position || 'Analista'
  );

  if (!isOpen || !manager || !selectedUser) return null;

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
          <div className="bg-gradient-to-r from-orange-600 to-red-600 text-white p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <UserPlus className="h-6 w-6" />
                <h3 className="text-xl font-bold">Confirmar Alocação</h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onCancel}
                disabled={isAllocating}
                className="text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm opacity-90">
              Você está prestes a alocar um usuário a um gestor
            </p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Usuário a ser alocado */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                Usuário
              </p>
              <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                {selectedUser.photoURL ? (
                  <img
                    src={selectedUser.photoURL}
                    alt={selectedUser.displayName || ''}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-600 to-red-600 flex items-center justify-center">
                    <span className="text-base font-bold text-white">
                      {getInitials(selectedUser.firstName, selectedUser.lastName)}
                    </span>
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {selectedUser.firstName} {selectedUser.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedUser.position || 'Sem cargo'}
                  </p>
                </div>
              </div>
            </div>

            {/* Seletor de Nível Hierárquico */}
            <div>
              <Label htmlFor="position" className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2 block">
                Nível Hierárquico (para posicionamento)
              </Label>
              <Select
                value={selectedPosition}
                onValueChange={setSelectedPosition}
                disabled={isAllocating}
              >
                <SelectTrigger id="position" className="w-full">
                  <SelectValue placeholder="Selecione o nível" />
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
                Usado apenas para posicionamento no organograma. O cargo real do usuário será preservado.
              </p>
            </div>

            {/* Seta */}
            <div className="flex justify-center">
              <div className="text-gray-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </div>
            </div>

            {/* Gestor */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                Será alocado para
              </p>
              <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border-2 border-blue-600">
                {manager.photoURL ? (
                  <img
                    src={manager.photoURL}
                    alt={manager.displayName || ''}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
                    <span className="text-base font-bold text-white">
                      {getInitials(manager.firstName, manager.lastName)}
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {manager.firstName} {manager.lastName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {manager.position}
                  </p>
                </div>
              </div>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200 space-y-1">
                <p className="font-semibold">Esta ação irá atualizar no Firestore:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li><code className="font-mono bg-yellow-100 dark:bg-yellow-900 px-1 rounded">managerUid</code> = {manager.uid.substring(0, 8)}...</li>
                  <li>Cargo original preservado: <strong>{selectedUser.position || 'Sem cargo'}</strong></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isAllocating}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isAllocating || !selectedPosition}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isAllocating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Alocando...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Confirmar Alocação
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
