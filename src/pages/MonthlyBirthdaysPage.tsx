"use client";

import React, { useEffect, useState, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Cake, ArrowLeft, Mail, Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { showError, showSuccess } from "../utils/toast";
import confetti from "canvas-confetti";

const MonthlyBirthdaysPage = () => {
  const { getAllUserProfiles } = useAuth();
  const navigate = useNavigate();
  const [birthdays, setBirthdays] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const currentMonth = new Date().getMonth(); // 0-indexed month

  const fetchBirthdays = useCallback(async () => {
    setLoading(true);
    try {
      const allUsers = await getAllUserProfiles();
      const currentMonthBirthdays: PublicUserProfile[] = [];

      console.log('🎂 DEBUG Aniversariantes - DETALHADO:');
      console.log('Mês atual (0-indexed):', currentMonth, '| Nome do mês:', getMonthName(currentMonth));
      console.log('Total de usuários:', allUsers.length);
      
      // Log de amostra para ver estrutura
      if (allUsers.length > 0) {
        console.log('📋 AMOSTRA DO PRIMEIRO USUÁRIO:');
        console.log('Objeto completo:', allUsers[0]);
        console.log('Campos disponíveis:', Object.keys(allUsers[0]));
        console.log('Campo birthday:', allUsers[0].birthday);
        console.log('Campo birthDate:', (allUsers[0] as any).birthDate);
        console.log('Campo birth_date:', (allUsers[0] as any).birth_date);
        console.log('Campo nascimento:', (allUsers[0] as any).nascimento);
        console.log('Campo dataDeNascimento:', (allUsers[0] as any).dataDeNascimento);
      }

      allUsers.forEach((user, index) => {
        // Log apenas dos primeiros 5 para não poluir
        if (index < 5 || user.birthday) {
          console.log(`\n👤 Usuario ${index + 1}: ${user.displayName || user.email}`);
          console.log(`   Birthday field:`, user.birthday);
          console.log(`   Birthday type:`, typeof user.birthday);
        }
        
        if (user.birthday) {
          let userMonth = -1;
          let userDay = -1;
          const birthdayStr = String(user.birthday); // Força conversão para string
          
          console.log(`   🔍 Processando: "${birthdayStr}"`);
          
          // Formato YYYY-MM-DD
          if (birthdayStr.includes('-')) {
            const dateParts = birthdayStr.split('-');
            console.log(`   📅 Formato YYYY-MM-DD detectado:`, dateParts);
            if (dateParts.length === 3) {
              userMonth = parseInt(dateParts[1], 10) - 1; // Convert to 0-indexed
              userDay = parseInt(dateParts[2], 10);
            }
          }
          // Formato DD/MM/YYYY
          else if (birthdayStr.includes('/')) {
            const dateParts = birthdayStr.split('/');
            console.log(`   📅 Formato DD/MM/YYYY detectado:`, dateParts);
            if (dateParts.length === 3) {
              userDay = parseInt(dateParts[0], 10);
              userMonth = parseInt(dateParts[1], 10) - 1; // Convert to 0-indexed
            }
          }
          // Timestamp ou Date object
          else if (!isNaN(Number(birthdayStr))) {
            console.log(`   📅 Timestamp detectado`);
            try {
              const date = new Date(Number(birthdayStr));
              if (!isNaN(date.getTime())) {
                userMonth = date.getMonth();
                userDay = date.getDate();
              }
            } catch (e) {
              console.error('   ❌ Erro ao parsear timestamp:', e);
            }
          }
          // Tenta como Date string
          else {
            console.log(`   📅 Tentando como Date string`);
            try {
              const date = new Date(birthdayStr);
              if (!isNaN(date.getTime())) {
                userMonth = date.getMonth();
                userDay = date.getDate();
              }
            } catch (e) {
              console.error('   ❌ Erro ao parsear data:', e);
            }
          }

          console.log(`   ➡️ Mês extraído: ${userMonth} (0-indexed) | Dia: ${userDay}`);
          console.log(`   🎯 Comparação: ${userMonth} === ${currentMonth}?`, userMonth === currentMonth);
          
          if (userMonth === currentMonth) {
            console.log(`   ✅ MATCH! Adicionando ${user.displayName}`);
            currentMonthBirthdays.push(user);
          } else {
            console.log(`   ❌ Não é do mês atual`);
          }
        } else {
          if (index < 5) {
            console.log(`   ⚠️ Campo birthday não existe ou está vazio`);
          }
        }
      });
      
      console.log('\n📊 RESULTADO FINAL:');
      console.log('Total de aniversariantes encontrados:', currentMonthBirthdays.length);
      console.log('Lista:', currentMonthBirthdays.map(u => u.displayName));
      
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

      setBirthdays(currentMonthBirthdays);
    } catch (error) {
      console.error("❌ Erro ao carregar aniversariantes:", error);
      showError("Erro ao carregar a lista de aniversariantes.");
    } finally {
      setLoading(false);
    }
  }, [getAllUserProfiles, currentMonth]);

  useEffect(() => {
    fetchBirthdays();
    
    // Animação de confete ao carregar a página
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      
      // Confete da esquerda
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      
      // Confete da direita
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    return () => clearInterval(interval);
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

  const getMonthName = (monthIndex: number) => {
    const date = new Date();
    date.setMonth(monthIndex);
    return format(date, "MMMM", { locale: ptBR });
  };

  const handleSendCongrats = (user: UserProfile) => {
    if (user.email) {
      const userName = user.displayName || 'Colega';
      window.location.href = `mailto:${user.email}?subject=Feliz Aniversário!&body=Olá ${userName}, feliz aniversário! 🎉`;
      showSuccess(`E-mail aberto para ${userName}`);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Aniversariantes de {getMonthName(currentMonth)}</h1>
          <p className="text-sm opacity-90 text-center">Celebre os aniversários dos nossos colaboradores este mês!</p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cake className="h-5 w-5 text-pink-500" /> Aniversariantes do Mês
            </CardTitle>
            <CardDescription>
              {birthdays.length > 0 
                ? `${birthdays.length} ${birthdays.length === 1 ? 'colaborador faz' : 'colaboradores fazem'} aniversário este mês`
                : 'Nenhum aniversário registrado para este mês'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <div className="p-6 space-y-4">
                      <div className="flex justify-center">
                        <Skeleton className="h-20 w-20 rounded-full" />
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-3 w-3/4 mx-auto" />
                        <Skeleton className="h-3 w-1/2 mx-auto" />
                      </div>
                      <Skeleton className="h-9 w-full" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : birthdays.length === 0 ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-pink-100 dark:bg-pink-900/20 mb-4">
                  <Cake className="h-8 w-8 text-pink-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Nenhum aniversário registrado para este mês
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Não há colaboradores fazendo aniversário em {getMonthName(currentMonth)}. 
                  Volte no próximo mês para celebrar!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {birthdays.map(user => (
                  <Card 
                    key={user.uid} 
                    className="group overflow-hidden hover:shadow-xl transition-all duration-300 border-2 hover:border-blue-600 dark:hover:border-blue-500"
                  >
                    <div className="p-6 space-y-4">
                      {/* Avatar com borda azul */}
                      <div className="flex justify-center">
                        <div className="relative">
                          <Avatar className="h-20 w-20 border-4 border-blue-600 dark:border-blue-500 ring-4 ring-blue-100 dark:ring-blue-900/30">
                            <AvatarImage 
                              src={user.photoURL || undefined} 
                              alt={user.displayName || user.email} 
                              className="object-cover" 
                            />
                            <AvatarFallback className="text-lg font-bold bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                              {getInitials(user.displayName || user.email)}
                            </AvatarFallback>
                          </Avatar>
                          {/* Badge do dia */}
                          <div className="absolute -bottom-2 -right-2 bg-pink-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-bold text-sm shadow-lg">
                            {getBirthdayDay(user.birthday)}
                          </div>
                        </div>
                      </div>

                      {/* Informações */}
                      <div className="text-center space-y-2">
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white line-clamp-1">
                          {user.displayName || user.email?.split('@')[0]}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {user.position || "Cargo não definido"}
                        </p>
                        {user.department && (
                          <Badge variant="outline" className="text-xs">
                            <Building2 className="h-3 w-3 mr-1" />
                            {user.department}
                          </Badge>
                        )}
                      </div>

                      {/* Botão de ação */}
                      <Button
                        variant="default"
                        size="sm"
                        className="w-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendCongrats(user);
                        }}
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Enviar Parabéns
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default MonthlyBirthdaysPage;