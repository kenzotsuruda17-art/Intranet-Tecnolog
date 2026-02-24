"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { UploadCloud, Save, Trash2, XCircle, Maximize2, Edit } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { format } from "date-fns"; // Import format
import { ptBR } from "date-fns/locale"; // Import ptBR locale

interface BannerDisplayProps {
  isAdmin: boolean;
}

const BannerDisplay: React.FC<BannerDisplayProps> = ({ isAdmin }) => {
  const { getBannerConfig, saveBannerConfig, deleteBannerImage } = useAuth();
  const [bannerConfig, setBannerConfig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // State to control edit dialog

  // Form states for editing
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [buttonText, setButtonText] = useState("");
  const [buttonLink, setButtonLink] = useState("");
  const [bannerHeight, setBannerHeight] = useState<number[]>([250]);
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentDate, setCurrentDate] = useState(""); // NOVO: Estado para a data atual

  useEffect(() => {
    setCurrentDate(format(new Date(), "dd/MM/yyyy", { locale: ptBR }));
  }, []);

  const fetchBanner = async () => {
    setLoading(true);
    try {
      const config = await getBannerConfig();
      setBannerConfig(config);
      // Populate form states when config is fetched
      setTitle(config?.title || "");
      setSubtitle(config?.subtitle || "");
      setButtonText(config?.buttonText || "");
      setButtonLink(config?.buttonLink || "");
      setBannerHeight([config?.bannerHeight || 250]);
      setImagePreview(config?.imageUrl || null);
    } catch (error) {
      console.error("Erro ao carregar configuração do banner:", error);
      showError("Erro ao carregar configuração do banner.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanner();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    } else {
      setNewImageFile(null);
      setImagePreview(bannerConfig?.imageUrl || null); // Revert to existing image if no new file selected
    }
  };

  const handleRemoveImage = async () => {
    if (!isAdmin) return;
    setIsSaving(true);
    try {
      await deleteBannerImage();
      setNewImageFile(null);
      setImagePreview(null);
      showSuccess("Imagem do banner removida com sucesso!");
      fetchBanner(); // Refetch to update state
    } catch (error: any) {
      showError(`Erro ao remover imagem: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBanner = async () => {
    if (!isAdmin) return;
    setIsSaving(true);
    try {
      await saveBannerConfig({
        title,
        subtitle,
        buttonText,
        buttonLink,
        bannerHeight: bannerHeight[0],
        file: newImageFile,
        removeExistingImage: newImageFile === null && bannerConfig?.imageUrl !== null && imagePreview === null, // Only remove if no new file and existing was cleared
      });
      setIsEditing(false); // Close dialog after saving
      fetchBanner(); // Refetch to update state
    } catch (error: any) {
      showError(`Erro ao salvar banner: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="relative w-full h-48 md:h-64 lg:h-80 rounded-lg overflow-hidden mb-8 shadow-lg">
        <Skeleton className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
          <Skeleton className="h-8 w-3/4 mb-2" />
          <Skeleton className="h-5 w-1/2 mb-4" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    );
  }

  const currentBannerImageUrl = bannerConfig?.imageUrl;
  const displayImageUrl = newImageFile ? URL.createObjectURL(newImageFile) : currentBannerImageUrl;

  return (
    <div
      className="relative w-full rounded-lg overflow-hidden mb-8 shadow-lg bg-cover bg-center"
      style={{
        backgroundImage: displayImageUrl ? `url(${displayImageUrl})` : 'linear-gradient(to right, #1c64be, #1d83b6)',
        height: `${bannerHeight[0]}px`,
      }}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
        {/* Removido: Lógica de exibição de título/subtítulo/saudação */}
        {buttonText && buttonLink && (
          <Button asChild className="bg-white text-[#1c64be] hover:bg-gray-100 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700">
            <a href={buttonLink} target="_blank" rel="noopener noreferrer">
              {buttonText}
            </a>
          </Button>
        )}
      </div>

      {/* NOVO: Data atual no canto inferior esquerdo, visível apenas para não-admins */}
      {!isAdmin && (
        <div className="absolute bottom-4 left-4 text-white text-lg font-bold bg-black/50 px-3 py-1 rounded-md shadow-lg">
          Hoje é {currentDate}
        </div>
      )}

      {isAdmin && (
        <div className="absolute top-4 right-4 flex gap-2">
          <Button variant="secondary" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
            <UploadCloud className="h-4 w-4" />
            <span className="sr-only">Upload de Imagem</span>
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*"
            disabled={isSaving}
          />
          <Button variant="secondary" size="icon" onClick={() => setIsEditing(true)} disabled={isSaving}>
            <Edit className="h-4 w-4" />
            <span className="sr-only">Editar Banner</span>
          </Button>
          <Button variant="destructive" size="icon" onClick={handleRemoveImage} disabled={isSaving || !currentBannerImageUrl}>
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Remover Banner</span>
          </Button>
        </div>
      )}

      {/* Edit Banner Dialog - Renderizado apenas se o usuário for administrador */}
      {isAdmin && (
        <Dialog open={isEditing} onOpenChange={setIsEditing}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Editar Banner</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="editBannerTitle">Título do Banner</Label>
                <Input id="editBannerTitle" value={title} onChange={(e) => setTitle(e.target.value)} disabled={isSaving} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editBannerSubtitle">Subtítulo do Banner</Label>
                <Textarea id="editBannerSubtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={isSaving} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editButtonText">Texto do Botão (Opcional)</Label>
                <Input id="editButtonText" value={buttonText} onChange={(e) => setButtonText(e.target.value)} disabled={isSaving} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editButtonLink">Link do Botão (Opcional)</Label>
                <Input id="editButtonLink" value={buttonLink} onChange={(e) => setButtonLink(e.target.value)} disabled={isSaving} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editBannerHeight" className="flex items-center gap-1">
                  <Maximize2 className="h-4 w-4 text-muted-foreground" /> Altura do Banner (px): {bannerHeight[0]}
                </Label>
                <Slider
                  id="editBannerHeight"
                  min={150}
                  max={500}
                  step={10}
                  value={bannerHeight}
                  onValueChange={setBannerHeight}
                  disabled={isSaving}
                  className="w-[60%]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editBannerImage">Imagem de Fundo (Opcional)</Label>
                <Input
                  id="editBannerImage"
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*"
                  disabled={isSaving}
                />
                {imagePreview && (
                  <div className="relative mt-2">
                    <img src={imagePreview} alt="Pré-visualização" className="max-h-40 w-full object-cover rounded-md" />
                    <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => { setNewImageFile(null); setImagePreview(null); }} disabled={isSaving}>
                      <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancelar</Button>
              <Button onClick={handleSaveBanner} disabled={isSaving}>
                <Save className="mr-2 h-4 w-4" /> {isSaving ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default BannerDisplay;