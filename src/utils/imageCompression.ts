import imageCompression from 'browser-image-compression';

/**
 * Opções de compressão para fotos de perfil
 * - Resolução máxima: 400px (suficiente para cards do organograma)
 * - Qualidade: 0.8 (80%)
 * - Formato: WebP (melhor compressão)
 * - Proporção: 1:1 (quadrada)
 */
const COMPRESSION_OPTIONS = {
  maxSizeMB: 0.05, // 50KB
  maxWidthOrHeight: 400,
  useWebWorker: true,
  fileType: 'image/webp',
  initialQuality: 0.8,
};

/**
 * Comprime e otimiza uma imagem para upload
 * Converte para WebP, reduz resolução e mantém proporção quadrada
 * 
 * @param file - Arquivo de imagem original
 * @returns Promise com o arquivo comprimido
 */
export async function compressProfileImage(file: File): Promise<File> {
  try {
    console.log('🖼️ Iniciando compressão de imagem...');
    console.log(`  Tamanho original: ${(file.size / 1024).toFixed(2)} KB`);
    
    // Comprime a imagem
    const compressedFile = await imageCompression(file, COMPRESSION_OPTIONS);
    
    console.log(`  Tamanho comprimido: ${(compressedFile.size / 1024).toFixed(2)} KB`);
    console.log(`  Redução: ${(((file.size - compressedFile.size) / file.size) * 100).toFixed(1)}%`);
    
    // Cria um novo arquivo com nome apropriado
    const webpFile = new File(
      [compressedFile], 
      file.name.replace(/\.[^/.]+$/, '.webp'),
      { type: 'image/webp' }
    );
    
    return webpFile;
  } catch (error) {
    console.error('❌ Erro ao comprimir imagem:', error);
    throw new Error('Falha ao otimizar a imagem. Tente novamente.');
  }
}

/**
 * Valida se o arquivo é uma imagem válida
 * 
 * @param file - Arquivo para validar
 * @returns true se for uma imagem válida
 */
export function isValidImageFile(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  return validTypes.includes(file.type);
}

/**
 * Valida o tamanho máximo do arquivo (antes da compressão)
 * 
 * @param file - Arquivo para validar
 * @param maxSizeMB - Tamanho máximo em MB (padrão: 10MB)
 * @returns true se o arquivo estiver dentro do limite
 */
export function isValidImageSize(file: File, maxSizeMB: number = 10): boolean {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeBytes;
}

/**
 * Cria uma prévia da imagem em formato quadrado (1:1)
 * Útil para mostrar ao usuário como ficará no organograma
 * 
 * @param file - Arquivo de imagem
 * @returns Promise com a URL da prévia
 */
export async function createSquarePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Cria canvas quadrado
        const canvas = document.createElement('canvas');
        const size = Math.min(img.width, img.height);
        canvas.width = size;
        canvas.height = size;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao criar contexto do canvas'));
          return;
        }
        
        // Centraliza a imagem no canvas quadrado
        const offsetX = (img.width - size) / 2;
        const offsetY = (img.height - size) / 2;
        
        ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, size, size);
        
        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      
      img.onerror = () => reject(new Error('Falha ao carregar imagem'));
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}
