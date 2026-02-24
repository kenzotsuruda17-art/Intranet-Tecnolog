"use client";

import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, XCircle, MessageSquare, Eye, BriefcaseBusiness, Paperclip } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface HRRequest {
  id: string;
  requesterUid: string;
  requesterName: string;
  requesterEmail: string;
  type: 'overtime' | 'vacation';
  status: 'pending' | 'approved' | 'rejected' | 'feedback_required';
  details: {
    date?: string;
    hours?: number;
    startDate?: string;
    endDate?: string;
    reason: string;
  };
  managerUid: string | null;
  managerFeedback?: string | null;
  createdAt: number;
}

interface HRRequestReply {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  content: string;
  fileUrl?: string | null;
  fileName?: string | null;
  timestamp: number;
}

const ManagerHRRequestsPage = () => {
  const { currentUser, userRole, getHRRequestsForManager, getAllHRRequests, updateHRRequestStatus, getRepliesForHRRequest } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState<HRRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<HRRequest | null>(null);
  const [replies, setReplies] = useState<HRRequestReply[]>([]);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const isManager = userRole === "manager";
  const isAdmin = userRole === "admin";

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      let fetchedRequests: HRRequest[] = [];
      if (isAdmin) {
        fetchedRequests = await getAllHRRequests();
      } else if (isManager && currentUser?.uid) {
        fetchedRequests = await getHRRequestsForManager(currentUser.uid);
      }
      setRequests(fetchedRequests);
    } catch (error) {
      console.error("Erro ao buscar solicitações de RH:", error);
      showError("Erro ao carregar solicitações de RH.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isManager, currentUser?.uid, getHRRequestsForManager, getAllHRRequests]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleViewDetails = async (request: HRRequest) => {
    setSelectedRequest(request);
    setFeedbackText(""); // Limpa o feedback ao abrir
    setIsDetailsDialogOpen(true);
    try {
      const fetchedReplies = await getRepliesForHRRequest(request.id);
      setReplies(fetchedReplies);
    } catch (error) {
      showError("Erro ao carregar histórico de respostas.");
      setReplies([]);
    }
  };

  const handleUpdateStatus = async (status: HRRequest['status']) => {
    if (!selectedRequest) return;
    if (status === 'feedback_required' && !feedbackText.trim()) {
      showError("Por favor, escreva o feedback antes de solicitar ajustes.");
      return;
    }
    setIsUpdatingStatus(true);
    try {
      await updateHRRequestStatus(selectedRequest.id, status, feedbackText.trim() || undefined);
      setIsDetailsDialogOpen(false);
      fetchRequests();
    } catch (error: any) {
      showError(`Erro ao atualizar status: ${error.message}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'approved':
        return 'default';
      case 'rejected':
        return 'destructive';
      case 'feedback_required':
        return 'outline';
      case 'pending':
      default:
        return 'secondary';
    }
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "??";
    const parts = name.split(' ');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Gerenciamento de Solicitações de RH</h1>
          <p className="text-sm opacity-90 text-center">
            {isAdmin ? "Visualize e gerencie todas as solicitações de RH." : "Visualize e gerencie as solicitações de RH da sua equipe."}
          </p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BriefcaseBusiness className="h-5 w-5" /> Solicitações
            </CardTitle>
            <CardDescription>
              {isAdmin ? "Todas as solicitações de horas extras e férias." : "Solicitações de horas extras e férias da sua equipe."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando solicitações...</p>
            ) : requests.length === 0 ? (
              <p className="text-muted-foreground">Nenhuma solicitação de RH encontrada.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Solicitante</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Período/Data</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Enviado Em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.requesterName}</TableCell>
                        <TableCell>{request.type === 'overtime' ? 'Horas Extras' : 'Férias'}</TableCell>
                        <TableCell>
                          {request.type === 'overtime'
                            ? request.details.date
                            : `${request.details.startDate} a ${request.details.endDate}`}
                          {request.type === 'overtime' && request.details.hours && ` (${request.details.hours}h)`}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(request.status)}>
                            {request.status === 'pending' && 'Pendente'}
                            {request.status === 'approved' && 'Aprovado'}
                            {request.status === 'rejected' && 'Rejeitado'}
                            {request.status === 'feedback_required' && 'Aguardando Feedback'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {request.createdAt && !isNaN(request.createdAt) 
                            ? format(new Date(request.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })
                            : "Data inválida"
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewDetails(request)}>
                            <Eye className="h-4 w-4 mr-2" /> Detalhes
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

        <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Detalhes da Solicitação</DialogTitle>
              <DialogDescription>Revise a solicitação e o histórico de interações.</DialogDescription>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto">
                {/* Detalhes da Solicitação */}
                <div className="space-y-2 p-3 border rounded-md">
                  <h4 className="font-semibold">Detalhes</h4>
                  <p><strong>Solicitante:</strong> {selectedRequest.requesterName}</p>
                  <p><strong>Tipo:</strong> {selectedRequest.type === 'overtime' ? 'Horas Extras' : 'Férias'}</p>
                  <p><strong>Período/Data:</strong> {selectedRequest.type === 'overtime' ? selectedRequest.details.date : `${selectedRequest.details.startDate} a ${selectedRequest.details.endDate}`}</p>
                  <p><strong>Motivo:</strong> {selectedRequest.details.reason}</p>
                </div>

                {/* Histórico de Respostas */}
                <div className="space-y-3">
                  <h4 className="font-semibold">Histórico de Conversa</h4>
                  {replies.length > 0 ? (
                    replies.map(reply => (
                      <div key={reply.id} className="flex items-start space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={reply.authorPhotoURL || undefined} />
                          <AvatarFallback>{getInitials(reply.authorName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 bg-muted p-3 rounded-lg">
                          <p className="font-semibold text-sm">{reply.authorName}</p>
                          <p className="text-sm">{reply.content}</p>
                          {reply.fileUrl && (
                            <a href={reply.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1">
                              <Paperclip className="h-4 w-4" /> {reply.fileName || "Ver Anexo"}
                            </a>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {reply.timestamp && !isNaN(reply.timestamp) 
                              ? format(new Date(reply.timestamp), "dd/MM/yyyy HH:mm", { locale: ptBR })
                              : "Data inválida"
                            }
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Nenhuma resposta ainda.</p>
                  )}
                </div>

                {/* Ação do Gestor */}
                {selectedRequest.status !== 'approved' && selectedRequest.status !== 'rejected' && (
                  <div className="space-y-2 pt-4 border-t">
                    <Label htmlFor="feedbackText">Seu Feedback / Ação</Label>
                    <Textarea
                      id="feedbackText"
                      placeholder="Escreva um feedback para o solicitante..."
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      rows={3}
                      disabled={isUpdatingStatus}
                    />
                  </div>
                )}
              </div>
            )}
            <DialogFooter className="flex flex-col sm:flex-row sm:justify-end sm:space-x-2 pt-4">
              <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)} disabled={isUpdatingStatus}>
                Fechar
              </Button>
              {selectedRequest?.status !== 'approved' && selectedRequest?.status !== 'rejected' && (
                <>
                  <Button variant="secondary" onClick={() => handleUpdateStatus('feedback_required')} disabled={isUpdatingStatus}>
                    <MessageSquare className="h-4 w-4 mr-2" /> {isUpdatingStatus ? "Enviando..." : "Solicitar Ajustes"}
                  </Button>
                  <Button variant="destructive" onClick={() => handleUpdateStatus('rejected')} disabled={isUpdatingStatus}>
                    <XCircle className="h-4 w-4 mr-2" /> {isUpdatingStatus ? "Rejeitando..." : "Rejeitar"}
                  </Button>
                  <Button onClick={() => handleUpdateStatus('approved')} disabled={isUpdatingStatus}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> {isUpdatingStatus ? "Aprovando..." : "Aprovar"}
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default ManagerHRRequestsPage;