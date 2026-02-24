import { UserProfile } from '../context/AuthContext';

export interface ScheduledPost {
  id: string;
  content: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  authorPosition: string | null;
  scheduledDate: number; // timestamp
  type: 'birthday' | 'welcome' | 'manual';
  status: 'pending' | 'published' | 'cancelled';
  imageUrl?: string | null;
  documentUrl?: string | null;
  fileName?: string | null;
  storagePath?: string | null;
  createdAt: number;
  publishedAt?: number | null;
  metadata?: {
    birthdayUserId?: string;
    welcomeUserId?: string;
  };
}

/**
 * Verifica se hoje é aniversário do usuário
 */
export const isBirthdayToday = (birthday: string | null): boolean => {
  if (!birthday) return false;
  
  const today = new Date();
  const birthDate = new Date(birthday);
  
  return (
    birthDate.getDate() === today.getDate() &&
    birthDate.getMonth() === today.getMonth()
  );
};

/**
 * Gera conteúdo automático para post de aniversário
 */
export const generateBirthdayPostContent = (user: UserProfile): string => {
  const name = user.displayName || user.email?.split('@')[0] || 'Colaborador';
  
  return `🎉🎂 Feliz Aniversário, ${name}! 🎂🎉

Hoje é um dia especial! Toda a equipe da Tecnolog deseja um feliz aniversário repleto de alegrias, realizações e momentos inesquecíveis.

Que este novo ano de vida seja cheio de sucesso, saúde e felicidade!

Parabéns! 🎈🎊`;
};

/**
 * Gera conteúdo automático para post de boas-vindas
 */
export const generateWelcomePostContent = (user: UserProfile): string => {
  const name = user.displayName || user.email?.split('@')[0] || 'Novo Colaborador';
  const position = user.position || 'nossa equipe';
  
  return `👋 Bem-vindo(a) à Tecnolog, ${name}! 👋

É com grande alegria que damos as boas-vindas ao nosso novo(a) ${position}!

Estamos muito felizes em tê-lo(a) conosco e ansiosos para trabalhar juntos. Desejamos muito sucesso nesta nova jornada!

Seja muito bem-vindo(a) à família Tecnolog! 🚀`;
};

/**
 * Obtém o timestamp do início do dia
 */
export const getStartOfDay = (date: Date = new Date()): number => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
};

/**
 * Obtém o timestamp do fim do dia
 */
export const getEndOfDay = (date: Date = new Date()): number => {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
};

/**
 * Verifica se um post agendado deve ser publicado
 */
export const shouldPublishPost = (scheduledDate: number): boolean => {
  return scheduledDate <= Date.now();
};

/**
 * Formata data para exibição
 */
export const formatScheduledDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Obtém a URL da foto WebP ou fallback para original
 */
export const getOptimizedPhotoURL = (photoURL: string | null): string | null => {
  if (!photoURL) return null;
  
  // Se já é WebP, retorna direto
  if (photoURL.includes('.webp') || photoURL.includes('format=webp')) {
    return photoURL;
  }
  
  // Tenta adicionar parâmetro de formato WebP (funciona com Firebase Storage)
  if (photoURL.includes('firebasestorage.googleapis.com')) {
    const url = new URL(photoURL);
    url.searchParams.set('format', 'webp');
    return url.toString();
  }
  
  // Fallback para foto original
  return photoURL;
};
