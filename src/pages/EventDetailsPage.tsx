"use client";

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Clock, MapPin, ArrowLeft, Link as LinkIcon, UserRound } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const EventDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getEventById, getUserDisplayName } = useAuth(); // Adicionado getUserDisplayName
  const [event, setEvent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatorName, setCreatorName] = useState<string | null>(null); // Estado para o nome do criador

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) {
        navigate("/calendar");
        return;
      }
      setLoading(true);
      try {
        const fetchedEvent = await getEventById(id);
        if (fetchedEvent) {
          setEvent(fetchedEvent);
          if (fetchedEvent.createdBy) {
            const name = await getUserDisplayName(fetchedEvent.createdBy);
            setCreatorName(name);
          }
        } else {
          navigate("/calendar"); // Redirect if event not found
        }
      } catch (error) {
        console.error("Erro ao buscar detalhes do evento:", error);
        navigate("/calendar"); // Redirect on error
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id, getEventById, navigate, getUserDisplayName]);

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <Skeleton className="w-full h-64 rounded-lg mb-8" />
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="col-span-2 shadow-md">
              <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
            <Card className="col-span-1 shadow-md">
              <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  if (!event) {
    return null; // Should be handled by navigate("/calendar")
  }

  const displayBannerImageUrl = event.bannerImageUrl || 'linear-gradient(to right, #1c64be, #1d83b6)';
  const bannerStyle = event.bannerImageUrl
    ? { backgroundImage: `url(${event.bannerImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: displayBannerImageUrl };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div
          className="relative w-full rounded-lg overflow-hidden mb-8 shadow-lg flex items-center justify-center text-center p-6"
          style={{ ...bannerStyle, height: `${event.bannerHeight || 250}px` }}
        >
          <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center text-white p-4">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{event.bannerTitle || event.title}</h1>
            <p className="text-lg md:text-xl opacity-90 mb-4">{event.bannerSubtitle || event.description}</p>
            {event.bannerButtonText && event.bannerButtonLink && (
              <Button asChild className="bg-white text-[#1c64be] hover:bg-gray-100 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700">
                <a href={event.bannerButtonLink} target="_blank" rel="noopener noreferrer">
                  <LinkIcon className="mr-2 h-4 w-4" /> {event.bannerButtonText}
                </a>
              </Button>
            )}
          </div>
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate("/calendar")}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="col-span-2 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" /> Detalhes do Evento
              </CardTitle>
              <CardDescription>Informações completas sobre o evento.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg font-semibold">{event.title}</p>
              <p className="text-muted-foreground">{event.description}</p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarIcon className="h-4 w-4" />
                <span>{format(new Date(event.date), "PPP", { locale: ptBR })}</span>
              </div>
              {event.time && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{event.time}</span>
                </div>
              )}
              {event.location && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{event.location}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Tipo: {event.type === 'event' ? 'Evento' : 'Feriado'}</span>
              </div>
              {event.imageUrl && (
                <div className="mt-4">
                  <h4 className="font-semibold mb-2">Imagem do Conteúdo:</h4>
                  <img src={event.imageUrl} alt={event.title} className="max-h-60 w-full object-cover rounded-md" />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-1 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" /> Informações Adicionais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <UserRound className="h-4 w-4" /> Criado por: {creatorName || "Carregando..."}
              </p>
              <p className="text-sm text-muted-foreground">
                Criado em: {
                  event.createdAt && !isNaN(event.createdAt) 
                    ? format(new Date(event.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })
                    : "Data inválida"
                }
              </p>
              {/* Adicione mais informações adicionais aqui, se houver */}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default EventDetailsPage;