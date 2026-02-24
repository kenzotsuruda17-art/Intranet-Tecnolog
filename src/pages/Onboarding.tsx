"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Building, Briefcase, CalendarDays, FileText, AtSign, Cake } from "lucide-react"; // Adicionado Cake
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { showSuccess, showError } from "../utils/toast";
import { ptBR } from "date-fns/locale"; // Importar locale ptBR
import { useThemeLogo } from "../hooks/use-theme-logo";

const Onboarding = () => {
  const { currentUser, userProfile, updateUserProfile, loadingAuth } = useAuth();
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
  const [loading, setLoading] = useState(false);
  const logoSrc = useThemeLogo();

  useEffect(() => {
    if (!loadingAuth && currentUser && userProfile?.onboarded) {
      navigate("/"); // Redireciona para a home se já estiver onboarded
    }
  }, [loadingAuth, currentUser, userProfile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateUserProfile({
        displayName: fullName,
        department,
        position,
        admissionDate: admissionDate ? format(admissionDate, "yyyy-MM-dd") : null,
        birthday: birthday ? format(birthday, "yyyy-MM-dd") : null, // NOVO: Salva a data de aniversário
        behavioralProfile,
        teamsEmail,
        onboarded: true,
      });
      showSuccess("Dados iniciais salvos com sucesso!");
      navigate("/");
    } catch (error: any) {
      showError(`Erro ao salvar dados: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loadingAuth || (currentUser && userProfile?.onboarded)) {
    return <div className="min-h-screen flex items-center justify-center bg-background text-foreground">Carregando...</div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1c64be] to-[#1d83b6] dark:bg-gradient-to-br dark:from-[#0B0F1A] dark:to-[#1C2230] p-4">
      <Card className="w-full max-w-md mx-auto bg-white dark:bg-card text-foreground shadow-lg rounded-lg">
        <CardHeader className="text-center">
          <img
            src={logoSrc}
            alt="TECNOLOG Logo"
            className="mx-auto h-20 w-auto mb-4"
          />
          <CardTitle className="text-2xl font-bold">Bem-vindo à Intranet!</CardTitle>
          <CardDescription className="text-muted-foreground">
            Por favor, preencha algumas informações para começar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Nome Completo</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Seu nome completo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Departamento</Label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="department"
                  type="text"
                  placeholder="Seu departamento"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Cargo</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="position"
                  type="text"
                  placeholder="Seu cargo"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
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
                    disabled={loading}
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
                    disabled={loading}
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
                type="text"
                placeholder="Seu perfil comportamental"
                value={behavioralProfile}
                onChange={(e) => setBehavioralProfile(e.target.value)}
                required
                className="pl-10"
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
                className="pl-10"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-[#1d4ed8] text-white hover:bg-[#1d4ed8]/90 transition-colors duration-200"
              disabled={loading}
            >
              {loading ? "Salvando..." : "Salvar e Continuar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Onboarding;