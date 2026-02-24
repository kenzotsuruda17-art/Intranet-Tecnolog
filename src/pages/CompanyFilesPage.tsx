"use client";

import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  UploadCloud, FileText, Trash2, Download, Search, XCircle, FileWarning, 
  Eye, ArrowLeft, Folder, FolderPlus, ChevronRight, Edit2, Home, Lock, Users
} from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { safeFormatDate } from "../utils/dateUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { CompanyFolder, CompanyFile, FolderPath } from "../types/companyFiles";

const CompanyFilesPage = () => {
  const { 
    currentUser, userProfile, userRole, 
    uploadCompanyFile, getCompanyFiles, getCompanyFileUrl, deleteCompanyFile,
    createFolder, renameFolder, deleteFolder, getFolders, getFolderPath,
    updateFolderPermissions, getAllUserProfiles
  } = useAuth();
  const navigate = useNavigate();
  
  // Estado de navegação
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [currentFolder, setCurrentFolder] = useState<CompanyFolder | null>(null);
  const [folderPath, setFolderPath] = useState<FolderPath[]>([{ id: null, name: 'Início' }]);
  const [folders, setFolders] = useState<CompanyFolder[]>([]);
  const [files, setFiles] = useState<CompanyFile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estado de upload
  const [newFile, setNewFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Estado de busca
  const [searchTerm, setSearchTerm] = useState("");
  
  // Modais
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [fileToView, setFileToView] = useState<CompanyFile | null>(null);
  const [isConfirmDeleteFileDialogOpen, setIsConfirmDeleteFileDialogOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<CompanyFile | null>(null);
  const [isDeletingFile, setIsDeletingFile] = useState(false);
  
  // Modais de pasta
  const [isCreateFolderDialogOpen, setIsCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isPrivateFolder, setIsPrivateFolder] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<PublicUserProfile[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState("");
  
  const [isRenameFolderDialogOpen, setIsRenameFolderDialogOpen] = useState(false);
  const [folderToRename, setFolderToRename] = useState<CompanyFolder | null>(null);
  const [renameFolderName, setRenameFolderName] = useState("");
  const [isRenamingFolder, setIsRenamingFolder] = useState(false);
  
  const [isEditPermissionsDialogOpen, setIsEditPermissionsDialogOpen] = useState(false);
  const [folderToEditPermissions, setFolderToEditPermissions] = useState<CompanyFolder | null>(null);
  const [editIsPrivate, setEditIsPrivate] = useState(false);
  const [editSelectedUsers, setEditSelectedUsers] = useState<string[]>([]);
  const [isUpdatingPermissions, setIsUpdatingPermissions] = useState(false);
  
  const [isConfirmDeleteFolderDialogOpen, setIsConfirmDeleteFolderDialogOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<CompanyFolder | null>(null);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);

  const isAdmin = userRole === "admin";
  const isManager = userRole === "manager";
  const canUpload = isAdmin || isManager;
  
  // Helper function to check if user can manage a specific folder
  const canManageFolder = (folder: CompanyFolder) => {
    if (isAdmin) return true; // Admin can manage all folders
    // SECURITY FIX: Manager can only manage folders they created
    if (isManager && folder.createdBy === currentUser?.uid) return true;
    return false;
  };
  
  // Helper function to check if user can upload to current folder
  const canUploadToCurrentFolder = () => {
    if (isAdmin) return true; // Admin can upload anywhere
    if (isManager) {
      // Manager can only upload to private folders
      if (!currentFolderId) return false; // Root is public
      return currentFolder?.isPrivate === true;
    }
    return false;
  };

  useEffect(() => {
    fetchFoldersAndFiles(currentFolderId);
  }, [currentFolderId]);

  useEffect(() => {
    // Buscar todos os usuários para o seletor de permissões
    const fetchUsers = async () => {
      try {
        const users = await getAllUserProfiles();
        setAllUsers(users);
      } catch (error) {
        console.error("Erro ao buscar usuários:", error);
      }
    };
    if (canUpload) {
      fetchUsers();
    }
  }, [canUpload]);

  const fetchFoldersAndFiles = async (folderId: string | null) => {
    setLoading(true);
    try {
      const [fetchedFolders, fetchedFiles] = await Promise.all([
        getFolders(folderId),
        getCompanyFiles(folderId)
      ]);
      setFolders(fetchedFolders);
      setFiles(fetchedFiles);
    } catch (error) {
      showError("Erro ao carregar conteúdo.");
      console.error("Erro ao buscar pastas e arquivos:", error);
    } finally {
      setLoading(false);
    }
  };

  const navigateToFolder = async (folderId: string | null) => {
    setCurrentFolderId(folderId);
    const path = await getFolderPath(folderId);
    setFolderPath(path);
    
    // Get current folder data to check if it's private
    if (folderId) {
      const folderData = folders.find(f => f.id === folderId);
      setCurrentFolder(folderData || null);
    } else {
      setCurrentFolder(null); // Root folder (public)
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
    setUploadProgress(0);
    try {
      await uploadCompanyFile(newFile, currentFolderId, (progress) => {
        setUploadProgress(progress);
      });
      setNewFile(null);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      setUploadProgress(0);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      showError("Por favor, insira um nome para a pasta.");
      return;
    }
    
    // Manager can only create private folders
    if (isManager && !isPrivateFolder) {
      showError("Gestores só podem criar pastas privadas.");
      return;
    }
    
    if (isPrivateFolder && selectedUsers.length === 0) {
      showError("Por favor, selecione pelo menos um usuário para a pasta privada.");
      return;
    }
    setIsCreatingFolder(true);
    try {
      await createFolder(newFolderName.trim(), currentFolderId, isPrivateFolder, selectedUsers);
      setNewFolderName("");
      setIsPrivateFolder(false);
      setSelectedUsers([]);
      setUserSearchTerm("");
      setIsCreateFolderDialogOpen(false);
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      // Error already shown by createFolder
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleRenameFolder = async () => {
    if (!folderToRename || !renameFolderName.trim()) {
      showError("Por favor, insira um novo nome para a pasta.");
      return;
    }
    setIsRenamingFolder(true);
    try {
      await renameFolder(folderToRename.id, renameFolderName.trim());
      setRenameFolderName("");
      setFolderToRename(null);
      setIsRenameFolderDialogOpen(false);
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      // Error already shown by renameFolder
    } finally {
      setIsRenamingFolder(false);
    }
  };

  const handleDeleteFolder = async () => {
    if (!folderToDelete) return;
    setIsDeletingFolder(true);
    try {
      await deleteFolder(folderToDelete.id);
      setFolderToDelete(null);
      setIsConfirmDeleteFolderDialogOpen(false);
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      // Error already shown by deleteFolder
    } finally {
      setIsDeletingFolder(false);
    }
  };

  const handleEditPermissions = (folder: CompanyFolder) => {
    // Check if user can manage this folder
    if (!canManageFolder(folder)) {
      showError("Você não tem permissão para editar esta pasta.");
      return;
    }
    
    setFolderToEditPermissions(folder);
    setEditIsPrivate(folder.isPrivate || false);
    setEditSelectedUsers(folder.authorizedUsers || []);
    setUserSearchTerm("");
    setIsEditPermissionsDialogOpen(true);
  };

  const handleUpdatePermissions = async () => {
    if (!folderToEditPermissions) return;
    
    // Manager cannot change a private folder to public
    if (isManager && !editIsPrivate) {
      showError("Gestores não podem tornar pastas públicas. Apenas pastas privadas são permitidas.");
      return;
    }
    
    if (editIsPrivate && editSelectedUsers.length === 0) {
      showError("Por favor, selecione pelo menos um usuário para a pasta privada.");
      return;
    }
    setIsUpdatingPermissions(true);
    try {
      await updateFolderPermissions(folderToEditPermissions.id, editIsPrivate, editSelectedUsers);
      setFolderToEditPermissions(null);
      setEditIsPrivate(false);
      setEditSelectedUsers([]);
      setUserSearchTerm("");
      setIsEditPermissionsDialogOpen(false);
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      // Error already shown by updateFolderPermissions
    } finally {
      setIsUpdatingPermissions(false);
    }
  };

  const toggleUserSelection = (userId: string, isEdit: boolean = false) => {
    if (isEdit) {
      setEditSelectedUsers(prev =>
        prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
      );
    } else {
      setSelectedUsers(prev =>
        prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
      );
    }
  };

  const filteredUsersForSelection = allUsers.filter(user =>
    user.displayName?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  const handleDeleteFile = async () => {
    if (!fileToDelete) return;
    setIsDeletingFile(true);
    try {
      await deleteCompanyFile(fileToDelete.id);
      setFileToDelete(null);
      setIsConfirmDeleteFileDialogOpen(false);
      fetchFoldersAndFiles(currentFolderId);
    } catch (error: any) {
      // Error already shown by deleteCompanyFile
    } finally {
      setIsDeletingFile(false);
    }
  };

  const handleViewFile = async (file: CompanyFile) => {
    setFileToView(file);
    setIsViewDialogOpen(true);
    
    // SECURITY FIX: Generate secure URL for viewing
    try {
      const secureUrl = await getCompanyFileUrl(file.id);
      // Update the file object with the secure URL for viewing
      setFileToView({ ...file, fileUrl: secureUrl });
    } catch (error) {
      console.error("Erro ao gerar URL segura:", error);
      setIsViewDialogOpen(false);
    }
  };

  // SECURITY FIX: Generate secure URL for file download
  const handleDownloadFile = async (file: CompanyFile) => {
    try {
      const secureUrl = await getCompanyFileUrl(file.id);
      window.open(secureUrl, '_blank');
    } catch (error) {
      // Error already shown by getCompanyFileUrl
      console.error("Erro ao baixar arquivo:", error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const filteredFolders = folders.filter(folder =>
    folder.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredFiles = files.filter(file =>
    file.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Biblioteca de Arquivos da Empresa</h1>
          <p className="text-sm opacity-90 text-center">Documentos importantes, políticas e recursos para todos os colaboradores.</p>
        </div>

        {/* Breadcrumbs */}
        <Card className="shadow-md mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm flex-wrap">
              {folderPath.map((folder, index) => (
                <React.Fragment key={folder.id || 'root'}>
                  {index > 0 && <ChevronRight className="h-4 w-4 text-gray-400" />}
                  <button
                    onClick={() => navigateToFolder(folder.id)}
                    className={`flex items-center gap-1 hover:text-primary hover:underline ${
                      index === folderPath.length - 1 ? 'font-semibold text-primary' : ''
                    }`}
                  >
                    {index === 0 && <Home className="h-4 w-4" />}
                    {folder.name}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upload e Criar Pasta */}
        {canUpload && (
          <Card className="shadow-md mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UploadCloud className="h-5 w-5" /> Gerenciar Arquivos
              </CardTitle>
              <CardDescription>
                {isAdmin 
                  ? "Crie pastas públicas ou privadas e adicione documentos para a biblioteca da empresa." 
                  : "Crie pastas privadas e adicione documentos para a biblioteca da empresa."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {canUpload && (
                  <Button onClick={() => {
                    setIsCreateFolderDialogOpen(true);
                    // Manager must create private folders
                    if (isManager) {
                      setIsPrivateFolder(true);
                    }
                  }} className="w-full" variant="outline">
                    <FolderPlus className="h-4 w-4 mr-2" />
                    {isAdmin ? "Nova Pasta" : "Nova Pasta Privada"}
                  </Button>
                )}
                
                {canUploadToCurrentFolder() ? (
                  <>
                    <div className="border-2 border-dashed border-muted-foreground/20 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">Arraste arquivos aqui ou clique para selecionar</p>
                      <p className="text-xs text-muted-foreground mt-1">Suporta: JPG, PNG, GIF, PDF, DOC, DOCX, XLS, XLSX (máx. 20MB)</p>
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
                  </>
                ) : (
                  <div className="p-4 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-md">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      ⚠️ {isManager 
                        ? "Gestores só podem fazer upload em pastas privadas. Navegue até uma pasta privada para adicionar arquivos." 
                        : "Selecione uma pasta para fazer upload de arquivos."}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Busca */}
        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" /> Buscar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Buscar por nome de pasta ou arquivo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </CardContent>
        </Card>

        {/* Pastas */}
        {filteredFolders.length > 0 && (
          <Card className="shadow-md mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Folder className="h-5 w-5 text-blue-600" /> Pastas ({filteredFolders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p>Carregando pastas...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredFolders.map((folder) => (
                    <div 
                      key={folder.id} 
                      className="flex flex-col items-center p-4 border rounded-md bg-secondary hover:bg-secondary/80 cursor-pointer transition-colors group relative"
                      onClick={() => navigateToFolder(folder.id)}
                    >
                      {folder.isPrivate && (
                        <div className="absolute top-2 right-2 text-yellow-600 dark:text-yellow-400">
                          🔒
                        </div>
                      )}
                      <Folder className="h-16 w-16 text-blue-600 mb-2" />
                      <p className="font-medium text-center break-words w-full">{folder.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Criada em {safeFormatDate(folder.createdAt)}
                      </p>
                      {canManageFolder(folder) && (
                        <div className="flex gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditPermissions(folder);
                            }}
                            title="Editar Permissões"
                          >
                            🔒
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFolderToRename(folder);
                              setRenameFolderName(folder.name);
                              setIsRenameFolderDialogOpen(true);
                            }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <Button 
                              variant="destructive" 
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFolderToDelete(folder);
                                setIsConfirmDeleteFolderDialogOpen(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Arquivos */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" /> Arquivos ({filteredFiles.length})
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
                          {formatFileSize(file.fileSize)} • Enviado por {file.uploadedByName} em {safeFormatDate(file.uploadedAt)}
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
                      {canUpload && (
                        <Button variant="destructive" size="icon" onClick={() => {
                          setFileToDelete(file);
                          setIsConfirmDeleteFileDialogOpen(true);
                        }}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Excluir</span>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dialog: Criar Pasta */}
        <Dialog open={isCreateFolderDialogOpen} onOpenChange={setIsCreateFolderDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Criar Nova Pasta</DialogTitle>
              <DialogDescription>Insira o nome da nova pasta e configure as permissões.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="folder-name">Nome da Pasta</Label>
                <Input
                  id="folder-name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Ex: Documentos RH"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isPrivateFolder) {
                      handleCreateFolder();
                    }
                  }}
                />
              </div>

              {canUpload && (
                <>
                  {isManager && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                      <p className="text-sm text-blue-800 dark:text-blue-200">
                        ℹ️ Gestores só podem criar pastas privadas. Esta pasta será automaticamente privada.
                      </p>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="private-folder"
                      checked={isPrivateFolder}
                      onCheckedChange={(checked) => setIsPrivateFolder(checked as boolean)}
                      disabled={isManager} // Manager cannot uncheck this
                    />
                    <Label htmlFor="private-folder" className="flex items-center gap-2 cursor-pointer">
                      <Lock className="h-4 w-4" />
                      Pasta Privada {isManager && "(obrigatório)"}
                    </Label>
                  </div>

                  {isPrivateFolder && (
                    <div className="space-y-2 border rounded-md p-4">
                      <Label className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Usuários com Acesso ({selectedUsers.length})
                      </Label>
                      <Input
                        placeholder="Buscar colaborador..."
                        value={userSearchTerm}
                        onChange={(e) => setUserSearchTerm(e.target.value)}
                      />
                      <ScrollArea className="h-48 border rounded-md p-2">
                        {filteredUsersForSelection.length === 0 ? (
                          <p className="text-sm text-muted-foreground p-2">Nenhum usuário encontrado</p>
                        ) : (
                          <div className="space-y-2">
                            {filteredUsersForSelection.map((user) => (
                              <div key={user.uid} className="flex items-center space-x-2 p-2 hover:bg-secondary rounded">
                                <Checkbox
                                  id={`user-${user.uid}`}
                                  checked={selectedUsers.includes(user.uid)}
                                  onCheckedChange={() => toggleUserSelection(user.uid, false)}
                                />
                                <Label htmlFor={`user-${user.uid}`} className="flex-1 cursor-pointer">
                                  <div>
                                    <p className="font-medium">{user.displayName || user.email}</p>
                                    <p className="text-xs text-muted-foreground">{user.position || 'Sem cargo'}</p>
                                  </div>
                                </Label>
                              </div>
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </div>
                  )}
                </>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsCreateFolderDialogOpen(false);
                setNewFolderName("");
                setIsPrivateFolder(false);
                setSelectedUsers([]);
                setUserSearchTerm("");
              }} disabled={isCreatingFolder}>
                Cancelar
              </Button>
              <Button onClick={handleCreateFolder} disabled={isCreatingFolder || !newFolderName.trim()}>
                {isCreatingFolder ? "Criando..." : "Criar Pasta"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog: Renomear Pasta */}
        <Dialog open={isRenameFolderDialogOpen} onOpenChange={setIsRenameFolderDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Renomear Pasta</DialogTitle>
              <DialogDescription>Insira o novo nome para a pasta "{folderToRename?.name}".</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="rename-folder-name">Novo Nome</Label>
                <Input
                  id="rename-folder-name"
                  value={renameFolderName}
                  onChange={(e) => setRenameFolderName(e.target.value)}
                  placeholder="Ex: Documentos RH"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleRenameFolder();
                    }
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRenameFolderDialogOpen(false)} disabled={isRenamingFolder}>
                Cancelar
              </Button>
              <Button onClick={handleRenameFolder} disabled={isRenamingFolder || !renameFolderName.trim()}>
                {isRenamingFolder ? "Renomeando..." : "Renomear"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog: Editar Permissões */}
        <Dialog open={isEditPermissionsDialogOpen} onOpenChange={setIsEditPermissionsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Permissões</DialogTitle>
              <DialogDescription>Configure quem pode acessar a pasta "{folderToEditPermissions?.name}".</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {isManager && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    ℹ️ Gestores só podem gerenciar pastas privadas. Esta pasta deve permanecer privada.
                  </p>
                </div>
              )}
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-private-folder"
                  checked={editIsPrivate}
                  onCheckedChange={(checked) => setEditIsPrivate(checked as boolean)}
                  disabled={isManager} // Manager cannot change this
                />
                <Label htmlFor="edit-private-folder" className="flex items-center gap-2 cursor-pointer">
                  <Lock className="h-4 w-4" />
                  Pasta Privada {isManager && "(obrigatório)"}
                </Label>
              </div>

              {editIsPrivate && (
                <div className="space-y-2 border rounded-md p-4">
                  <Label className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Usuários com Acesso ({editSelectedUsers.length})
                  </Label>
                  <Input
                    placeholder="Buscar colaborador..."
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                  />
                  <ScrollArea className="h-48 border rounded-md p-2">
                    {filteredUsersForSelection.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-2">Nenhum usuário encontrado</p>
                    ) : (
                      <div className="space-y-2">
                        {filteredUsersForSelection.map((user) => (
                          <div key={user.uid} className="flex items-center space-x-2 p-2 hover:bg-secondary rounded">
                            <Checkbox
                              id={`edit-user-${user.uid}`}
                              checked={editSelectedUsers.includes(user.uid)}
                              onCheckedChange={() => toggleUserSelection(user.uid, true)}
                            />
                            <Label htmlFor={`edit-user-${user.uid}`} className="flex-1 cursor-pointer">
                              <div>
                                <p className="font-medium">{user.displayName || user.email}</p>
                                <p className="text-xs text-muted-foreground">{user.position || 'Sem cargo'}</p>
                              </div>
                            </Label>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsEditPermissionsDialogOpen(false);
                setFolderToEditPermissions(null);
                setEditIsPrivate(false);
                setEditSelectedUsers([]);
                setUserSearchTerm("");
              }} disabled={isUpdatingPermissions}>
                Cancelar
              </Button>
              <Button onClick={handleUpdatePermissions} disabled={isUpdatingPermissions}>
                {isUpdatingPermissions ? "Salvando..." : "Salvar Permissões"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog: Confirmar Exclusão de Pasta */}
        <Dialog open={isConfirmDeleteFolderDialogOpen} onOpenChange={setIsConfirmDeleteFolderDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão de Pasta</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir a pasta "<strong>{folderToDelete?.name}</strong>" e todos os arquivos dentro dela? Esta ação é irreversível.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsConfirmDeleteFolderDialogOpen(false)} disabled={isDeletingFolder}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleDeleteFolder} disabled={isDeletingFolder}>
                {isDeletingFolder ? "Excluindo..." : "Excluir Pasta"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog: Visualizar Arquivo */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{fileToView?.fileName}</DialogTitle>
              <DialogDescription>Visualização do arquivo.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-auto p-2 border rounded-md bg-muted">
              {fileToView && fileToView.fileType.startsWith('image/') && (
                <img src={fileToView.fileUrl} alt={fileToView.fileName} className="max-w-full h-auto object-contain mx-auto" />
              )}
              {fileToView && fileToView.fileType === 'application/pdf' && (
                <iframe src={fileToView.fileUrl} className="w-full h-full border-none" title={fileToView.fileName}></iframe>
              )}
              {fileToView && !(fileToView.fileType.startsWith('image/') || fileToView.fileType === 'application/pdf') && (
                <div className="text-center p-8 text-muted-foreground">
                  <FileWarning className="mx-auto h-12 w-12 mb-4" />
                  <p>Este tipo de arquivo não pode ser visualizado diretamente. Por favor, faça o download.</p>
                  <Button className="mt-4" onClick={() => fileToView && handleDownloadFile(fileToView)}>
                    <Download className="h-4 w-4 mr-2" /> Baixar Arquivo
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog: Confirmar Exclusão de Arquivo */}
        <Dialog open={isConfirmDeleteFileDialogOpen} onOpenChange={setIsConfirmDeleteFileDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir o arquivo "<strong>{fileToDelete?.fileName}</strong>"? Esta ação é irreversível.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsConfirmDeleteFileDialogOpen(false)} disabled={isDeletingFile}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleDeleteFile} disabled={isDeletingFile}>
                {isDeletingFile ? "Excluindo..." : "Excluir"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default CompanyFilesPage;
