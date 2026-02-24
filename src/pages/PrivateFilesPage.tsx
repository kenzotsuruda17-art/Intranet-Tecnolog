"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UploadCloud, FileText, Trash2, Download, Search, XCircle, FileWarning, Eye } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { safeFormatDate } from "../utils/dateUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"; // Import DialogFooter
import { Progress } from "@/components/ui/progress"; // Import Progress

interface PrivateFile {
  id: string;
  userId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  uploadedAt: number;
  fileType: string;
  storagePath: string; // NOVO: Caminho no Storage
}

const PrivateFilesPage = () => {
  const { currentUser, uploadPrivateFile, getPrivateFiles, getPrivateFileUrl, deletePrivateFile } = useAuth();
  const [files, setFiles] = useState<PrivateFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [fileToView, setFileToView] = useState<PrivateFile | null>(null);
  const [fileToViewUrl, setFileToViewUrl] = useState<string | null>(null); // SECURITY FIX: Temporary URL
  const [isConfirmDeleteDialogOpen, setIsConfirmDeleteDialogOpen] = useState(false); // NOVO: Estado para o diálogo de confirmação
  const [fileToDelete, setFileToDelete] = useState<PrivateFile | null>(null); // NOVO: Estado para o arquivo a ser excluído
  const [isDeleting, setIsDeleting] = useState(false); // NOVO: Estado para o loading da exclusão

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const fetchedFiles = await getPrivateFiles();
      setFiles(fetchedFiles);
    } catch (error) {
      showError("Erro ao carregar arquivos.");
      console.error("Erro ao buscar arquivos privados:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewFile(file);
    } else {
      setNewFile(null);
    }
  };

  const handleUploadFile = async () => {
    if (!newFile) {
      showError("Por favor, selecione um arquivo para upload.");
      return;
    }
    setUploadProgress(0); // Reset progress
    try {
      await uploadPrivateFile(newFile, (progress) => {
        setUploadProgress(progress);
      });
      setNewFile(null);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      fetchFiles();
    } catch (error: any) {
      // Error message is already shown by uploadPrivateFile
      setUploadProgress(0); // Reset progress on error
    }
  };

  // NOVO: Função para abrir o diálogo de confirmação de exclusão
  const handleDeleteClick = (file: PrivateFile) => {
    setFileToDelete(file);
    setIsConfirmDeleteDialogOpen(true);
  };

  // NOVO: Função para confirmar a exclusão
  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    console.log("handleConfirmDelete: Iniciando exclusão do arquivo:", fileToDelete.id, fileToDelete.fileName);
    setIsDeleting(true);
    try {
      await deletePrivateFile(fileToDelete.id); // MODIFICADO: Passa apenas fileId
      console.log("handleConfirmDelete: Exclusão concluída, atualizando lista...");
      showSuccess("Arquivo excluído com sucesso!");
      setIsConfirmDeleteDialogOpen(false);
      setFileToDelete(null);
      fetchFiles();
    } catch (error: any) {
      console.error("handleConfirmDelete: Erro na exclusão:", error);
      showError(`Erro ao excluir arquivo: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewFile = async (file: PrivateFile) => {
    setFileToView(file);
    setIsViewDialogOpen(true);
    // SECURITY FIX: Generate temporary URL for viewing
    try {
      const url = await getPrivateFileUrl(file.id);
      setFileToViewUrl(url);
    } catch (error) {
      showError("Erro ao carregar arquivo para visualização.");
      setFileToViewUrl(null);
    }
  };

  // SECURITY FIX: Download file using temporary signed URL
  const handleDownloadFile = async (file: PrivateFile) => {
    try {
      const url = await getPrivateFileUrl(file.id);
      window.open(url, '_blank');
    } catch (error) {
      showError("Erro ao baixar arquivo.");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const filteredFiles = files.filter(file =>
    file.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> Banco de Arquivos Privados
          </CardTitle>
          <CardDescription>Armazene seus arquivos pessoais de forma privada e segura.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/20 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-muted-foreground">Arraste arquivos aqui ou clique para selecionar</p>
              <p className="text-xs text-muted-foreground mt-1">Suporta: JPG, PNG, GIF, PDF, DOC, DOCX, XLS, XLSX (máx. 10MB)</p>
              <Input
                id="file-upload"
                type="file"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
              />
            </div>
            {newFile && (
              <div className="flex items-center justify-between p-3 border rounded-md bg-muted">
                <div className="flex items-center space-x-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{newFile.name}</span>
                  <span className="text-xs text-muted-foreground">({formatFileSize(newFile.size)})</span>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setNewFile(null)}>
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            )}
            {uploadProgress > 0 && uploadProgress < 100 && (
              <Progress value={uploadProgress} className="w-full h-2.5" />
            )}
            <Button onClick={handleUploadFile} disabled={!newFile || uploadProgress > 0} className="w-full">
              {uploadProgress > 0 ? `Enviando (${Math.round(uploadProgress)}%)` : "Fazer Upload"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" /> Buscar Arquivos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por nome de arquivo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> Seus Arquivos ({filteredFiles.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Carregando arquivos...</p>
          ) : filteredFiles.length === 0 ? (
            <p className="text-muted-foreground">Nenhum arquivo encontrado.</p>
          ) : (
            <div className="space-y-3">
              {filteredFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-3 border rounded-md bg-secondary">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">{file.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.fileSize)} • {safeFormatDate(file.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {(file.fileType.startsWith('image/') || file.fileType === 'application/pdf') && (
                      <Button variant="outline" size="icon" onClick={() => handleViewFile(file)}>
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">Visualizar</span>
                      </Button>
                    )}
                    <Button variant="outline" size="icon" onClick={() => handleDownloadFile(file)}>
                      <Download className="h-4 w-4" />
                      <span className="sr-only">Baixar</span>
                    </Button>
                    <Button variant="destructive" size="icon" onClick={() => handleDeleteClick(file)}> {/* MODIFICADO: Chama handleDeleteClick */}
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Excluir</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileWarning className="h-5 w-5" /> Sobre o Banco de Arquivos Privados
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <div>
            <h4 className="font-semibold text-foreground mb-1">Privacidade Total:</h4>
            <ul className="list-disc list-inside space-y-1 pl-4">
              <li>Apenas você tem acesso aos seus arquivos privados.</li>
              <li>Os arquivos não são compartilhados com outros usuários.</li>
              <li>Armazenamento seguro na nuvem.</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-foreground mb-1">Tipos de Arquivo:</h4>
            <ul className="list-disc list-inside space-y-1 pl-4">
              <li>Imagens: JPG, PNG, GIF</li>
              <li>Documentos: PDF, TXT, DOC, DOCX</li>
              <li>Planilhas: XLS, XLSX</li>
              <li>Tamanho máximo: 10MB por arquivo</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-foreground mb-1">Funcionalidades:</h4>
            <ul className="list-disc list-inside space-y-1 pl-4">
              <li>Busca por nome de arquivo</li>
              <li>Upload de novos arquivos</li>
              <li>Download e exclusão de arquivos</li>
              <li>Visualização de detalhes dos arquivos</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Dialog para Visualização de Arquivos */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{fileToView?.fileName}</DialogTitle>
            <DialogDescription>Visualização do arquivo.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-auto p-2 border rounded-md bg-muted">
            {fileToView && fileToViewUrl && fileToView.fileType.startsWith('image/') && (
              <img src={fileToViewUrl} alt={fileToView.fileName} className="max-w-full h-auto object-contain mx-auto" />
            )}
            {fileToView && fileToViewUrl && fileToView.fileType === 'application/pdf' && (
              <iframe src={fileToViewUrl} className="w-full h-full border-none" title={fileToView.fileName}></iframe>
            )}
            {fileToView && fileToViewUrl && !(fileToView.fileType.startsWith('image/') || fileToView.fileType === 'application/pdf') && (
              <div className="text-center p-8 text-muted-foreground">
                <FileWarning className="mx-auto h-12 w-12 mb-4" />
                <p>Este tipo de arquivo não pode ser visualizado diretamente. Por favor, faça o download.</p>
                <Button className="mt-4" onClick={() => handleDownloadFile(fileToView)}>
                  <Download className="h-4 w-4 mr-2" /> Baixar Arquivo
                </Button>
              </div>
            )}
            {fileToView && !fileToViewUrl && (
              <div className="text-center p-8 text-muted-foreground">
                <p>Carregando arquivo...</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* NOVO: Dialog de Confirmação de Exclusão */}
      <Dialog open={isConfirmDeleteDialogOpen} onOpenChange={setIsConfirmDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir o arquivo "<strong>{fileToDelete?.fileName}</strong>"? Esta ação é irreversível.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfirmDeleteDialogOpen(false)} disabled={isDeleting}>Cancelar</Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting}>
              {isDeleting ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrivateFilesPage;