import React from 'react';
import { motion } from 'framer-motion';
import { X, Unlink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RemoveUserButtonProps {
  onClick: () => void;
}

/**
 * Botão "X" para remover/desalocar usuário
 * Visível apenas no modo admin
 */
export const RemoveUserButton: React.FC<RemoveUserButtonProps> = ({ onClick }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <Button
        onClick={onClick}
        size="icon"
        variant="destructive"
        className="w-10 h-10 rounded-full shadow-lg"
        title="Desalocar usuário (remover gestor)"
      >
        <Unlink className="h-4 w-4" />
      </Button>
    </motion.div>
  );
};
