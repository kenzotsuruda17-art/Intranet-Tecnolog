"use client";

import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, Announcement } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BellRing, MessageSquareText, PlusCircle, Eye, Trash2, Edit, XCircle, FileText, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { safeFormatDistanceToNow } from "../utils/dateUtils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { showSuccess, showError } from "../utils/toast";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"; // Importar Carousel

const AnnouncementsCard = () => {
  const { currentUser, userRole, createAnnouncement, getAnnouncements, updateAnnouncement, deleteAnnouncement } = useAuth();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Add/Edit Dialog States
  const [isAddEditDialogOpen, setIsAddEditDialogOpen] = useState(false); // Unified dialog state
  const [currentAnnouncement, setCurrentAnnouncement] = useState<Announcement | null>(null); // For editing
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  const [bannerImagePreview, setBannerImagePreview] = useState<string | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentFileName, setDocumentFileName] = useState<string | null>(null);
  const [removeExistingBannerImage, setRemoveExistingBannerImage] = useState(false);
  const [removeExistingDocument, setRemoveExistingDocument] = useState(false);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const documentFileInputRef = useRef<HTMLInputElement>(null);

  // Delete Confirmation Dialog States
  const [isConfirmDeleteDialogOpen, setIsConfirmDeleteDialogOpen] = useState(false);
  const [announcementToDelete, setAnnouncementToDelete] = useState<Announcement | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = userRole === "admin";

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    if (currentAnnouncement) {
      setFormTitle(currentAnnouncement.title);
      setFormContent(currentAnnouncement.content);
      setBannerImagePreview(currentAnnouncement.bannerImageUrl || null);
      setDocumentFileName(currentAnnouncement.fileName || null);
      setRemoveExistingBannerImage(false);
      setRemoveExistingDocument(false);
      setBannerImageFile(null);
      setDocumentFile(null);
    } else {
      // Reset form when dialog is closed or creating new
      setFormTitle("");
      setFormContent("");
      setBannerImagePreview(null);
      setDocumentFileName(null);
      setRemoveExistingBannerImage(false);
      setRemoveExistingDocument(false);
      setBannerImageFile(null);
      setDocumentFile(null);
    }
  }, [currentAnnouncement]);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const fetchedAnnouncements = await getAnnouncements();
      setAnnouncements(fetchedAnnouncements);
    } catch (error) {
      console.error("Erro ao carregar comunicados:", error);
      showError("Erro ao carregar comunicados.");
    } finally {
      setLoading(false);
    }
  };

  const handleBannerImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerImageFile(file);
      setBannerImagePreview(URL.createObjectURL(file));
      setRemoveExistingBannerImage(false);
    } else {
      setBannerImageFile(null);
      setBannerImagePreview(currentAnnouncement?.bannerImageUrl || null);
    }
  };

  const handleRemoveBannerImage = () => {
    setBannerImageFile(null);
    setBannerImagePreview(null);
    setRemoveExistingBannerImage(true);
    if (bannerFileInputRef.current) {
      bannerFileInputRef.current.value = "";
    }
  };

  const handleDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDocumentFile(file);
      setDocumentFileName(file.name);
      setRemoveExistingDocument(false);
    } else {
      setDocumentFile(null);
      setDocumentFileName(currentAnnouncement?.fileName || null);
    }
  };

  const handleRemoveDocumentFile = () => {
    setDocumentFile(null);
    setDocumentFileName(null);
    setRemoveExistingDocument(true);
    if (documentFileInputRef.current) {
      documentFileInputRef.current.value = "";
    }
  };

  const handleSaveAnnouncement = async () => {
    if (!formTitle.trim() || !formContent.trim()) {
      showError("Título e conteúdo do comunicado são obrigatórios.");
      return;
    }

    try {
      if (currentAnnouncement) {
        // Editing existing announcement
        await updateAnnouncement(
          currentAnnouncement.id,
          { title: formTitle, content: formContent },
          bannerImageFile,
          documentFile,
          removeExistingBannerImage,
          removeExistingDocument
        );
        showSuccess("Comunicado atualizado com sucesso!");
      } else {
        // Creating new announcement
        await createAnnouncement(formTitle, formContent, bannerImageFile, documentFile);
        showSuccess("Comunicado criado com sucesso!");
      }
      setIsAddEditDialogOpen(false);
      setCurrentAnnouncement(null);
      fetchAnnouncements();
    } catch (error: any) {
      showError(`Erro ao salvar comunicado: ${error.message}`);
    }
  };

  const handleEditClick = (announcement: Announcement) => {
    setCurrentAnnouncement(announcement);
    setIsAddEditDialogOpen(true);
  };

  const handleDeleteClick = (announcement: Announcement) => {
    setAnnouncementToDelete(announcement);
    setIsConfirmDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!announcementToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAnnouncement(announcementToDelete.id);
      showSuccess("Comunicado excluído com sucesso!");
      setIsConfirmDeleteDialogOpen(false);
      setAnnouncementToDelete(null);
      fetchAnnouncements();
    } catch (error: any) {
      showError(`Erro ao excluir comunicado: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="shadow-md mb-8">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <BellRing className="h-5 w-5 text-red-500" /> Comunicados
        </CardTitle>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => { setCurrentAnnouncement(null); setIsAddEditDialogOpen(true); }}>
              <PlusCircle className="h-4 w-4 mr-2" /> Novo
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => navigate("/announcements")}>
            <Eye className="h-4 w-4 mr-2" /> Ver Todos
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <p>Nenhum comunicado ainda.</p>
            {isAdmin && (
              <Button variant="link" className="mt-2" onClick={() => { setCurrentAnnouncement(null); setIsAddEditDialogOpen(true); }}>
                <PlusCircle className="h-4 w-4 mr-2" /> Criar o primeiro comunicado
              </Button>
            )}
          </div>
        ) : (
          <Carousel className="w-full">
            <CarouselContent>
              {announcements.map((announcement) => (
                <CarouselItem key={announcement.id} className="md:basis-1/2 lg:basis-1/3">
                  <div className="p-1">
                    <Card 
                      className="overflow-hidden h-full flex flex-col cursor-pointer hover:shadow-lg transition-shadow duration-200" 
                      onClick={() => navigate(`/announcements/${announcement.id}`)}
                    >
                      {announcement.bannerImageUrl && (
                        <div className="relative h-32 w-full bg-cover bg-center" style={{ backgroundImage: `url(${announcement.bannerImageUrl})` }}>
                          <div className="absolute inset-0 bg-black/30"></div>
                        </div>
                      )}
                      <CardContent className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-semibold text-lg mb-1">{announcement.title}</h4>
                          <p className="text-sm text-muted-foreground line-clamp-3">{announcement.content}</p>
                          {announcement.documentUrl && (
                            <a 
                              href={announcement.documentUrl} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-sm text-blue-600 hover:underline flex items-center gap-1 mt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Download className="h-4 w-4" /> {announcement.fileName || "Baixar Anexo"}
                            </a>
                          )}
                        </div>
                        <div className="mt-4 text-xs text-muted-foreground flex items-center justify-between">
                          <span>Por {announcement.authorName} • {safeFormatDistanceToNow(announcement.createdAt)}</span>
                          {isAdmin && (
                            <div className="flex gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6" 
                                onClick={(e) => { e.stopPropagation(); handleEditClick(announcement); }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6" 
                                onClick={(e) => { e.stopPropagation(); handleDeleteClick(announcement); }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        )}
      </CardContent>

      {/* Dialog para Adicionar/Editar Comunicado */}
      <Dialog open={isAddEditDialogOpen} onOpenChange={setIsAddEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{currentAnnouncement ? "Editar Comunicado" : "Criar Novo Comunicado"}</DialogTitle>
            <DialogDescription>
              {currentAnnouncement ? "Faça alterações no comunicado existente." : "Escreva um novo comunicado para toda a equipe."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="formTitle">Título</Label>
              <Input
                id="formTitle"
                placeholder="Título do comunicado"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="formContent">Conteúdo</Label>
              <Textarea
                id="formContent"
                placeholder="Escreva o conteúdo do comunicado aqui..."
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                rows={5}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bannerImage">Imagem de Banner (Opcional)</Label>
              <Input
                id="bannerImage"
                type="file"
                accept="image/*"
                onChange={handleBannerImageChange}
                ref={bannerFileInputRef}
              />
              {(bannerImagePreview || currentAnnouncement?.bannerImageUrl) && (
                <div className="relative mt-2">
                  <img src={bannerImagePreview || currentAnnouncement?.bannerImageUrl || ""} alt="Pré-visualização do Banner" className="max-h-40 w-full object-cover rounded-md" />
                  <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveBannerImage}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="documentFile">Anexar Arquivo (Opcional)</Label>
              <Input
                id="documentFile"
                type="file"
                onChange={handleDocumentFileChange}
                ref={documentFileInputRef}
              />
              {(documentFileName || currentAnnouncement?.fileName) && (
                <div className="relative mt-2 flex items-center space-x-2 p-2 border rounded-md bg-muted">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{documentFileName || currentAnnouncement?.fileName}</span>
                  <Button variant="destructive" size="icon" className="ml-auto h-6 w-6" onClick={handleRemoveDocumentFile}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddEditDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveAnnouncement}>
              <MessageSquareText className="h-4 w-4 mr-2" /> {currentAnnouncement ? "Salvar Alterações" : "Publicar Comunicado"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Confirmação de Exclusão */}
      <Dialog open={isConfirmDeleteDialogOpen} onOpenChange={setIsConfirmDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir o comunicado "<strong>{announcementToDelete?.title}</strong>"? Esta ação é irreversível.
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
    </Card>
  );
};

export default AnnouncementsCard;