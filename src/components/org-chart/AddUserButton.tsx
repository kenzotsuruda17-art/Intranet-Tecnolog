import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AddUserButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Botão "+" para adicionar usuário a um gestor
 * Visível apenas no modo admin
 */
export const AddUserButton: React.FC<AddUserButtonProps> = ({ 
  onClick, 
  disabled = false 
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <Button
        onClick={onClick}
        disabled={disabled}
        size="icon"
        className="w-10 h-10 rounded-full bg-orange-600 hover:bg-orange-700 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        title={disabled ? 'Selecione um usuário na sidebar primeiro' : 'Adicionar usuário a este gestor'}
      >
        <Plus className="h-5 w-5" />
      </Button>
    </motion.div>
  );
};
