"use client";

import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, Clock, Plane, Send, UserRound, BriefcaseBusiness, MessageSquare, Paperclip, XCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { showSuccess, showError } from "../utils/toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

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

interface ManagerProfile {
  uid: string;
  displayName: string | null;
  email: string;
  photoURL: string | null;
  position: string | null;
}

const HRRequestsPage = () => {
  const { currentUser, userProfile, userRole, submitOvertimeRequest, submitVacationRequest, getUserProfileByUid, getHRRequestsForUser, addReplyToHRRequest, getRepliesForHRRequest } = useAuth();
  const navigate = useNavigate();
  const [requestType, setRequestType] = useState<"overtime" | "vacation">("overtime");
  const [loading, setLoading] = useState(false);
  const [managerProfile, setManagerProfile] = useState<ManagerProfile | null>(null);
  const [userRequests, setUserRequests] = useState<HRRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Reply Dialog State
  const [isReplyDialogOpen, setIsReplyDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<HRRequest | null>(null);
  const [replies, setReplies] = useState<HRRequestReply[]>([]);
  const [replyContent, setReplyContent] = useState("");
  const [replyFile, setReplyFile] = useState<File | null>(null);

  // Overtime states
  const [overtimeDate, setOvertimeDate] = useState<Date | undefined>(new Date());
  const [overtimeHours, setOvertimeHours] = useState("");
  const [overtimeReason, setOvertimeReason] = useState("");

  // Vacation states
  const [vacationStartDate, setVacationStartDate] = useState<Date | undefined>(new Date());
  const [vacationEndDate, setVacationEndDate] = useState<Date | undefined>(new Date());
  const [vacationReason, setVacationReason] = useState("");

  const isManagerOrAdmin = userRole === "manager" || userRole === "admin";

  const fetchUserRequests = useCallback(async () => {
    if (currentUser?.uid) {
      setLoadingRequests(true);
      try {
        const requests = await getHRRequestsForUser(currentUser.uid);
        setUserRequests(requests);
      } catch (error) {
        showError("Erro ao carregar suas solicitações de RH.");
        console.error("Erro ao buscar solicitações de RH:", error);
      } finally {
        setLoadingRequests(false);
      }
    }
  }, [currentUser, getHRRequestsForUser]);

  useEffect(() => {
    const fetchManager = async () => {
      if (userProfile?.managerUid) {
        try {
          const profile = await getUserProfileByUid(userProfile.managerUid);
          setManagerProfile(profile || null);
        } catch (error) {
          console.error("Erro ao buscar perfil do gestor:", error);
          setManagerProfile(null);
        }
      } else {
        setManagerProfile(null);
      }
    };

    fetchManager();
    fetchUserRequests();
  }, [userProfile, getUserProfileByUid, fetchUserRequests]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (requestType === "overtime") {
        if (!overtimeDate || !overtimeHours || !overtimeReason) {
          showError("Por favor, preencha todos os campos para solicitação de horas extras.");
          return;
        }
        await submitOvertimeRequest({
          date: format(overtimeDate, "yyyy-MM-dd"),
          hours: parseInt(overtimeHours),
          reason: overtimeReason,
        });
        setOvertimeHours("");
        setOvertimeReason("");
        setOvertimeDate(new Date());
      } else {
        if (!vacationStartDate || !vacationEndDate || !vacationReason) {
          showError("Por favor, preencha todos os campos para solicitação de férias.");
          return;
        }
        if (vacationStartDate > vacationEndDate) {
          showError("A data de início das férias não pode ser posterior à data de término.");
          return;
        }
        await submitVacationRequest({
          startDate: format(vacationStartDate, "yyyy-MM-dd"),
          endDate: format(vacationEndDate, "yyyy-MM-dd"),
          reason: vacationReason,
        });
        setVacationReason("");
        setVacationStartDate(new Date());
        setVacationEndDate(new Date());
      }
      fetchUserRequests();
    } catch (error: any) {
      showError(`Erro ao submeter solicitação: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReplyDialog = async (request: HRRequest) => {
    setSelectedRequest(request);
    setReplyContent("");
    setReplyFile(null);
    setIsReplyDialogOpen(true);
    try {
      const fetchedReplies = await getRepliesForHRRequest(request.id);
      setReplies(fetchedReplies);
    } catch (error) {
      showError("Erro ao carregar histórico de respostas.");
      setReplies([]);
    }
  };

  const handleSendReply = async () => {
    if (!selectedRequest || !replyContent.trim()) {
      showError("A resposta não pode estar vazia.");
      return;
    }
    setLoading(true);
    try {
      await addReplyToHRRequest(selectedRequest.id, replyContent, replyFile);
      setIsReplyDialogOpen(false);
      fetchUserRequests();
    } catch (error) {
      showError("Erro ao enviar resposta.");
    } finally {
      setLoading(false);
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
    if (!name) return "US";
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + (parts[1]?.charAt(0) || '')).toUpperCase();
  };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Meu RH</h1>
          <p className="text-sm opacity-90">Envie suas solicitações de horas extras e férias.</p>
        </div>

        {isManagerOrAdmin && (
          <Card className="shadow-md mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><BriefcaseBusiness className="h-5 w-5" /> Ações do Gestor/Admin</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">Acesse a página de gerenciamento de solicitações de RH para sua equipe.</p>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2" onClick={() => navigate("/manager-hr-requests")}>
                <BriefcaseBusiness className="h-4 w-4" /> Gerenciar Solicitações de RH
              </Button>
            </CardContent>
          </Card>
        )}

        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5" /> Seu Gestor Direto</CardTitle>
          </CardHeader>
          <CardContent>
            {userProfile?.managerUid ? (
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={managerProfile?.photoURL || undefined} alt={managerProfile?.displayName || "Gestor"} className="object-cover" />
                  <AvatarFallback>{getInitials(managerProfile?.displayName || managerProfile?.email)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-foreground">{managerProfile?.displayName || "Carregando..."}</p>
                  <p className="text-sm text-muted-foreground">{managerProfile?.position || "Cargo não definido"}</p>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">Nenhum gestor direto atribuído ao seu perfil.</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle>Nova Solicitação de RH</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitRequest} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="requestType">Tipo de Solicitação</Label>
                <Select value={requestType} onValueChange={(value: "overtime" | "vacation") => setRequestType(value)}>
                  <SelectTrigger id="requestType"><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overtime">Horas Extras</SelectItem>
                    <SelectItem value="vacation">Férias</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {requestType === "overtime" ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="overtimeDate" className="flex items-center gap-1"><CalendarIcon className="h-4 w-4" /> Data</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant={"outline"} className={cn("w-full justify-start", !overtimeDate && "text-muted-foreground")} disabled={loading}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {overtimeDate ? format(overtimeDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={overtimeDate}
                          onSelect={setOvertimeDate}
                          initialFocus
                          locale={ptBR}
                          captionLayout="dropdown" // Adicionado para seleção de mês/ano
                          fromYear={new Date().getFullYear() - 5} // Exemplo: 5 anos para trás
                          toYear={new Date().getFullYear() + 5} // Exemplo: 5 anos para frente
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="overtimeHours" className="flex items-center gap-1"><Clock className="h-4 w-4" /> Horas</Label>
                    <Input id="overtimeHours" type="number" placeholder="Ex: 4" value={overtimeHours} onChange={(e) => setOvertimeHours(e.target.value)} required disabled={loading} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="overtimeReason">Motivo</Label>
                    <Textarea id="overtimeReason" placeholder="Descreva o motivo..." value={overtimeReason} onChange={(e) => setOvertimeReason(e.target.value)} required disabled={loading} />
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="vacationStartDate" className="flex items-center gap-1"><CalendarIcon className="h-4 w-4" /> Início</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant={"outline"} className={cn("w-full justify-start", !vacationStartDate && "text-muted-foreground")} disabled={loading}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {vacationStartDate ? format(vacationStartDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={vacationStartDate}
                          onSelect={setVacationStartDate}
                          initialFocus
                          locale={ptBR}
                          captionLayout="dropdown" // Adicionado para seleção de mês/ano
                          fromYear={new Date().getFullYear()}
                          toYear={new Date().getFullYear() + 2} // Exemplo: 2 anos para frente
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vacationEndDate" className="flex items-center gap-1"><CalendarIcon className="h-4 w-4" /> Término</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant={"outline"} className={cn("w-full justify-start", !vacationEndDate && "text-muted-foreground")} disabled={loading}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {vacationEndDate ? format(vacationEndDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={vacationEndDate}
                          onSelect={setVacationEndDate}
                          initialFocus
                          locale={ptBR}
                          captionLayout="dropdown" // Adicionado para seleção de mês/ano
                          fromYear={new Date().getFullYear()}
                          toYear={new Date().getFullYear() + 2}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="vacationReason">Motivo</Label>
                    <Textarea id="vacationReason" placeholder="Descreva o motivo..." value={vacationReason} onChange={(e) => setVacationReason(e.target.value)} required disabled={loading} />
                  </div>
                </div>
              )}
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={loading}>
                <Send className="mr-2 h-4 w-4" /> {loading ? "Enviando..." : "Enviar Solicitação"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader><CardTitle>Minhas Solicitações</CardTitle></CardHeader>
          <CardContent>
            {loadingRequests ? <p>Carregando...</p> : userRequests.length === 0 ? <p className="text-muted-foreground">Nenhuma solicitação registrada.</p> : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Período/Data</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Feedback do Gestor</TableHead>
                      <TableHead>Enviado Em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.type === 'overtime' ? 'Horas Extras' : 'Férias'}</TableCell>
                        <TableCell>
                          {request.type === 'overtime' ? request.details.date : `${request.details.startDate} a ${request.details.endDate}`}
                          {request.type === 'overtime' && ` (${request.details.hours}h)`}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(request.status)}>
                            {request.status === 'pending' && 'Pendente'}
                            {request.status === 'approved' && 'Aprovado'}
                            {request.status === 'rejected' && 'Rejeitado'}
                            {request.status === 'feedback_required' && 'Aguardando Feedback'}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">{request.managerFeedback || "N/A"}</TableCell>
                        <TableCell>
                          {request.createdAt && !isNaN(request.createdAt) 
                            ? format(new Date(request.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })
                            : "Data inválida"
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          {request.status === 'feedback_required' && (
                            <Button variant="outline" size="sm" onClick={() => handleOpenReplyDialog(request)}>
                              <MessageSquare className="h-4 w-4 mr-2" /> Responder
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isReplyDialogOpen} onOpenChange={setIsReplyDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Responder ao Feedback</DialogTitle>
              <DialogDescription>Envie informações adicionais ou um anexo para seu gestor.</DialogDescription>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto">
                <div className="space-y-2 p-3 border rounded-md bg-muted/20">
                  <h4 className="font-semibold">Feedback do Gestor</h4>
                  <p className="text-sm text-muted-foreground">{selectedRequest.managerFeedback}</p>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold">Histórico de Conversa</h4>
                  {replies.length > 0 ? (
                    replies.map(reply => (
                      <div key={reply.id} className="flex items-start space-x-3">
                        <Avatar className="h-8 w-8"><AvatarImage src={reply.authorPhotoURL || undefined} /><AvatarFallback>{getInitials(reply.authorName)}</AvatarFallback></Avatar>
                        <div className="flex-1 bg-muted p-3 rounded-lg">
                          <p className="font-semibold text-sm">{reply.authorName}</p>
                          <p className="text-sm">{reply.content}</p>
                          {reply.fileUrl && <a href={reply.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1"><Paperclip className="h-4 w-4" /> {reply.fileName || "Ver Anexo"}</a>}
                          <p className="text-xs text-muted-foreground mt-1">
                            {reply.timestamp && !isNaN(reply.timestamp) 
                              ? format(new Date(reply.timestamp), "dd/MM/yyyy HH:mm", { locale: ptBR })
                              : "Data inválida"
                            }
                          </p>
                        </div>
                      </div>
                    ))
                  ) : <p className="text-sm text-muted-foreground">Nenhuma resposta ainda.</p>}
                </div>
                <div className="space-y-2 pt-4 border-t">
                  <Label htmlFor="replyContent">Sua Resposta</Label>
                  <Textarea id="replyContent" placeholder="Escreva sua resposta..." value={replyContent} onChange={(e) => setReplyContent(e.target.value)} rows={4} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="replyFile">Anexar Arquivo (Opcional)</Label>
                  <Input id="replyFile" type="file" onChange={(e) => setReplyFile(e.target.files ? e.target.files[0] : null)} disabled={loading} />
                  {replyFile && (
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Paperclip className="h-4 w-4" />
                      <span>{replyFile.name}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyFile(null)}><XCircle className="h-4 w-4" /></Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReplyDialogOpen(false)} disabled={loading}>Cancelar</Button>
              <Button onClick={handleSendReply} disabled={loading}>
                <Send className="mr-2 h-4 w-4" /> {loading ? "Enviando..." : "Enviar Resposta"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default HRRequestsPage;