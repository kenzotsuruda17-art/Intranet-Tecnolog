"use client";

import React, { useState, useRef, useEffect } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, User, Mail, Briefcase, Building, CalendarDays, FileText, Users, AtSign, Info, Cake } from "lucide-react"; // Adicionado ícone Info e Cake
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import { ptBR } from "date-fns/locale"; // Importar locale ptBR
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importar Tabs
import { Textarea } from "@/components/ui/textarea"; // Importar Textarea
import { compressProfileImage, isValidImageFile, isValidImageSize } from "../utils/imageCompression";

const MyProfile = () => {
  const { currentUser, userProfile, userRole, loadingAuth, updateUserProfile, uploadProfilePicture } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(userProfile?.displayName || "");
  const [department, setDepartment] = useState(userProfile?.department || "");
  const [position, setPosition] = useState(userProfile?.position || "");
  const [admissionDate, setAdmissionDate] = useState<Date | undefined>(
    userProfile?.admissionDate ? new Date(userProfile.admissionDate) : undefined
  );
  const [birthday, setBirthday] = useState<Date | undefined>( // NOVO: Estado para a data de aniversário
    userProfile?.birthday ? new Date(userProfile.birthday) : undefined
  );
  const [behavioralProfile, setBehavioralProfile] = useState(userProfile?.behavioralProfile || "");
  const [teamsEmail, setTeamsEmail] = useState(userProfile?.teamsEmail || "");
  const [aboutMe, setAboutMe] = useState(userProfile?.aboutMe || ""); // NOVO: Estado para 'Sobre Mim'
  const [loading, setLoading] = useState(false);

  const isAdmin = userRole === "admin";
  const isManager = userRole === "manager";
  const isUser = userRole === "user";

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.displayName || "");
      setDepartment(userProfile.department || "");
      setPosition(userProfile.position || "");
      setAdmissionDate(userProfile.admissionDate ? new Date(userProfile.admissionDate) : undefined);
      setBirthday(userProfile.birthday ? new Date(userProfile.birthday) : undefined); // NOVO: Atualiza estado de aniversário
      setBehavioralProfile(userProfile.behavioralProfile || "");
      setTeamsEmail(userProfile.teamsEmail || "");
      setAboutMe(userProfile.aboutMe || ""); // NOVO: Atualiza estado de 'Sobre Mim'
    }
  }, [userProfile]);

  const getInitials = (email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validações
    if (!isValidImageFile(file)) {
      showError("Por favor, selecione uma imagem válida (JPEG, PNG, WebP ou GIF)");
      return;
    }

    if (!isValidImageSize(file, 10)) {
      showError("A imagem é muito grande. O tamanho máximo é 10MB");
      return;
    }

    setLoading(true);
    try {
      showSuccess("Otimizando imagem... Aguarde.");
      
      // Comprime a imagem antes do upload
      const compressedFile = await compressProfileImage(file);
      
      // Faz o upload da imagem comprimida
      await uploadProfilePicture(compressedFile);
      
      showSuccess("Foto de perfil atualizada com sucesso!");
    } catch (error) {
      console.error("Erro ao fazer upload da foto:", error);
      showError("Erro ao atualizar foto de perfil. Tente novamente.");
    } finally {
      setLoading(false);
      // Limpa o input para permitir selecionar a mesma imagem novamente
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveChanges = async () => {
    setLoading(true);
    try {
      // Apenas admins podem editar todos os campos
      if (isAdmin) {
        await updateUserProfile({
          displayName: fullName,
          department,
          position,
          admissionDate: admissionDate ? format(admissionDate, "yyyy-MM-dd") : null,
          birthday: birthday ? format(birthday, "yyyy-MM-dd") : null, // NOVO: Salva a data de aniversário
          behavioralProfile,
          teamsEmail,
          aboutMe,
        });
      } else {
        // Usuários e gestores só podem editar 'aboutMe' e foto (foto já é tratada separadamente)
        await updateUserProfile({
          aboutMe,
        });
      }
      showSuccess("Alterações salvas com sucesso!");
    } catch (error) {
      showError("Erro ao salvar alterações.");
      console.error("Erro ao salvar alterações:", error);
    } finally {
      setLoading(false);
    }
  };

  // Verificação de carregamento
  if (loadingAuth || !userProfile) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Carregando perfil...</p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Meu Perfil</h1>
          <p className="text-sm opacity-90">Gerencie suas informações pessoais e configurações</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Foto de Perfil */}
          <Card className="col-span-1 flex flex-col items-center p-6 shadow-md">
            <CardHeader className="w-full text-center pb-4">
              <CardTitle className="text-lg font-semibold flex items-center justify-center gap-2">
                <Camera className="h-5 w-5" /> Foto de Perfil
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center w-full">
              <div className="relative mb-4">
                <Avatar className="h-32 w-32 border-4 border-primary/20">
                  <AvatarImage src={currentUser?.photoURL || undefined} alt={currentUser?.email || "User"} className="object-cover" />
                  <AvatarFallback className="bg-primary/10 text-primary text-4xl font-bold">
                    {getInitials(currentUser?.email)}
                  </AvatarFallback>
                </Avatar>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute bottom-0 right-0 h-8 w-8 rounded-full"
                  onClick={handleImageClick}
                  disabled={loading}
                >
                  <Camera className="h-4 w-4" />
                  <span className="sr-only">Alterar foto</span>
                </Button>
              </div>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleImageClick} disabled={loading}>
                {loading ? "Carregando..." : "Alterar Foto"}
              </Button>
            </CardContent>
          </Card>

          {/* Informações Pessoais e Sobre Mim */}
          <Card className="col-span-2 p-6 shadow-md">
            <Tabs defaultValue="personal-info" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="personal-info" className="flex items-center gap-2">
                  <User className="h-4 w-4" /> Informações Pessoais
                </TabsTrigger>
                <TabsTrigger value="about-me" className="flex items-center gap-2">
                  <Info className="h-4 w-4" /> Sobre Mim
                </TabsTrigger>
              </TabsList>
              <TabsContent value="personal-info" className="mt-4">
                <CardHeader className="pb-4 px-0">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <User className="h-5 w-5" /> Informações Pessoais
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 px-0">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="flex items-center gap-1">
                      <User className="h-4 w-4 text-muted-foreground" /> Nome Completo
                    </Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={!isAdmin || loading} // Apenas admin pode editar
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-1">
                      <Mail className="h-4 w-4 text-muted-foreground" /> Email
                    </Label>
                    <Input id="email" type="email" defaultValue={currentUser?.email || ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department" className="flex items-center gap-1">
                      <Building className="h-4 w-4 text-muted-foreground" /> Departamento
                    </Label>
                    <Input
                      id="department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      disabled={!isAdmin || loading} // Apenas admin pode editar
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="position" className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4 text-muted-foreground" /> Cargo
                    </Label>
                    <Input
                      id="position"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      disabled={!isAdmin || loading} // Apenas admin pode editar
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admissionDate" className="flex items-center gap-1">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" /> Data de Admissão
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !admissionDate && "text-muted-foreground"
                          )}
                          disabled={!isAdmin || loading} // Apenas admin pode editar
                        >
                          <CalendarDays className="mr-2 h-4 w-4" />
                          {admissionDate ? format(admissionDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={admissionDate}
                          onSelect={setAdmissionDate}
                          initialFocus
                          captionLayout="dropdown" // Adicionado para seleção de mês/ano
                          fromYear={1900} // Opcional: Define o ano inicial para o dropdown
                          toYear={new Date().getFullYear()} // Opcional: Define o ano final para o dropdown
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="birthday" className="flex items-center gap-1"> {/* NOVO: Campo de aniversário */}
                      <Cake className="h-4 w-4 text-muted-foreground" /> Data de Aniversário
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !birthday && "text-muted-foreground"
                          )}
                          disabled={!isAdmin || loading} // Apenas admin pode editar
                        >
                          <Cake className="mr-2 h-4 w-4" />
                          {birthday ? format(birthday, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={birthday}
                          onSelect={setBirthday}
                          initialFocus
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={new Date().getFullYear()}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="behavioralProfile" className="flex items-center gap-1">
                      <FileText className="h-4 w-4 text-muted-foreground" /> Perfil Comportamental
                    </Label>
                    <Input
                      id="behavioralProfile"
                      value={behavioralProfile}
                      onChange={(e) => setBehavioralProfile(e.target.value)}
                      disabled={!isAdmin || loading} // Apenas admin pode editar
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teamsEmail" className="flex items-center gap-1">
                      <AtSign className="h-4 w-4 text-muted-foreground" /> Email do Teams
                    </Label>
                    <Input
                      id="teamsEmail"
                      type="email"
                      placeholder="tecno.unidade.nome.sobrenome@outlook.com"
                      value={teamsEmail}
                      onChange={(e) => setTeamsEmail(e.target.value)}
                      disabled={!isAdmin || loading} // Apenas admin pode editar
                    />
                  </div>
                </CardContent>
              </TabsContent>
              <TabsContent value="about-me" className="mt-4">
                <CardHeader className="pb-4 px-0">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Info className="h-5 w-5" /> Sobre Mim
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                  <div className="space-y-2">
                    <Label htmlFor="aboutMe">Fale um pouco sobre você</Label>
                    <Textarea
                      id="aboutMe"
                      placeholder="Descreva seus interesses, habilidades, experiências ou qualquer coisa que queira compartilhar..."
                      value={aboutMe}
                      onChange={(e) => setAboutMe(e.target.value)}
                      rows={8}
                      disabled={loading} // Apenas o dono da conta pode editar aqui
                    />
                  </div>
                </CardContent>
              </TabsContent>
            </Tabs>
            <div className="col-span-full mt-4">
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleSaveChanges}
                disabled={loading}
              >
                {loading ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </Card>

          {/* Admin Actions Card */}
          {isAdmin && (
            <Card className="col-span-full p-6 shadow-md">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5" /> Ações de Administrador
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Gerencie todos os usuários da plataforma.</p>
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => navigate("/user-management")}
                >
                  Gerenciar Usuários
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MyProfile;