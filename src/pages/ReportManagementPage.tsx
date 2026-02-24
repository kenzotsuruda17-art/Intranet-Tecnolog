"use client";

import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth, Report, Post, Comment } from "../context/AuthContext"; // Importado Comment
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Flag, Eye, Trash2, CheckCircle2, XCircle, MessageSquare, FileText } from "lucide-react"; // NOVO: Importado FileText
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const ReportManagementPage = () => {
  const { userRole, getReports, updateReportStatus, deleteReport, getPosts, deletePost, getCommentsForPost, deleteComment } = useAuth(); // Adicionado getCommentsForPost e deleteComment
  const navigate = useNavigate();

  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isDeleteReportDialogOpen, setIsDeleteReportDialogOpen] = useState(false);
  const [isDeletePostDialogOpen, setIsDeletePostDialogOpen] = useState(false);
  const [isDeleteCommentDialogOpen, setIsDeleteCommentDialogOpen] = useState(false); // NOVO: Estado para o diálogo de exclusão de comentário
  const [itemContentForDialog, setItemContentForDialog] = useState<Post | Comment | null>(null); // Unificado para post ou comentário
  const [loadingItemContent, setLoadingItemContent] = useState(false);

  const isAdmin = userRole === "admin";

  const fetchReports = useCallback(async () => {
    console.log("ReportManagementPage: Iniciando fetchReports...");
    setLoading(true);
    try {
      const fetchedReports = await getReports();
      console.log("ReportManagementPage: Denúncias buscadas:", fetchedReports);
      setReports(fetchedReports);
    } catch (error) {
      console.error("ReportManagementPage: Erro ao buscar denúncias:", error);
      showError("Erro ao carregar denúncias.");
    } finally {
      setLoading(false);
      console.log("ReportManagementPage: fetchReports finalizado. Total de denúncias:", reports.length);
    }
  }, [getReports, reports.length]); // Adicionado reports.length para o log final

  useEffect(() => {
    console.log("ReportManagementPage: useEffect - isAdmin:", isAdmin, "userRole:", userRole);
    if (isAdmin) {
      fetchReports();
    } else {
      showError("Acesso negado. Apenas administradores podem gerenciar denúncias.");
      navigate("/");
    }
  }, [isAdmin, fetchReports, navigate, userRole]); // Adicionado userRole como dependência

  const handleViewDetails = async (report: Report) => {
    setSelectedReport(report);
    setIsDetailsDialogOpen(true);
    setLoadingItemContent(true);
    setItemContentForDialog(null);
    try {
      if (report.type === 'post') {
        const allPosts = await getPosts();
        const originalPost = allPosts.find(p => p.id === report.itemId);
        setItemContentForDialog(originalPost || null);
      } else if (report.type === 'comment' && report.postId) {
        const comments = await getCommentsForPost(report.postId);
        const originalComment = comments.find(c => c.id === report.itemId);
        setItemContentForDialog(originalComment || null);
      }
    } catch (error) {
      console.error("Erro ao buscar conteúdo original:", error);
      showError("Erro ao carregar o conteúdo original.");
    } finally {
      setLoadingItemContent(false);
    }
  };

  const handleUpdateStatus = async (status: Report['status']) => {
    if (!selectedReport) return;
    try {
      await updateReportStatus(selectedReport.id, status);
      showSuccess("Status da denúncia atualizado com sucesso!");
      setIsDetailsDialogOpen(false);
      fetchReports(); // Recarregar a lista
    } catch (error) {
      console.error("Erro ao atualizar status da denúncia:", error);
      showError("Falha ao atualizar status da denúncia.");
    }
  };

  const handleDeleteReportClick = (report: Report) => {
    setSelectedReport(report);
    setIsDeleteReportDialogOpen(true);
  };

  const handleConfirmDeleteReport = async () => {
    if (!selectedReport) return;
    try {
      await deleteReport(selectedReport.id);
      showSuccess("Denúncia excluída com sucesso!");
      setIsDeleteReportDialogOpen(false);
      fetchReports(); // Recarregar a lista
    } catch (error) {
      console.error("Erro ao excluir denúncia:", error);
      showError("Falha ao excluir denúncia.");
    }
  };

  const handleDeleteOriginalPostClick = () => {
    if (!itemContentForDialog || itemContentForDialog.id !== selectedReport?.itemId || selectedReport?.type !== 'post') {
      showError("Não foi possível encontrar o post original para exclusão.");
      return;
    }
    setIsDeletePostDialogOpen(true);
  };

  const handleConfirmDeleteOriginalPost = async () => {
    if (!itemContentForDialog || selectedReport?.type !== 'post') return;
    try {
      const postToDelete = itemContentForDialog as Post;
      await deletePost(
        postToDelete.id,
        postToDelete.imageUrl,
        postToDelete.documentUrl
      );
      showSuccess("Post original excluído com sucesso!");
      setIsDeletePostDialogOpen(false);
      setIsDetailsDialogOpen(false);
      fetchReports();
    } catch (error) {
      console.error("Erro ao excluir post original:", error);
      showError("Falha ao excluir post original.");
    }
  };

  // NOVO: Funções para exclusão do comentário original
  const handleDeleteOriginalCommentClick = () => {
    if (!itemContentForDialog || itemContentForDialog.id !== selectedReport?.itemId || selectedReport?.type !== 'comment' || !selectedReport?.postId) {
      showError("Não foi possível encontrar o comentário original para exclusão.");
      return;
    }
    setIsDeleteCommentDialogOpen(true);
  };

  const handleConfirmDeleteOriginalComment = async () => {
    if (!itemContentForDialog || selectedReport?.type !== 'comment' || !selectedReport?.postId) return;
    try {
      const commentToDelete = itemContentForDialog as Comment;
      await deleteComment(selectedReport.postId, commentToDelete.id);
      showSuccess("Comentário original excluído com sucesso!");
      setIsDeleteCommentDialogOpen(false);
      setIsDetailsDialogOpen(false);
      fetchReports();
    } catch (error) {
      console.error("Erro ao excluir comentário original:", error);
      showError("Falha ao excluir comentário original.");
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'secondary';
      case 'reviewed':
        return 'outline';
      case 'dismissed':
        return 'destructive';
      case 'action_taken':
        return 'default';
      default:
        return 'secondary';
    }
  };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Gerenciamento de Denúncias</h1>
          <p className="text-sm opacity-90 text-center">Revise e gerencie as denúncias de posts e comentários da plataforma.</p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5" /> Denúncias
            </CardTitle>
            <CardDescription>
              Lista de todas as denúncias de posts e comentários enviadas pelos usuários.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando denúncias...</p>
            ) : reports.length === 0 ? (
              <p className="text-muted-foreground">Nenhuma denúncia encontrada.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead> {/* NOVO: Coluna Tipo */}
                      <TableHead>ID do Item</TableHead>
                      <TableHead>Autor do Item</TableHead>
                      <TableHead>Denunciante</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.type === 'post' ? 'Post' : 'Comentário'}</TableCell> {/* NOVO: Exibe o tipo */}
                        <TableCell className="font-medium max-w-[100px] truncate">{report.itemId}</TableCell>
                        <TableCell>{report.itemAuthorName}</TableCell>
                        <TableCell>{report.reporterName}</TableCell>
                        <TableCell>{report.reason}</TableCell>
                        <TableCell>
                          {report.timestamp && !isNaN(report.timestamp) 
                            ? format(new Date(report.timestamp), "dd/MM/yyyy HH:mm", { locale: ptBR })
                            : "Data inválida"
                          }
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(report.status)}>
                            {report.status === 'pending' && 'Pendente'}
                            {report.status === 'reviewed' && 'Revisado'}
                            {report.status === 'dismissed' && 'Ignorado'}
                            {report.status === 'action_taken' && 'Ação Tomada'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right flex gap-2 justify-end">
                          <Button variant="outline" size="sm" onClick={() => handleViewDetails(report)}>
                            <Eye className="h-4 w-4 mr-2" /> Detalhes
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDeleteReportClick(report)}>
                            <Trash2 className="h-4 w-4 mr-2" /> Excluir
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Diálogo de Detalhes da Denúncia */}
        <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes da Denúncia</DialogTitle>
              <DialogDescription>
                Informações completas sobre a denúncia e o item original.
              </DialogDescription>
            </DialogHeader>
            {selectedReport && (
              <div className="grid gap-4 py-4">
                <div className="space-y-2 p-3 border rounded-md bg-muted/20">
                  <h4 className="font-semibold">Informações da Denúncia</h4>
                  <p><strong>ID da Denúncia:</strong> {selectedReport.id}</p>
                  <p><strong>Tipo:</strong> {selectedReport.type === 'post' ? 'Post' : 'Comentário'}</p> {/* NOVO: Exibe o tipo */}
                  <p><strong>Denunciante:</strong> {selectedReport.reporterName} ({selectedReport.reporterEmail})</p>
                  <p><strong>Motivo:</strong> {selectedReport.reason}</p>
                  {selectedReport.additionalInfo && <p><strong>Info Adicional:</strong> {selectedReport.additionalInfo}</p>}
                  <p><strong>Data da Denúncia:</strong> {
                    selectedReport.timestamp && !isNaN(selectedReport.timestamp) 
                      ? format(new Date(selectedReport.timestamp), "dd/MM/yyyy HH:mm", { locale: ptBR })
                      : "Data inválida"
                  }</p>
                  <p><strong>Status:</strong> <Badge variant={getStatusBadgeVariant(selectedReport.status)}>{selectedReport.status}</Badge></p>
                </div>

                <div className="space-y-2 p-3 border rounded-md bg-muted/20">
                  <h4 className="font-semibold">{selectedReport.type === 'post' ? 'Post Denunciado' : 'Comentário Denunciado'}</h4>
                  <p><strong>ID do Item:</strong> {selectedReport.itemId}</p>
                  {selectedReport.type === 'comment' && selectedReport.postId && <p><strong>ID do Post Pai:</strong> {selectedReport.postId}</p>} {/* NOVO: Exibe ID do post pai para comentários */}
                  <p><strong>Autor do Item:</strong> {selectedReport.itemAuthorName}</p>
                  <p><strong>Conteúdo (Snapshot):</strong></p>
                  <p className="whitespace-pre-wrap text-sm border p-2 rounded-md bg-background">{selectedReport.itemContentSnapshot}</p>
                  {loadingItemContent ? (
                    <p>Carregando conteúdo original...</p>
                  ) : itemContentForDialog ? (
                    <>
                      {selectedReport.type === 'post' && (itemContentForDialog as Post).imageUrl && (
                        <div className="mt-2">
                          <p className="font-medium text-sm mb-1">Imagem Original:</p>
                          <img src={(itemContentForDialog as Post).imageUrl || ""} alt="Imagem do Post Original" className="max-h-40 w-full object-cover rounded-md" />
                        </div>
                      )}
                      {selectedReport.type === 'post' && (itemContentForDialog as Post).documentUrl && (
                        <div className="mt-2">
                          <p className="font-medium text-sm mb-1">Documento Original:</p>
                          <a href={(itemContentForDialog as Post).documentUrl || ""} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                            <FileText className="h-4 w-4" /> {(itemContentForDialog as Post).fileName || "Ver Documento"}
                          </a>
                        </div>
                      )}
                      {selectedReport.type === 'comment' && (itemContentForDialog as Comment).content && (
                        <div className="mt-2">
                          <p className="font-medium text-sm mb-1">Conteúdo do Comentário Original:</p>
                          <p className="whitespace-pre-wrap text-sm border p-2 rounded-md bg-background">{(itemContentForDialog as Comment).content}</p>
                        </div>
                      )}
                      <Button variant="outline" className="mt-4 w-full" onClick={() => navigate(`/social-feed`)}>
                        <Eye className="h-4 w-4 mr-2" /> Ver {selectedReport.type === 'post' ? 'Post' : 'Comentário'} no Feed
                      </Button>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-sm">Conteúdo original do item não disponível ou excluído.</p>
                  )}
                </div>

                <div className="space-y-2 p-3 border rounded-md bg-muted/20">
                  <h4 className="font-semibold">Ações do Administrador</h4>
                  <Select value={selectedReport.status} onValueChange={(value: Report['status']) => handleUpdateStatus(value)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Atualizar Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="reviewed">Revisado</SelectItem>
                      <SelectItem value="dismissed">Ignorar Denúncia</SelectItem>
                      <SelectItem value="action_taken">Ação Tomada</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="destructive" className="w-full mt-2" onClick={() => handleDeleteReportClick(selectedReport)}>
                    <Trash2 className="h-4 w-4 mr-2" /> Excluir Denúncia
                  </Button>
                  {selectedReport.type === 'post' && itemContentForDialog && (
                    <Button variant="destructive" className="w-full mt-2 bg-red-700 hover:bg-red-800" onClick={handleDeleteOriginalPostClick}>
                      <XCircle className="h-4 w-4 mr-2" /> Excluir Post Original
                    </Button>
                  )}
                  {selectedReport.type === 'comment' && itemContentForDialog && (
                    <Button variant="destructive" className="w-full mt-2 bg-red-700 hover:bg-red-800" onClick={handleDeleteOriginalCommentClick}>
                      <XCircle className="h-4 w-4 mr-2" /> Excluir Comentário Original
                    </Button>
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Fechar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Diálogo de Confirmação de Exclusão da Denúncia */}
        <Dialog open={isDeleteReportDialogOpen} onOpenChange={setIsDeleteReportDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão da Denúncia</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir esta denúncia? Esta ação é irreversível.
              </DialogDescription>
            </DialogHeader>
            <p className="py-4">
              Denúncia de <strong>{selectedReport?.reporterName}</strong> sobre o {selectedReport?.type === 'post' ? 'post' : 'comentário'} de <strong>{selectedReport?.itemAuthorName}</strong> (Motivo: {selectedReport?.reason}).
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteReportDialogOpen(false)}>Cancelar</Button>
              <Button variant="destructive" onClick={handleConfirmDeleteReport}>Excluir Denúncia</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Diálogo de Confirmação de Exclusão do Post Original */}
        <Dialog open={isDeletePostDialogOpen} onOpenChange={setIsDeletePostDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão do Post Original</DialogTitle>
              <DialogDescription>
                Esta ação irá **excluir permanentemente o post original** do feed social, incluindo todos os seus comentários e reações. Esta ação é irreversível.
              </DialogDescription>
            </DialogHeader>
            <p className="py-4">
              Você está prestes a excluir o post de <strong>{(itemContentForDialog as Post)?.authorName}</strong> com o conteúdo:
              <br />
              <span className="italic text-muted-foreground line-clamp-3">"{(itemContentForDialog as Post)?.content}"</span>
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeletePostDialogOpen(false)}>Cancelar</Button>
              <Button variant="destructive" onClick={handleConfirmDeleteOriginalPost}>Excluir Post Permanentemente</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* NOVO: Diálogo de Confirmação de Exclusão do Comentário Original */}
        <Dialog open={isDeleteCommentDialogOpen} onOpenChange={setIsDeleteCommentDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão do Comentário Original</DialogTitle>
              <DialogDescription>
                Esta ação irá **excluir permanentemente o comentário original**. Esta ação é irreversível.
              </DialogDescription>
            </DialogHeader>
            <p className="py-4">
              Você está prestes a excluir o comentário de <strong>{(itemContentForDialog as Comment)?.authorName}</strong> com o conteúdo:
              <br />
              <span className="italic text-muted-foreground line-clamp-3">"{(itemContentForDialog as Comment)?.content}"</span>
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteCommentDialogOpen(false)}>Cancelar</Button>
              <Button variant="destructive" onClick={handleConfirmDeleteOriginalComment}>Excluir Comentário Permanentemente</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default ReportManagementPage;