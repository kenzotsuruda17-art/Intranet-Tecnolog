/**
 * Tipos para o Sistema de Pastas da Biblioteca de Arquivos
 */

export interface CompanyFolder {
  id: string;
  name: string;
  parentId: string | null; // null = pasta raiz
  createdAt: number;
  createdBy: string;
  createdByName: string;
  order: number;
  isPrivate: boolean; // Indica se a pasta é privada
  authorizedUsers: string[]; // Array de UIDs com permissão de acesso
}

export interface CompanyFile {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  uploadedAt: number;
  fileType: string;
  uploadedByUid: string;
  uploadedByName: string;
  storagePath: string;
  folderId: string | null; // null = raiz
}

export interface FolderPath {
  id: string | null;
  name: string;
}
