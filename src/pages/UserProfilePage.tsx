"use client";

import React, { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Camera, User, Mail, Briefcase, Building, CalendarDays, FileText, AtSign, ArrowLeft, ShieldCheck, Cake, Info } from "lucide-react"; // Adicionado Cake e Info
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { showSuccess, showError } from "../utils/toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importar Tabs
import { Textarea } from "@/components/ui/textarea"; // Importar Textarea
import { compressProfileImage, isValidImageFile, isValidImageSize } from "../utils/imageCompression";

const UserProfilePage = () => {
  const { uid } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const { currentUser, userRole: loggedInUserRole, loadingAuth, getUserProfileByUid, updateAnyUserProfile, updateUserRole, uploadProfilePicture, getManagers } = useAuth();
  const [userProfileData, setUserProfileData] = useState<any | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingSave, setLoadingSave] = useState(false);
  const [managers, setManagers] = useState<any[]>([]);

  // Form states for editing
  const [editFullName, setEditFullName] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editPosition, setEditPosition] = useState("");
  const [editAdmissionDate, setEditAdmissionDate] = useState<Date | undefined>(undefined);
  const [editBirthday, setEditBirthday] = useState<Date | undefined>(undefined);
  const [editBehavioralProfile, setEditBehavioralProfile] = useState("");
  const [editTeamsEmail, setEditTeamsEmail] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editManagerUid, setEditManagerUid] = useState<string | null>(null);
  const [editTwoFactorEnabled, setEditTwoFactorEnabled] = useState(false);
  const [editAboutMe, setEditAboutMe] = useState(""); // NOVO: Estado para 'Sobre Mim'

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = loggedInUserRole === "admin"; // Verifica se o usuário LOGADO é um admin
  const isOwner = currentUser?.uid === uid; // Verifica se o usuário logado é o dono do perfil

  useEffect(() => {
    const fetchData = async () => {
      if (!uid) {
        showError("UID do usuário não fornecido.");
        navigate("/");
        return;
      }
      setLoadingProfile(true);
      try {
        const profile = await getUserProfileByUid(uid);
        if (profile) {
          setUserProfileData(profile);
          // Popula os estados do formulário com os dados do perfil
          setEditFullName(profile.displayName || "");
          setEditDepartment(profile.department || "");
          setEditPosition(profile.position || "");
          const admissionDateValue = profile.admissionDate ? new Date(profile.admissionDate) : undefined;
          setEditAdmissionDate(admissionDateValue && !isNaN(admissionDateValue.getTime()) ? admissionDateValue : undefined);
          const birthdayValue = profile.birthday ? new Date(profile.birthday) : undefined;
          setEditBirthday(birthdayValue && !isNaN(birthdayValue.getTime()) ? birthdayValue : undefined);
          setEditBehavioralProfile(profile.behavioralProfile || "");
          setEditTeamsEmail(profile.teamsEmail || "");
          setEditRole(profile.role);
          setEditManagerUid(profile.managerUid || null);
          setEditTwoFactorEnabled(profile.twoFactorEnabled || false);
          setEditAboutMe(profile.aboutMe || ""); // NOVO: Popula 'Sobre Mim'
        } else {
          showError("Perfil do usuário não encontrado.");
          navigate("/");
        }

        // Busca gestores para o dropdown, se o usuário logado for admin
        if (isAdmin) {
          const fetchedManagers = await getManagers();
          setManagers(fetchedManagers);
        }
      } catch (error) {
        console.error("Erro ao carregar perfil do usuário:", error);
        showError("Erro ao carregar perfil do usuário.");
        navigate("/");
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchData();
  }, [uid, getUserProfileByUid, navigate, isAdmin, getManagers]); // Removido isOwner da dependência

  const getInitials = (email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  const handleImageClick = () => {
    if (isAdmin || isOwner) { // Admin ou dono da conta pode alterar a foto de perfil
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (!userProfileData || (!isAdmin && !isOwner)) return;

    // Validações
    if (!isValidImageFile(file)) {
      showError("Por favor, selecione uma imagem válida (JPEG, PNG, WebP ou GIF)");
      return;
    }

    if (!isValidImageSize(file, 10)) {
      showError("A imagem é muito grande. O tamanho máximo é 10MB");
      return;
    }

    setLoadingSave(true);
    try {
      showSuccess("Otimizando imagem... Aguarde.");
      
      // Comprime a imagem antes do upload
      const compressedFile = await compressProfileImage(file);
      
      // Faz o upload da imagem comprimida
      await uploadProfilePicture(compressedFile, userProfileData.uid);
      
      // Após o upload, recarrega o perfil para atualizar a URL da imagem
      const updatedProfile = await getUserProfileByUid(userProfileData.uid);
      if (updatedProfile) {
        setUserProfileData(updatedProfile);
      }
      
      showSuccess("Foto de perfil atualizada com sucesso!");
    } catch (error) {
      console.error("Erro ao fazer upload da foto:", error);
      showError("Erro ao atualizar foto de perfil. Tente novamente.");
    } finally {
      setLoadingSave(false);
      // Limpa o input para permitir selecionar a mesma imagem novamente
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveChanges = async () => {
    if (!userProfileData || (!isAdmin && !isOwner)) return; // Apenas admin ou dono da conta pode salvar alterações
    setLoadingSave(true);
    try {
      // Apenas admins podem editar todos os campos
      if (isAdmin) {
        await updateAnyUserProfile(userProfileData.uid, {
          displayName: editFullName,
          department: editDepartment,
          position: editPosition,
          admissionDate: editAdmissionDate ? format(editAdmissionDate, "yyyy-MM-dd") : null,
          birthday: editBirthday ? format(editBirthday, "yyyy-MM-dd") : null,
          behavioralProfile: editBehavioralProfile,
          teamsEmail: editTeamsEmail,
          managerUid: editManagerUid,
          twoFactorEnabled: editTwoFactorEnabled,
          aboutMe: editAboutMe,
        });
        await updateUserRole(userProfileData.uid, editRole); // Apenas admin pode alterar o papel
      } else if (isOwner) {
        // Dono da conta (user/manager) só pode editar 'aboutMe'
        await updateAnyUserProfile(userProfileData.uid, {
          aboutMe: editAboutMe,
        });
      }
      
      showSuccess("Alterações salvas com sucesso!");
      // Recarrega o perfil para garantir que todos os dados estejam atualizados
      const updatedProfile = await getUserProfileByUid(userProfileData.uid);
      if (updatedProfile) {
        setUserProfileData(updatedProfile);
      }
    } catch (error) {
      showError("Erro ao salvar alterações.");
      console.error("Erro ao salvar alterações:", error);
    } finally {
      setLoadingSave(false);
    }
  };

  const getManagerName = (managerUid: string | null | undefined) => {
    if (!managerUid) return "N/A";
    const manager = managers.find(m => m.uid === managerUid);
    return manager?.displayName || manager?.email?.split('@')[0] || "N/A";
  };

  if (loadingAuth) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Carregando...</p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (loadingProfile) {
    return <Layout><div className="min-h-screen flex items-center justify-center">Carregando perfil...</div></Layout>;
  }

  if (!userProfileData) {
    return <Layout><div className="min-h-screen flex items-center justify-center">Perfil não encontrado.</div></Layout>;
  }

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Perfil de {userProfileData.displayName || userProfileData.email?.split('@')[0]}</h1>
          <p className="text-sm opacity-90 text-center">Informações detalhadas do usuário</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Foto de Perfil */}
          <Card className="col-span-1 flex flex-col items-center p-6 shadow-md">
            <CardHeader className="w-full text-center pb-4">
              <CardTitle className="text-lg font-semibold flex items-center justify-center gap-2">
                <User className="h-5 w-5" /> Foto de Perfil
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center w-full">
              <div className="relative mb-4">
                <Avatar className="h-32 w-32 border-4 border-primary/20">
                  <AvatarImage src={userProfileData.photoURL || undefined} alt={userProfileData.displayName || userProfileData.email || "User"} className="object-cover" />
                  <AvatarFallback className="bg-primary/10 text-primary text-4xl font-bold">
                    {getInitials(userProfileData.email)}
                  </AvatarFallback>
                </Avatar>
                {(isAdmin || isOwner) && ( // Admin ou dono da conta pode alterar a foto de perfil
                  <>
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
                      disabled={loadingSave}
                    >
                      <Camera className="h-4 w-4" />
                      <span className="sr-only">Alterar foto</span>
                    </Button>
                  </>
                )}
              </div>
              <p className="text-lg font-semibold">{userProfileData.displayName || "N/A"}</p>
              <p className="text-sm text-muted-foreground">{userProfileData.position || "N/A"}</p>
              {(isAdmin || isOwner) && (
                <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleImageClick} disabled={loadingSave}>
                  {loadingSave ? "Carregando..." : "Alterar Foto"}
                </Button>
              )}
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
                  <Info className="h-4 w-4" /> Sobre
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
                    {isAdmin ? ( // Apenas admin pode editar
                      <Input id="fullName" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} disabled={loadingSave} />
                    ) : (
                      <p className="text-sm font-medium">{userProfileData.displayName || "N/A"}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-1">
                      <Mail className="h-4 w-4 text-muted-foreground" /> Email
                    </Label>
                    <Input id="email" type="email" defaultValue={userProfileData.email || ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department" className="flex items-center gap-1">
                      <Building className="h-4 w-4 text-muted-foreground" /> Departamento
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Input id="department" value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} disabled={loadingSave} />
                    ) : (
                      <p className="text-sm font-medium">{userProfileData.department || "N/A"}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="position" className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4 text-muted-foreground" /> Cargo
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Input id="position" value={editPosition} onChange={(e) => setEditPosition(e.target.value)} disabled={loadingSave} />
                    ) : (
                      <p className="text-sm font-medium">{userProfileData.position || "N/A"}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admissionDate" className="flex items-center gap-1">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" /> Data de Admissão
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !editAdmissionDate && "text-muted-foreground"
                            )}
                            disabled={loadingSave}
                          >
                            <CalendarDays className="mr-2 h-4 w-4" />
                            {editAdmissionDate ? format(editAdmissionDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={editAdmissionDate}
                            onSelect={setEditAdmissionDate}
                            initialFocus
                            locale={ptBR}
                            captionLayout="dropdown"
                            fromYear={1900}
                            toYear={new Date().getFullYear()}
                          />
                        </PopoverContent>
                      </Popover>
                    ) : (
                      <p className="text-sm font-medium">
                        {userProfileData.admissionDate ? format(new Date(userProfileData.admissionDate), "dd/MM/yyyy", { locale: ptBR }) : "N/A"}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="birthday" className="flex items-center gap-1">
                      <Cake className="h-4 w-4 text-muted-foreground" /> Data de Aniversário
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !editBirthday && "text-muted-foreground"
                            )}
                            disabled={loadingSave}
                          >
                            <Cake className="mr-2 h-4 w-4" />
                            {editBirthday ? format(editBirthday, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={editBirthday}
                            onSelect={setEditBirthday}
                            initialFocus
                            locale={ptBR}
                            captionLayout="dropdown"
                            fromYear={1900}
                            toYear={new Date().getFullYear()}
                          />
                        </PopoverContent>
                      </Popover>
                    ) : (
                      <p className="text-sm font-medium">
                        {userProfileData.birthday ? format(new Date(userProfileData.birthday), "dd/MM/yyyy", { locale: ptBR }) : "N/A"}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="behavioralProfile" className="flex items-center gap-1">
                      <FileText className="h-4 w-4 text-muted-foreground" /> Perfil Comportamental
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Input id="behavioralProfile" value={editBehavioralProfile} onChange={(e) => setEditBehavioralProfile(e.target.value)} disabled={loadingSave} />
                    ) : (
                      <p className="text-sm font-medium">{userProfileData.behavioralProfile || "N/A"}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teamsEmail" className="flex items-center gap-1">
                      <AtSign className="h-4 w-4 text-muted-foreground" /> Email do Teams
                    </Label>
                    {isAdmin ? ( // Apenas admin pode editar
                      <Input id="teamsEmail" type="email" placeholder="tecno.unidade.nome.sobrenome@outlook.com" value={editTeamsEmail} onChange={(e) => setEditTeamsEmail(e.target.value)} disabled={loadingSave} />
                    ) : (
                      <p className="text-sm font-medium">{userProfileData.teamsEmail || "N/A"}</p>
                    )}
                  </div>

                  {isAdmin && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="editManager">Gestor</Label>
                        <Select
                          value={editManagerUid || "none"}
                          onValueChange={(value) => setEditManagerUid(value === "none" ? null : value)}
                          disabled={loadingSave}
                        >
                          <SelectTrigger id="editManager">
                            <SelectValue placeholder="Selecione um gestor" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {managers.map((manager) => (
                              <SelectItem key={manager.uid} value={manager.uid}>
                                {manager.displayName || manager.email?.split('@')[0]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center justify-between space-x-2 mt-2 p-2 border rounded-md bg-muted/20">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-5 w-5 text-primary" />
                          <Label htmlFor="editTwoFactorEnabled" className="text-base">Autenticação de Dois Fatores</Label>
                        </div>
                        <Switch
                          id="editTwoFactorEnabled"
                          checked={editTwoFactorEnabled}
                          onCheckedChange={setEditTwoFactorEnabled}
                          disabled={loadingSave}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="editRole">Papel</Label>
                        <Select value={editRole} onValueChange={setEditRole} disabled={loadingSave}>
                          <SelectTrigger id="editRole">
                            <SelectValue placeholder="Selecione um papel" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">Usuário</SelectItem>
                            <SelectItem value="manager">Gestor</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </TabsContent>
              <TabsContent value="about-me" className="mt-4">
                <CardHeader className="pb-4 px-0">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Info className="h-5 w-5" /> Sobre
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                  <div className="space-y-2">
                    <Label htmlFor="editAboutMe">Sobre {userProfileData.displayName || userProfileData.email?.split('@')[0]}</Label>
                    {(isAdmin || isOwner) ? ( // Apenas admin ou dono da conta pode editar
                      <Textarea
                        id="editAboutMe"
                        placeholder="Descreva os interesses, habilidades, experiências ou qualquer coisa que o usuário queira compartilhar..."
                        value={editAboutMe}
                        onChange={(e) => setEditAboutMe(e.target.value)}
                        rows={8}
                        disabled={loadingSave}
                      />
                    ) : (
                      <div className="p-3 border rounded-md bg-muted/20 text-sm text-muted-foreground whitespace-pre-wrap">
                        {userProfileData.aboutMe || "Nenhuma informação adicional disponível."}
                      </div>
                    )}
                  </div>
                </CardContent>
              </TabsContent>
            </Tabs>
            {(isAdmin || isOwner) && ( // Apenas admin ou dono da conta pode salvar alterações
              <div className="col-span-full mt-4">
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleSaveChanges}
                  disabled={loadingSave}
                >
                  {loadingSave ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default UserProfilePage;