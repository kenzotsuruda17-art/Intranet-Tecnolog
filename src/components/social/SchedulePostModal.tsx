import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { CalendarIcon, Image as ImageIcon, FileText, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { showError } from "../../utils/toast";

interface SchedulePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (content: string, scheduledDate: Date, file?: File | null, fileType?: 'image' | 'document' | null) => Promise<void>;
  userPhotoURL: string | null;
  userName: string;
  getInitials: (email: string | null) => string;
}

const SchedulePostModal: React.FC<SchedulePostModalProps> = ({
  isOpen,
  onClose,
  onSchedule,
  userPhotoURL,
  userName,
  getInitials,
}) => {
  const [content, setContent] = useState("");
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(undefined);
  const [scheduledTime, setScheduledTime] = useState("12:00");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'document' | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const POST_CHAR_LIMIT = 3000;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (selectedFile.type.startsWith('image/')) {
        setFileType('image');
        setFilePreview(URL.createObjectURL(selectedFile));
      } else {
        setFileType('document');
        setFilePreview(null);
      }
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setFilePreview(null);
    setFileType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSchedule = async () => {
    if (!content.trim() && !file) {
      showError("O post não pode estar vazio e sem arquivo.");
      return;
    }

    if (!scheduledDate) {
      showError("Selecione uma data para agendar o post.");
      return;
    }

    // Combina data e hora
    const [hours, minutes] = scheduledTime.split(':').map(Number);
    const finalDate = new Date(scheduledDate);
    finalDate.setHours(hours, minutes, 0, 0);

    // Valida se a data é futura
    if (finalDate.getTime() <= Date.now()) {
      showError("A data de agendamento deve ser no futuro.");
      return;
    }

    setIsScheduling(true);
    try {
      await onSchedule(content, finalDate, file, fileType);
      // Reset form
      setContent("");
      setScheduledDate(undefined);
      setScheduledTime("12:00");
      handleRemoveFile();
      onClose();
    } catch (error) {
      console.error("Erro ao agendar post:", error);
    } finally {
      setIsScheduling(false);
      setUploadProgress(0);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agendar Novo Post</DialogTitle>
          <DialogDescription>
            Crie um post para ser publicado automaticamente em uma data futura
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Preview do autor */}
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={userPhotoURL || undefined} alt={userName} className="object-cover" />
              <AvatarFallback>{getInitials(userName)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{userName}</p>
              <p className="text-xs text-muted-foreground">Post agendado</p>
            </div>
          </div>

          {/* Conteúdo do post */}
          <div className="space-y-2">
            <Label htmlFor="post-content">Conteúdo do Post</Label>
            <Textarea
              id="post-content"
              placeholder="O que você gostaria de compartilhar?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="resize-none min-h-[120px]"
              maxLength={POST_CHAR_LIMIT}
            />
            <p className="text-xs text-muted-foreground text-right">
              {content.length}/{POST_CHAR_LIMIT}
            </p>
          </div>

          {/* Preview de arquivo */}
          {filePreview && fileType === 'image' && (
            <div className="relative">
              <img src={filePreview} alt="Preview" className="max-h-60 w-full object-cover rounded-md" />
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2 h-6 w-6"
                onClick={handleRemoveFile}
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </div>
          )}

          {file && fileType === 'document' && (
            <div className="relative flex items-center space-x-2 p-2 border rounded-md bg-muted">
              <FileText className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium flex-1">{file.name}</span>
              <Button
                variant="destructive"
                size="icon"
                className="h-6 w-6"
                onClick={handleRemoveFile}
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Botão de adicionar mídia */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full"
            >
              <ImageIcon className="mr-2 h-4 w-4" /> Adicionar Mídia
            </Button>
          </div>

          {/* Seletor de data */}
          <div className="space-y-2">
            <Label>Data de Publicação</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !scheduledDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {scheduledDate ? format(scheduledDate, "PPP", { locale: ptBR }) : "Selecione uma data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={scheduledDate}
                  onSelect={setScheduledDate}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  initialFocus
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Seletor de hora */}
          <div className="space-y-2">
            <Label htmlFor="scheduled-time">Hora de Publicação</Label>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <Input
                id="scheduled-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>

          {/* Progress bar durante upload */}
          {uploadProgress > 0 && uploadProgress < 100 && (
            <Progress value={uploadProgress} className="w-full h-2.5" />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isScheduling}>
            Cancelar
          </Button>
          <Button onClick={handleSchedule} disabled={isScheduling || (!content.trim() && !file)}>
            {isScheduling ? "Agendando..." : "Agendar Post"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SchedulePostModal;
