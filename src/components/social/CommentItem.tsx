"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { XCircle, Heart, MessageCircle, MoreHorizontal, Flag } from "lucide-react"; // Adicionado Flag
import { safeFormatDistanceToNow } from "../../utils/dateUtils";
import { cn } from "@/lib/utils";
import { UserProfile, useAuth } from "../../context/AuthContext"; // Importado useAuth
import { showError, showSuccess } from "../../utils/toast"; // Adicionado import para showError e showSuccess
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"; // Importado DropdownMenu components
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"; // Importado Dialog components
import { Label } from "@/components/ui/label"; // Importado Label
import { Textarea } from "@/components/ui/textarea"; // Importado Textarea

interface Comment {
  id: string;
  authorUid: string;
  authorName: string; // Manter para fallback ou se o perfil não for encontrado
  authorPhotoURL: string | null; // Manter para fallback ou se o perfil não for encontrado
  content: string;
  timestamp: number;
  likeCount?: number;
  parentId?: string;
  replyToAuthorName?: string;
}

// NOVO: Motivos de denúncia (duplicado do PostItem para auto-suficiência do componente)
const reportReasons = [
  "Assédio", "Fraude ou golpe", "Spam", "Desinformação", "Discurso de ódio",
  "Ameaças ou violência", "Auto-mutilação", "Conteúdo gráfico", "Organizações perigosas ou extremistas",
  "Conteúdo sexual", "Conta falsa", "Conta invadida", "Exploração infantil",
  "Produtos e serviços ilegais", "Violação de direitos autorais"
];

interface CommentItemProps {
  comment: Comment;
  postId: string;
  currentUserUid: string | undefined;
  currentUserProfile: UserProfile | null;
  isAdmin: boolean;
  getInitials: (email: string | null) => string;
  onDeleteComment: (commentId: string) => void;
  onReply: (commentId: string, authorName: string) => void;
  toggleCommentReaction: (postId: string, commentId: string) => Promise<{ newLikeCount: number; userReaction: 'heart' | null }>;
  getCommentReaction: (postId: string, commentId: string, userId: string) => Promise<'heart' | null>;
  reportComment: ( // NOVO: Adicionado prop para denunciar comentário
    postId: string,
    commentId: string,
    reason: string,
    additionalInfo?: string
  ) => Promise<void>;
}

