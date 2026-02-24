"use client";

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "next-themes";
import { useAuth } from "../context/AuthContext";
import { useThemeLogo } from "../hooks/use-theme-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Sun, Moon, User, Settings, LogOut, Home, Briefcase, BookOpen, MessageCircle, UsersRound, FolderOpen, GitGraph, GraduationCap } from "lucide-react"; // Adicionado GraduationCap
import { showSuccess, showError } from "../utils/toast";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import NotificationList from "./NotificationList";

const Header = () => {
  const { currentUser, userProfile, userRole, getUnreadNotificationsCount, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const logoSrc = useThemeLogo();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    
    if (currentUser?.uid) {
      const fetchCount = async () => {
        try {
          const count = await getUnreadNotificationsCount(currentUser.uid);
          setUnreadCount(count);
        } catch (error) {
          console.error("Erro ao buscar contagem de notificações:", error);
        }
      };

      // Busca inicial
      fetchCount();
      
      // Atualiza a cada 30 segundos
      intervalId = setInterval(fetchCount, 30000);
    }
    
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [currentUser?.uid, getUnreadNotificationsCount]);

  // Efeito separado para atualizar contador quando notificações são fechadas
  useEffect(() => {
    if (!isNotificationsOpen && currentUser?.uid) {
      const updateCount = async () => {
        try {
          const count = await getUnreadNotificationsCount(currentUser.uid);
          setUnreadCount(count);
        } catch (error) {
          console.error("Erro ao atualizar contagem de notificações:", error);
        }
      };
      updateCount();
    }
  }, [isNotificationsOpen, currentUser?.uid, getUnreadNotificationsCount]);

  const handleLogout = async () => {
    try {
      // SECURITY FIX: Usa função de logout do AuthContext que limpa claim 2FA
      await logout();
      navigate("/login");
    } catch (error: any) {
      showError(`Erro ao fazer logout: ${error.message}`);
    }
  };

  const navLinks = [
    { name: "Home", icon: Home, href: "/" },
    { name: "Nosso Time", icon: UsersRound, href: "/our-team" }, // Movido para cá
    { name: "Feed Social", icon: MessageCircle, href: "/social-feed" },
    { name: "Blog", icon: BookOpen, href: "https://www.tecnolog.com.br/blog/", external: true },
    { name: "EAD", icon: GraduationCap, href: "https://ead.tecnolog.com.br/moodle/", external: true },
    { name: "Configurações", icon: Settings, href: "/settings" },
  ];

  const getInitials = (email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  const getFirstName = (fullName: string | null | undefined) => {
    if (!fullName) return "";
    return fullName.split(' ')[0];
  };

  const userName = userProfile?.displayName || currentUser?.email?.split('@')[0] || "Usuário";
  const displayFirstName = getFirstName(userName);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        {/* Seção Esquerda: Logo */}
        <div className="flex items-center gap-2 flex-grow w-0 justify-start">
          <Link to="/" className="flex items-center gap-2">
            <img
              src={logoSrc}
              alt="TECNOLOG Logo"
              className="h-8 w-auto"
            />
          </Link>
        </div>

        {/* Seção Central: Links de Navegação */}
        <nav className="hidden md:flex items-center justify-center space-x-2">
          {navLinks.map((link) => (
            link.external ? (
              <Button
                key={link.name}
                variant="ghost"
                size="sm"
                asChild
                className="flex items-center gap-2"
              >
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  <link.icon className="h-4 w-4" />
                  {link.name}
                </a>
              </Button>
            ) : (
              <Button
                key={link.name}
                variant="ghost"
                size="sm"
                asChild
                className={cn(
                  "flex items-center gap-2",
                  location.pathname === link.href ? "bg-muted" : ""
                )}
              >
                <Link to={link.href}>
                  <link.icon className="h-4 w-4" />
                  {link.name}
                </Link>
              </Button>
            )
          ))}
        </nav>

        {/* Seção Direita: Ícones e Perfil do Usuário */}
        <div className="flex items-center gap-4 flex-grow w-0 justify-end">
          {currentUser && (
            <DropdownMenu open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-xs">
                      {unreadCount}
                    </Badge>
                  )}
                  <span className="sr-only">Notificações</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0">
                <NotificationList isOpen={isNotificationsOpen} />
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Alternar tema</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme("light")}>
                Claro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                Escuro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                Sistema
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {currentUser && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 flex items-center space-x-2 px-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={userProfile?.photoURL || undefined} alt={userProfile?.displayName || userProfile?.email || "User"} className="object-cover" />
                    <AvatarFallback>{getInitials(userProfile?.email || currentUser.email)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline-block text-sm font-medium">
                    {displayFirstName}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium leading-none">
                    {userProfile?.displayName || userProfile?.email?.split('@')[0]}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {userProfile?.email}
                  </p>
                  {/* Condicionalmente renderiza o papel do usuário */}
                  {userRole === "admin" && (
                    <p className="text-xs leading-none text-muted-foreground">
                      Papel: {userRole || "Não definido"}
                    </p>
                  )}
                </div>
                <DropdownMenuItem onClick={() => navigate("/my-profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Perfil</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configurações</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;