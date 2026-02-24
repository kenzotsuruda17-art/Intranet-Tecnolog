"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Cake, UserRound, Eye } from "lucide-react"; // Adicionado Eye para o botão "Ver Mais"
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button"; // Importar Button
import { useNavigate } from "react-router-dom"; // Importar useNavigate

const BirthdaysCard = () => {
  const { getAllUserProfiles } = useAuth();
  const navigate = useNavigate(); // Inicializar useNavigate
  const [allBirthdays, setAllBirthdays] = useState<PublicUserProfile[]>([]); // Armazena todos os aniversariantes
  const [loading, setLoading] = useState(true);
  const currentMonth = new Date().getMonth(); // 0-indexed month

  const fetchBirthdays = useCallback(async () => {
    setLoading(true);
    try {
      const allUsers = await getAllUserProfiles();
      const currentMonthBirthdays: PublicUserProfile[] = [];
      const today = new Date();
      const currentDay = today.getDate();

      allUsers.forEach(user => {
        if (user.birthday) {
          // SECURITY FIX: Birthday is now in MM-DD format (no year)
          let userMonth = -1;
          let userDay = -1;
          const birthdayStr = String(user.birthday);
          
          // Formato MM-DD (novo formato sanitizado)
          if (birthdayStr.match(/^\d{2}-\d{2}$/)) {
            const dateParts = birthdayStr.split('-');
            userMonth = parseInt(dateParts[0], 10) - 1;
            userDay = parseInt(dateParts[1], 10);
          }
          // Formato YYYY-MM-DD (legado, caso ainda exista)
          else if (birthdayStr.includes('-')) {
            const dateParts = birthdayStr.split('-');
            if (dateParts.length === 3) {
              userMonth = parseInt(dateParts[1], 10) - 1;
              userDay = parseInt(dateParts[2], 10);
            }
          }
          // Formato DD/MM/YYYY (legado)
          else if (birthdayStr.includes('/')) {
            const dateParts = birthdayStr.split('/');
            if (dateParts.length === 3) {
              userDay = parseInt(dateParts[0], 10);
              userMonth = parseInt(dateParts[1], 10) - 1;
            }
          }
          // Timestamp ou Date object (legado)
          else if (!isNaN(Number(birthdayStr))) {
            try {
              const date = new Date(Number(birthdayStr));
              if (!isNaN(date.getTime())) {
                userMonth = date.getMonth();
                userDay = date.getDate();
              }
            } catch (e) {
              console.error('Erro ao parsear timestamp:', e);
            }
          }
          // Tenta como Date string
          else {
            try {
              const date = new Date(birthdayStr);
              if (!isNaN(date.getTime())) {
                userMonth = date.getMonth();
                userDay = date.getDate();
              }
            } catch (e) {
              console.error('Erro ao parsear data:', e);
            }
          }
          
          // Filtra: mesmo mês E dia >= hoje
          if (userMonth === currentMonth && userDay >= currentDay) {
            currentMonthBirthdays.push(user);
          }
        }
      });
        
      // Sort by day of the month
      currentMonthBirthdays.sort((a, b) => {
        const getDayFromBirthday = (birthday: string) => {
          const birthdayStr = String(birthday);
          if (birthdayStr.includes('-')) {
            return parseInt(birthdayStr.split('-')[2], 10);
          } else if (birthdayStr.includes('/')) {
            return parseInt(birthdayStr.split('/')[0], 10);
          } else {
            try {
              return new Date(birthdayStr).getDate();
            } catch {
              return 0;
            }
          }
        };
        
        const dayA = a.birthday ? getDayFromBirthday(a.birthday) : 0;
        const dayB = b.birthday ? getDayFromBirthday(b.birthday) : 0;
        return dayA - dayB;
      });

      setAllBirthdays(currentMonthBirthdays);
    } catch (error) {
      console.error("Erro ao carregar aniversariantes:", error);
    } finally {
      setLoading(false);
    }
  }, [getAllUserProfiles, currentMonth]);

  useEffect(() => {
    fetchBirthdays();
  }, [fetchBirthdays]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "??";
    const parts = name.split(' ');
    if (parts.length === 0) return "??";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const getBirthdayDay = (dateString: string | null | undefined) => {
    if (!dateString) return "";
    
    try {
      // Formato YYYY-MM-DD
      if (dateString.includes('-')) {
        const parts = dateString.split('-');
        if (parts.length === 3) {
          return parts[2].padStart(2, '0');
        }
      }
      // Formato DD/MM/YYYY
      else if (dateString.includes('/')) {
        const parts = dateString.split('/');
        if (parts.length === 3) {
          return parts[0].padStart(2, '0');
        }
      }
      // Timestamp ou Date object
      else {
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
          return format(date, "dd", { locale: ptBR });
        }
      }
    } catch (e) {
      console.error('Erro ao formatar dia:', dateString, e);
    }
    
    return "";
  };

  const displayedBirthdays = allBirthdays.slice(0, 3); // Limita a 3 aniversariantes
  const hasMore = allBirthdays.length > 3;

  return (
    <Card className="shadow-md h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2 cursor-pointer hover:underline" onClick={() => navigate("/monthly-birthdays")}>
          <Cake className="h-5 w-5 text-pink-500" /> Aniversariantes do Mês
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : allBirthdays.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <p>Nenhum aniversariante este mês.</p>
          </div>
        ) : (
          <ScrollArea className="flex-1 pr-2">
            <div className="space-y-3">
              {displayedBirthdays.map(user => (
                <div key={user.uid} className="flex items-center space-x-3 p-2 border rounded-md bg-secondary">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.photoURL || undefined} alt={user.displayName || user.email} />
                    <AvatarFallback>{getInitials(user.displayName || user.email)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{user.displayName || user.email?.split('@')[0]}</p>
                    <p className="text-xs text-muted-foreground">{user.position || "Cargo não definido"}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-sm font-bold text-primary">{getBirthdayDay(user.birthday)}</p>
                    <p className="text-xs text-muted-foreground">Dia</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
        {hasMore && (
          <Button variant="ghost" className="mt-4 w-full text-sm" onClick={() => navigate("/monthly-birthdays")}>
            <Eye className="h-4 w-4 mr-2" /> Ver todos ({allBirthdays.length})
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default BirthdaysCard;