const CommentItem: React.FC<CommentItemProps> = React.memo(
  ({ comment, postId, currentUserUid, currentUserProfile, isAdmin, getInitials, onDeleteComment, onReply, toggleCommentReaction, getCommentReaction, reportComment }) => {
    const { getUserProfileByUid } = useAuth(); // Usar useAuth para obter a função
    const [currentLikeCount, setCurrentLikeCount] = useState(comment.likeCount || 0);
    const [userCommentReaction, setUserCommentReaction] = useState<'heart' | null>(null);
    const [commentAuthorProfile, setCommentAuthorProfile] = useState<UserProfile | null>(null); // Estado para o perfil do autor do comentário

    // NOVO: Estados para o diálogo de denúncia de comentário
    const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
    const [selectedReportReason, setSelectedReportReason] = useState<string | null>(null);
    const [additionalReportInfo, setAdditionalReportInfo] = useState("");
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);

    // Efeito para buscar o perfil do autor do comentário
    useEffect(() => {
      const fetchAuthorProfile = async () => {
        if (comment.authorUid) {
          const profile = await getUserProfileByUid(comment.authorUid);
          setCommentAuthorProfile(profile);
        }
      };
      fetchAuthorProfile();
    }, [comment.authorUid, getUserProfileByUid]);

    useEffect(() => {
      const fetchUserCommentReaction = async () => {
        if (currentUserUid) {
          const reaction = await getCommentReaction(postId, comment.id, currentUserUid);
          setUserCommentReaction(reaction);
        }
      };
      fetchUserCommentReaction();
    }, [postId, comment.id, currentUserUid, getCommentReaction]);

    const handleToggleCommentReaction = useCallback(async () => {
      if (!currentUserUid) {
        showError("Você precisa estar logado para reagir.");
        return;
      }

      // Store current state for potential rollback
      const prevUserCommentReaction = userCommentReaction;
      const prevCurrentLikeCount = currentLikeCount;

      // Optimistically update UI
      let optimisticUserCommentReaction: 'heart' | null;
      let optimisticCurrentLikeCount = currentLikeCount;

      if (userCommentReaction === 'heart') {
        // User is un-reacting
        optimisticUserCommentReaction = null;
        optimisticCurrentLikeCount = Math.max(0, optimisticCurrentLikeCount - 1);
      } else {
        // User is reacting
        optimisticUserCommentReaction = 'heart';
        optimisticCurrentLikeCount += 1;
      }

      setUserCommentReaction(optimisticUserCommentReaction);
      setCurrentLikeCount(optimisticCurrentLikeCount);

      try {
        await toggleCommentReaction(postId, comment.id);
        // If successful, UI is already updated optimistically, no further action needed here.
      } catch (error) {
        // If API call fails, revert UI to previous state
        setUserCommentReaction(prevUserCommentReaction);
        setCurrentLikeCount(prevCurrentLikeCount);
        showError("Falha ao reagir ao comentário. Tente novamente."); // Specific error message
        console.error("Erro ao alternar reação do comentário:", error);
      }
    }, [postId, comment.id, currentUserUid, userCommentReaction, currentLikeCount, toggleCommentReaction]);

    // NOVO: Funções para denúncia de comentário
    const handleReportClick = () => {
      setSelectedReportReason(null);
      setAdditionalReportInfo("");
      setIsReportDialogOpen(true);
    };

    const handleSelectReportReason = (reason: string) => {
      setSelectedReportReason(reason);
    };

    const handleSubmitReport = async () => {
      if (!selectedReportReason) {
        showError("Por favor, selecione um motivo para a denúncia.");
        return;
      }
      setIsSubmittingReport(true);
      try {
        await reportComment(postId, comment.id, selectedReportReason, additionalReportInfo);
        setIsReportDialogOpen(false);
        showSuccess("Denúncia de comentário enviada com sucesso!");
      } catch (error) {
        console.error("Erro ao enviar denúncia de comentário:", error);
        showError("Falha ao enviar denúncia de comentário.");
      } finally {
        setIsSubmittingReport(false);
      }
    };

    const displayAuthorName = commentAuthorProfile?.displayName || comment.authorName || "Usuário Desconhecido";
    const displayAuthorPhoto = commentAuthorProfile?.photoURL || comment.authorPhotoURL || undefined;
    const displayAuthorEmail = commentAuthorProfile?.email || null;


    return (
      <div className={cn("flex items-start space-x-3", comment.parentId && "ml-8")}>
        <Avatar className="h-8 w-8">
          <AvatarImage src={displayAuthorPhoto} alt={displayAuthorName} className="object-cover" loading="lazy" />
          <AvatarFallback>{getInitials(displayAuthorEmail || displayAuthorName)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 bg-muted p-3 rounded-lg">
          <div className="flex items-center justify-between">
            <Link to={`/users/${comment.authorUid}`} className="font-semibold text-sm hover:underline">
              {displayAuthorName}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Mais opções</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(currentUserUid === comment.authorUid || isAdmin) && (
                  <DropdownMenuItem onClick={() => onDeleteComment(comment.id)}>
                    <XCircle className="h-4 w-4 mr-2 text-destructive" /> Excluir comentário
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleReportClick}>
                  <Flag className="h-4 w-4 mr-2 text-destructive" /> Denunciar Comentário
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="text-sm">
            {comment.replyToAuthorName && (
              <span className="text-blue-600 dark:text-blue-400 font-medium mr-1">@{comment.replyToAuthorName}</span>
            )}
            {comment.content}
          </p>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span>{safeFormatDistanceToNow(comment.timestamp)}</span>
            {currentUserUid && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn("h-6 px-2", userCommentReaction === 'heart' ? "text-red-500 hover:text-red-600" : "hover:text-foreground")}
                  onClick={handleToggleCommentReaction}
                >
                  <Heart className={cn("h-4 w-4 mr-1", userCommentReaction === 'heart' ? "fill-red-500" : "")} />
                  {currentLikeCount > 0 && <span className="text-foreground">{currentLikeCount}</span>}
                  <span className="sr-only">{userCommentReaction === 'heart' ? 'Descurtir' : 'Curtir'}</span>
                </Button>
                <Button variant="ghost" size="sm" className="h-6 px-2 hover:text-foreground" onClick={() => onReply(comment.id, displayAuthorName)}>
                  <MessageCircle className="h-4 w-4 mr-1" /> Responder
                </Button>
              </>
            )}
          </div>
        </div>

        {/* NOVO: Diálogo de Denúncia de Comentário */}
        <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Denunciar este comentário</DialogTitle>
              <DialogDescription>
                Selecione o motivo da denúncia e adicione informações adicionais, se necessário.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <Label className="text-base">Selecione nossa política aplicável</Label>
              <div className="flex flex-wrap gap-2">
                {reportReasons.map((reason) => (
                  <Button
                    key={reason}
                    variant={selectedReportReason === reason ? "default" : "outline"}
                    onClick={() => handleSelectReportReason(reason)}
                    disabled={isSubmittingReport}
                  >
                    {reason}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="additionalInfo">Informações Adicionais (Opcional)</Label>
                <Textarea
                  id="additionalInfo"
                  placeholder="Descreva mais detalhes sobre a denúncia..."
                  value={additionalReportInfo}
                  onChange={(e) => setAdditionalReportInfo(e.target.value)}
                  rows={3}
                  maxLength={500}
                  disabled={isSubmittingReport}
                />
                <p className="text-xs text-muted-foreground text-right mt-1">
                  {additionalReportInfo.length}/500
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReportDialogOpen(false)} disabled={isSubmittingReport}>Cancelar</Button>
              <Button onClick={handleSubmitReport} disabled={isSubmittingReport || !selectedReportReason}>
                {isSubmittingReport ? "Enviando..." : "Denunciar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }
);

export default CommentItem;