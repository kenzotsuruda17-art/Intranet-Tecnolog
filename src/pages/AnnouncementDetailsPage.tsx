import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, Download, Calendar, User, Edit, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { safeFormatDate, safeFormatDistanceToNow } from "../utils/dateUtils";
import { showError } from "../utils/toast";

const AnnouncementDetailsPage = () => {
  const { announcementId } = useParams<{ announcementId: string }>();
  const navigate = useNavigate();
  const { getAnnouncements, userRole, currentUser } = useAuth();
  const [announcement, setAnnouncement] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = userRole === "admin";
  const isAuthor = currentUser?.uid === announcement?.authorUid;

  useEffect(() => {
    const fetchAnnouncement = async () => {
      if (!announcementId) {
        navigate("/announcements");
        return;
      }

      try {
        const announcements = await getAnnouncements();
        const foundAnnouncement = announcements.find(a => a.id === announcementId);
        
        if (!foundAnnouncement) {
          showError("Comunicado não encontrado.");
          navigate("/announcements");
          return;
        }

        setAnnouncement(foundAnnouncement);
      } catch (error) {
        console.error("Erro ao buscar comunicado:", error);
        showError("Erro ao carregar comunicado.");
        navigate("/announcements");
      } finally {
        setLoading(false);
      }
    };

    fetchAnnouncement();
  }, [announcementId, getAnnouncements, navigate]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-md" />
          <Skeleton className="h-8 w-32" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!announcement) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header com botão voltar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate("/announcements")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">Comunicado</h1>
        </div>
        
        {(isAdmin || isAuthor) && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/announcements/edit/${announcement.id}`}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Banner do comunicado (se houver) */}
      {announcement.bannerImageUrl && (
        <Card className="overflow-hidden">
          <div className="relative">
            <img 
              src={announcement.bannerImageUrl} 
              alt="Banner do comunicado"
              className="w-full h-64 object-cover"
            />
            <div className="absolute inset-0 bg-black/20" />
          </div>
        </Card>
      )}

      {/* Conteúdo principal */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{announcement.title}</CardTitle>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <User className="h-4 w-4" />
              <span>Por {announcement.authorName}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>
                {safeFormatDate(announcement.createdAt, "dd/MM/yyyy 'às' HH:mm")}
                {announcement.editedAt && (
                  <span className="ml-1 italic"> (editado)</span>
                )}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Conteúdo do comunicado */}
          <div className="prose prose-sm max-w-none">
            <div className="whitespace-pre-wrap text-foreground leading-relaxed">
              {announcement.content}
            </div>
          </div>

          {/* Documento anexado (se houver) */}
          {announcement.documentUrl && (
            <Card className="bg-muted/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{announcement.fileName || "Documento anexado"}</p>
                      <p className="text-sm text-muted-foreground">Arquivo anexado ao comunicado</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <a href={announcement.documentUrl} target="_blank" rel="noopener noreferrer">
                      <Download className="h-4 w-4 mr-2" />
                      Baixar
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Informações adicionais */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informações do Comunicado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-muted-foreground">Autor:</span>
              <p>{announcement.authorName}</p>
            </div>
            <div>
              <span className="font-medium text-muted-foreground">Data de publicação:</span>
              <p>{safeFormatDate(announcement.createdAt, "dd/MM/yyyy 'às' HH:mm")}</p>
            </div>
            {announcement.editedAt && (
              <div>
                <span className="font-medium text-muted-foreground">Última edição:</span>
                <p>{safeFormatDate(announcement.editedAt, "dd/MM/yyyy 'às' HH:mm")}</p>
              </div>
            )}
            <div>
              <span className="font-medium text-muted-foreground">Publicado há:</span>
              <p>{safeFormatDistanceToNow(announcement.createdAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Botão para voltar */}
      <div className="flex justify-center pt-4">
        <Button variant="outline" onClick={() => navigate("/announcements")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar aos Comunicados
        </Button>
      </div>
    </div>
  );
};

export default AnnouncementDetailsPage;