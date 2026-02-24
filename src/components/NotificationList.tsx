"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth, Notification } from "../context/AuthContext"; // Importado Notification
import { safeFormatDistanceToNow } from "../utils/dateUtils";
import { Bell, CheckCircle, XCircle, MessageCircle, BriefcaseBusiness, Home, ThumbsUp, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

// A interface Notification já está sendo importada do AuthContext.tsx
// Removido: interface Notification { ... }

interface NotificationListProps {
  isOpen: boolean; // Adicionado prop para indicar se o dropdown está aberto
}

const NotificationList: React.FC<NotificationListProps> = ({ isOpen }) => {
  const { currentUser, getNotificationsForUser, markNotificationAsRead, markAllNotificationsAsRead } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (currentUser?.uid && isOpen) { // Apenas busca se o usuário estiver logado E o dropdown estiver aberto
      setLoading(true);
      try {
        const fetchedNotifications = await getNotificationsForUser(currentUser.uid);
        setNotifications(fetchedNotifications);
      } catch (error) {
        console.error("Erro ao buscar notificações:", error);
      } finally {
        setLoading(false);
      }
    } else if (!isOpen) {
      setNotifications([]); // Limpa as notificações quando o dropdown é fechado
      setLoading(false);
    }
  }, [currentUser?.uid, getNotificationsForUser, isOpen]); // Adicionado isOpen como dependência

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (notificationId: string) => {
    await markNotificationAsRead(notificationId);
    fetchNotifications(); // Recarrega as notificações para atualizar o estado
  };

  const handleMarkAllAsRead = async () => {
    if (currentUser?.uid) {
      await markAllNotificationsAsRead(currentUser.uid);
      fetchNotifications(); // Recarrega as notificações para atualizar o estado
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    // This function is now primarily for marking as read if not already,
    // the navigation is handled by the <Link> component itself.
    if (!notification.read) {
      handleMarkAsRead(notification.id);
    }
    // The Link component will handle navigation
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'hr_request':
        return <BriefcaseBusiness className="h-4 w-4 text-blue-500" />;
      case 'post_comment':
        return <MessageCircle className="h-4 w-4 text-green-500" />;
      case 'post_reaction':
        return <ThumbsUp className="h-4 w-4 text-purple-500" />;
      case 'comment_reaction':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'event_reminder':
        return <Bell className="h-4 w-4 text-yellow-500" />;
      case 'new_report': // NOVO: Ícone para denúncias
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'general':
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <React.Fragment> {/* Envolvendo o conteúdo em um React.Fragment */}
      <div className="w-80">
        <div className="flex items-center justify-between p-4">
          <h3 className="font-semibold text-lg">Notificações</h3>
          <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead} disabled={loading || notifications.filter(n => !n.read).length === 0}>
            Marcar todas como lidas
          </Button>
        </div>
        <Separator />
        {loading ? (
          <p className="p-4 text-sm text-muted-foreground">Carregando notificações...</p>
        ) : notifications.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Nenhuma notificação.</p>
        ) : (
          <ScrollArea className="h-[300px]">
            <div className="flex flex-col">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  to={notification.link || "/"} // Fallback to home if link is null/undefined
                  className={cn(
                    "flex items-start gap-3 p-4 border-b last:border-b-0 cursor-pointer hover:bg-muted/50",
                    !notification.read && "bg-blue-50 dark:bg-blue-950/20"
                  )}
                  onClick={() => handleNotificationClick(notification)} // Use the handler to mark as read
                >
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1">
                    <p className={cn("text-sm", !notification.read && "font-medium")}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {safeFormatDistanceToNow(notification.timestamp)}
                    </p>
                  </div>
                  {!notification.read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="flex-shrink-0 h-6 w-6"
                      onClick={(e) => { e.stopPropagation(); handleMarkAsRead(notification.id); }}
                    >
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="sr-only">Marcar como lida</span>
                    </Button>
                  )}
                </Link>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </React.Fragment>
  );
};

export default NotificationList;