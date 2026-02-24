"use client";

import { useAuth } from "../context/AuthContext";
import Layout from "../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Briefcase, DollarSign, Calendar, UserRound, Clock, LogOut, BriefcaseBusiness, UsersRound, FolderOpen, GitGraph } from "lucide-react"; // Ícones para o dashboard
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button"; // Importa o componente Button
import BannerDisplay from "../components/BannerDisplay"; // Importa o componente BannerDisplay
import WelcomeCard from "../components/WelcomeCard"; // Importa o componente WelcomeCard
import CalendarWidget from "../components/CalendarWidget"; // Importa o novo CalendarWidget
import AnnouncementsCard from "../components/AnnouncementsCard"; // NOVO: Importa o AnnouncementsCard
import BirthdaysCard from "../components/BirthdaysCard"; // NOVO: Importa o BirthdaysCard
import { useNavigate } from "react-router-dom"; // Importar useNavigate

const Index = () => {
  const { currentUser, userProfile, userRole } = useAuth();
  const navigate = useNavigate(); // Inicializar useNavigate

  const getInitials = (email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  const isAdmin = userRole === "admin";

  return (
    <Layout>
      <div className="container mx-auto">
        {/* Welcome Card (agora para todos os usuários) */}
        <WelcomeCard />

        {/* Banner (Gerenciamento para Admin, Display para outros) */}
        <BannerDisplay isAdmin={isAdmin} />

        {/* Manager Actions Card (conditionally rendered) */}
        {userRole === "manager" && (
          <Card className="shadow-md mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BriefcaseBusiness className="h-5 w-5" /> Ações do Gestor
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">Acesse o painel de gestão para sua equipe.</p>
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                onClick={() => navigate("/manager-dashboard")}
              >
                <BriefcaseBusiness className="h-4 w-4" /> Ir para Painel do Gestor
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Calendar Widget (Left Side) */}
          <div className="lg:col-span-1">
            <CalendarWidget />
          </div>

          {/* Right Side: Announcements and New Buttons */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Announcements Card */}
            <AnnouncementsCard />

            {/* New Section: Quick Resources and Birthdays */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Quick Resources Card */}
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Recursos Rápidos</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-4">
                  <Button
                    className="flex-1 min-w-[150px] bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2"
                    onClick={() => navigate("/our-team")}
                  >
                    <UsersRound className="h-4 w-4" /> Nosso Time
                  </Button>
                  <Button
                    className="flex-1 min-w-[150px] bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2"
                    onClick={() => navigate("/org-chart")}
                  >
                    <GitGraph className="h-4 w-4" /> Organograma
                  </Button>
                  <Button
                    className="flex-1 min-w-[150px] bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2"
                    onClick={() => navigate("/company-files")}
                  >
                    <FolderOpen className="h-4 w-4" /> Biblioteca de Arquivos
                  </Button>
                </CardContent>
              </Card>

              {/* Birthdays Card */}
              <BirthdaysCard />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Index;