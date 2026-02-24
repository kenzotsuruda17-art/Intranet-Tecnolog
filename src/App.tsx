import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound"; // Importa a página NotFound
import Settings from "./pages/Settings";
import MyProfile from "./pages/MyProfile";
import UserProfilePage from "./pages/UserProfilePage";
import Onboarding from "./pages/Onboarding";
import ManagerDashboard from "./pages/ManagerDashboard";
import UserManagement from "./pages/UserManagement";
import ManagerChangeLogPage from "./pages/ManagerChangeLogPage";
import ScheduledPostsPage from "./pages/ScheduledPostsPage";
import CalendarPage from "./pages/CalendarPage";
import HRRequestsPage from "./pages/HRRequestsPage";
import SocialFeedPage from "./pages/SocialFeedPage";
import BlogPage from "./pages/BlogPage";
import TwoFactorAuthSetup from "./pages/TwoFactorAuthSetup";
import TwoFactorVerify from "./pages/TwoFactorVerify";
import ManagerHRRequestsPage from "./pages/ManagerHRRequestsPage";
import EventDetailsPage from "./pages/EventDetailsPage";
import ReportManagementPage from "./pages/ReportManagementPage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import AnnouncementDetailsPage from "./pages/AnnouncementDetailsPage";
import OurTeamPage from "./pages/OurTeamPage";
import CompanyFilesPage from "./pages/CompanyFilesPage";
import OrgChartPage from "./pages/OrgChartPage";
import MonthlyBirthdaysPage from "./pages/MonthlyBirthdaysPage";
import SinglePostPage from "./pages/SinglePostPage"; // NOVO: Importa SinglePostPage
import { useAuth } from "./context/AuthContext";
import { ReactNode, useEffect } from "react";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, requiredRole }: { children: ReactNode; requiredRole?: string }) => {
  const { currentUser, userRole, userProfile, loadingAuth, is2FAVerified } = useAuth();
  const location = useLocation();

  // Adiciona logs para depuração
  useEffect(() => {
    console.log("ProtectedRoute Render:");
    console.log("  loadingAuth:", loadingAuth);
    console.log("  currentUser:", currentUser ? currentUser.uid : "null");
    console.log("  userProfile:", userProfile ? "loaded" : "null");
    console.log("  is2FAVerified:", is2FAVerified);
    console.log("  location.pathname:", location.pathname);
    if (userProfile?.twoFactorEnabled) {
      console.log("  userProfile.twoFactorEnabled:", userProfile.twoFactorEnabled);
    }
    console.log("  userRole:", userRole); // Adicionado log para userRole
  }, [loadingAuth, currentUser, userProfile, is2FAVerified, location.pathname, userRole]);


  if (loadingAuth || (currentUser && !userProfile)) {
    console.log("ProtectedRoute: Mostrando 'Carregando...'");
    return <div className="min-h-screen flex items-center justify-center bg-background text-foreground">Carregando...</div>;
  }

  if (!currentUser) {
    console.log("ProtectedRoute: Usuário não autenticado, redirecionando para /login");
    return <Navigate to="/login" replace />;
  }

  if (!userProfile.onboarded && location.pathname !== "/onboarding") {
    console.log("ProtectedRoute: Usuário não onboarded, redirecionando para /onboarding");
    return <Navigate to="/onboarding" replace />;
  }
  if (userProfile.onboarded && location.pathname === "/onboarding") {
    console.log("ProtectedRoute: Usuário onboarded, redirecionando para /");
    return <Navigate to="/" replace />;
  }

  // Lógica de 2FA ajustada
  if (userProfile.twoFactorEnabled && !is2FAVerified && location.pathname !== "/2fa-verify") {
    console.log("ProtectedRoute: 2FA ativado, não verificado, redirecionando para /2fa-verify");
    return <Navigate to="/2fa-verify" replace />;
  }
  if (is2FAVerified && location.pathname === "/2fa-verify") {
    console.log("ProtectedRoute: 2FA verificado, redirecionando para /");
    return <Navigate to="/" replace />;
  }

  if (requiredRole) {
    const hasPermission = (role: string | null, required: string) => {
      if (!role) return false;
      if (required === "admin") return role === "admin";
      if (required === "manager") return role === "manager" || role === "admin";
      if (required === "user") return role === "user" || role === "admin" || role === "manager";
      return false;
    };

    if (!hasPermission(userRole, requiredRole)) {
      console.log(`ProtectedRoute: Acesso negado. Papel atual: ${userRole}, Papel requerido: ${requiredRole}`);
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Acesso Negado</h1>
            <p className="text-xl text-muted-foreground mb-4">Você não tem permissão para acessar esta página.</p>
            <p className="text-lg text-muted-foreground">Seu papel atual é: <span className="font-semibold">{userRole || "Não definido"}</span></p>
            <button
              onClick={() => window.location.href = "/"}
              className="mt-8 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Voltar para o Dashboard
            </button>
          </div>
        </div>
      );
    }
  }

  console.log("ProtectedRoute: Acesso permitido.");
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
          <Route path="/2fa-verify" element={<TwoFactorVerify />} />
          <Route
            path="/2fa-setup"
            element={
              <ProtectedRoute requiredRole="user">
                <TwoFactorAuthSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute requiredRole="user">
                <Index />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager-dashboard"
            element={
              <ProtectedRoute requiredRole="manager">
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager-hr-requests"
            element={
              <ProtectedRoute requiredRole="manager">
                <ManagerHRRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute requiredRole="user">
                <Settings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-profile"
            element={
              <ProtectedRoute requiredRole="user">
                <MyProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:uid"
            element={
              <ProtectedRoute requiredRole="user">
                <UserProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-management"
            element={
              <ProtectedRoute requiredRole="admin">
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager-change-log"
            element={
              <ProtectedRoute requiredRole="admin">
                <ManagerChangeLogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/scheduled-posts"
            element={
              <ProtectedRoute requiredRole="admin">
                <ScheduledPostsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute requiredRole="admin">
                <ReportManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/announcements"
            element={
              <ProtectedRoute requiredRole="user">
                <AnnouncementsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/announcements/:announcementId"
            element={
              <ProtectedRoute requiredRole="user">
                <AnnouncementDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/our-team"
            element={
              <ProtectedRoute requiredRole="user">
                <OurTeamPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/company-files"
            element={
              <ProtectedRoute requiredRole="user">
                <CompanyFilesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/org-chart"
            element={
              <ProtectedRoute requiredRole="user">
                <OrgChartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/monthly-birthdays"
            element={
              <ProtectedRoute requiredRole="user">
                <MonthlyBirthdaysPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute requiredRole="user">
                <CalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute requiredRole="user">
                <EventDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr-requests"
            element={
              <ProtectedRoute requiredRole="user">
                <HRRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/social-feed"
            element={
              <ProtectedRoute requiredRole="user">
                <SocialFeedPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/social-feed/:postId" // NOVO: Rota para post único
            element={
              <ProtectedRoute requiredRole="user">
                <SinglePostPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/blog"
            element={
              <ProtectedRoute requiredRole="user">
                <BlogPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} /> {/* Rota para a página 404 */}
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;