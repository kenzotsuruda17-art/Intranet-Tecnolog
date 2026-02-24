import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Calendar, Clock, Plus, Trash2, Eye, XCircle, CheckCircle, FileText, Image as ImageIcon } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import SchedulePostModal from "../components/social/SchedulePostModal";
import { ScheduledPost, formatScheduledDate } from "../utils/scheduledPostsUtils";

const ScheduledPostsPage = () => {
  const { currentUser, userProfile, userRole, getScheduledPosts, createScheduledPost, cancelScheduledPost, checkAndCreateBirthdayPosts, publishScheduledPosts, forceTokenRefreshAndLogClaims } = useAuth();
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<ScheduledPost | null>(null);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const isAdmin = userRole === "admin";

  const getInitials = useCallback((email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  }, []);

  const fetchScheduledPosts = useCallback(async () => {
    setLoading(true);
    try {
      const posts = await getScheduledPosts();
      setScheduledPosts(posts);
    } catch (error) {
      console.error("Erro ao buscar posts agendados:", error);
      showError("Erro ao carregar posts agendados.");
    } finally {
      setLoading(false);
    }
  }, [getScheduledPosts]);

  useEffect(() => {
    if (isAdmin) {
      fetchScheduledPosts();
    }
  }, [isAdmin, fetchScheduledPosts]);

  const handleSchedulePost = async (content: string, scheduledDate: Date, file?: File | null, fileType?: 'image' | 'document' | null) => {
    try {
      await createScheduledPost(content, scheduledDate.getTime(), file, fileType);
      showSuccess("Post agendado com sucesso!");
      fetchScheduledPosts();
    } catch (error: any) {
      showError(`Erro ao agendar post: ${error.message}`);
      throw error;
    }
  };

  const handleCancelPost = async () => {
    if (!selectedPost) return;
    try {
      await cancelScheduledPost(selectedPost.id);
      showSuccess("Post cancelado com sucesso!");
      setIsCancelDialogOpen(false);
      setSelectedPost(null);
      fetchScheduledPosts();
    } catch (error: any) {
      showError(`Erro ao cancelar post: ${error.message}`);
    }
  };

  const handleCheckBirthdays = async () => {
    try {
      const count = await checkAndCreateBirthdayPosts();
      if (count > 0) {
        showSuccess(`${count} post(s) de aniversário criado(s)!`);
        fetchScheduledPosts();
      } else {
        showSuccess("Nenhum aniversariante este mês.");
      }
    } catch (error: any) {
      showError(`Erro ao verificar aniversários: ${error.message}`);
    }
  };

  const handlePublishPending = async () => {
    try {
      console.log('handlePublishPending: Iniciando publicação dos posts...');
      await publishScheduledPosts();
      fetchScheduledPosts();
    } catch (error: any) {
      console.error('handlePublishPending: Erro:', error);
      showError(`Erro ao publicar posts: ${error.message}`);
    }
  };

  const getStatusBadge = (status: ScheduledPost['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"><Clock className="h-3 w-3 mr-1" />Pendente</Badge>;
      case 'published':
        return <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"><CheckCircle className="h-3 w-3 mr-1" />Publicado</Badge>;
      case 'cancelled':
        return <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"><XCircle className="h-3 w-3 mr-1" />Cancelado</Badge>;
      default:
        return null;
    }
  };

  const getTypeBadge = (type: ScheduledPost['type']) => {
    switch (type) {
      case 'birthday':
        return <Badge variant="secondary">🎂 Aniversário</Badge>;
      case 'welcome':
        return <Badge variant="secondary">👋 Boas-vindas</Badge>;
      case 'manual':
        return <Badge variant="secondary">✍️ Manual</Badge>;
      default:
        return null;
    }
  };

  if (!isAdmin) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Acesso Negado</h1>
            <p>Apenas administradores podem acessar esta página.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Posts Agendados</h1>
          <p className="text-sm opacity-90">Gerencie posts para publicação futura</p>
        </div>

        <div className="flex gap-4 mb-6">
          <Button onClick={() => setIsScheduleModalOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Agendar Novo Post
          </Button>
          <Button variant="outline" onClick={handleCheckBirthdays} className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Verificar Aniversários do Mês
          </Button>
          <Button variant="outline" onClick={handlePublishPending} className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Publicar Posts Pendentes
          </Button>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Lista de Posts Agendados</CardTitle>
            <CardDescription>
              Posts que serão publicados automaticamente nas datas agendadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando posts agendados...</p>
            ) : scheduledPosts.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhum post agendado. Clique em "Agendar Novo Post" para começar.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Autor</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Conteúdo</TableHead>
                      <TableHead>Data Agendada</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduledPosts.map((post) => (
                      <TableRow key={post.id}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={post.authorPhotoURL || undefined} alt={post.authorName} className="object-cover" />
                              <AvatarFallback>{getInitials(post.authorName)}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium">{post.authorName}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getTypeBadge(post.type)}</TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <p className="text-sm truncate">{post.content}</p>
                            {post.imageUrl && <ImageIcon className="h-4 w-4 inline-block ml-2 text-muted-foreground" />}
                            {post.documentUrl && <FileText className="h-4 w-4 inline-block ml-2 text-muted-foreground" />}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1 text-sm">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span>{formatScheduledDate(post.scheduledDate)}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(post.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => {
                                setSelectedPost(post);
                                setIsPreviewDialogOpen(true);
                              }}
                              title="Visualizar"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {post.status === 'pending' && (
                              <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => {
                                  setSelectedPost(post);
                                  setIsCancelDialogOpen(true);
                                }}
                                title="Cancelar"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de agendamento */}
      <SchedulePostModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSchedule={handleSchedulePost}
        userPhotoURL={userProfile?.photoURL || null}
        userName={userProfile?.displayName || currentUser?.email || "Admin"}
        getInitials={getInitials}
      />

      {/* Dialog de preview */}
      <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Preview do Post Agendado</DialogTitle>
            <DialogDescription>
              Este post será publicado em {selectedPost && formatScheduledDate(selectedPost.scheduledDate)}
            </DialogDescription>
          </DialogHeader>
          {selectedPost && (
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedPost.authorPhotoURL || undefined} alt={selectedPost.authorName} className="object-cover" />
                  <AvatarFallback>{getInitials(selectedPost.authorName)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{selectedPost.authorName}</p>
                  <p className="text-xs text-muted-foreground">{selectedPost.authorPosition}</p>
                </div>
              </div>
              <p className="whitespace-pre-wrap">{selectedPost.content}</p>
              {selectedPost.imageUrl && (
                <img src={selectedPost.imageUrl} alt="Post" className="rounded-md max-h-96 w-full object-cover" />
              )}
              {selectedPost.documentUrl && (
                <div className="flex items-center space-x-2 p-3 border rounded-md bg-secondary">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{selectedPost.fileName || "Documento"}</span>
                </div>
              )}
              <div className="flex gap-2">
                {getTypeBadge(selectedPost.type)}
                {getStatusBadge(selectedPost.status)}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewDialogOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de cancelamento */}
      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar Post Agendado</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja cancelar este post agendado? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)}>
              Não, manter
            </Button>
            <Button variant="destructive" onClick={handleCancelPost}>
              Sim, cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default ScheduledPostsPage;
