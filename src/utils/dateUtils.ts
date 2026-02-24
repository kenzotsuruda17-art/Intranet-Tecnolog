import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Converte um valor de timestamp (number, Date, ou Firestore Timestamp) para um número válido
 */
export const normalizeTimestamp = (timestamp: any): number => {
  if (!timestamp) return Date.now();
  
  // Se já é um número válido
  if (typeof timestamp === 'number' && !isNaN(timestamp) && timestamp > 0) {
    return timestamp;
  }
  
  // Se é um objeto Date
  if (timestamp instanceof Date) {
    return timestamp.getTime();
  }
  
  // Se é um Firestore Timestamp
  if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
    return timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000;
  }
  
  // Se é um objeto com toDate() (Firestore Timestamp)
  if (timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate().getTime();
  }
  
  // Tenta converter para número
  const numTimestamp = Number(timestamp);
  if (!isNaN(numTimestamp) && numTimestamp > 0) {
    return numTimestamp;
  }
  
  // Fallback para data atual
  return Date.now();
};

/**
 * Formata um timestamp de forma segura
 */
export const safeFormatDate = (timestamp: any, formatString: string = "dd/MM/yyyy HH:mm"): string => {
  try {
    const normalizedTimestamp = normalizeTimestamp(timestamp);
    return format(new Date(normalizedTimestamp), formatString, { locale: ptBR });
  } catch (error) {
    console.warn("Erro ao formatar data:", error, "timestamp:", timestamp);
    return "Data inválida";
  }
};

/**
 * Formata distância de tempo de forma segura
 */
export const safeFormatDistanceToNow = (timestamp: any): string => {
  try {
    const normalizedTimestamp = normalizeTimestamp(timestamp);
    return formatDistanceToNow(new Date(normalizedTimestamp), { addSuffix: true, locale: ptBR });
  } catch (error) {
    console.warn("Erro ao formatar distância de tempo:", error, "timestamp:", timestamp);
    return "Data inválida";
  }
};