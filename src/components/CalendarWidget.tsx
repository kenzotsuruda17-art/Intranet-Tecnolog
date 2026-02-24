"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Eye, PlusCircle, PartyPopper, Briefcase, Clock, MapPin } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, parse } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import "./calendar-widget.css"; // Importar estilos personalizados

interface Event {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string | null; // NOVO: Horário do evento (ex: "10:00")
  location?: string | null; // NOVO: Local do evento
  type: 'event' | 'holiday';
  createdBy: string;
  createdAt: number;
  imageUrl?: string | null;
  bannerImageUrl?: string | null;
  bannerTitle?: string | null;
}

const CalendarWidget = () => {
  const { getEvents, userRole } = useAuth();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const isManagerOrAdmin = userRole === "admin" || userRole === "manager";

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        const fetchedEvents = await getEvents();
        console.log("CalendarWidget: Eventos buscados do AuthContext:", fetchedEvents);
        setEvents(fetchedEvents);
      } catch (error) {
        console.error("Erro ao carregar eventos para o widget:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [getEvents]);

  const eventsForSelectedDate = events.filter(
    (event) => {
      const eventDateFormatted = format(parse(event.date, 'yyyy-MM-dd', new Date()), "yyyy-MM-dd");
      const selectedDateFormatted = format(selectedDate || new Date(), "yyyy-MM-dd");
      const isMatch = eventDateFormatted === selectedDateFormatted;
      return isMatch;
    }
  );

  // Limita a 3 eventos para exibição no widget
  const displayedEvents = eventsForSelectedDate.slice(0, 3);
  const hasMoreEvents = eventsForSelectedDate.length > 3;

  // NOVO: Função para obter todos os dias com eventos do mês
  const getEventDates = () => {
    const regularEvents = events.filter(event => event.type === 'event');
    return regularEvents.map(event => parse(event.date, 'yyyy-MM-dd', new Date()));
  };

  // NOVO: Função para obter todos os dias de feriado do mês
  const getHolidayDates = () => {
    const holidays = events.filter(event => event.type === 'holiday');
    return holidays.map(event => parse(event.date, 'yyyy-MM-dd', new Date()));
  };

  // NOVO: Função para contar eventos por tipo no mês atual
  const getMonthlyEventStats = () => {
    const currentMonth = selectedDate || new Date();
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    
    const monthEvents = events.filter(event => {
      const eventDate = parse(event.date, 'yyyy-MM-dd', new Date());
      return eventDate >= monthStart && eventDate <= monthEnd;
    });
    
    const holidays = monthEvents.filter(e => e.type === 'holiday').length;
    const regularEvents = monthEvents.filter(e => e.type === 'event').length;
    
    return { holidays, events: regularEvents };
  };

  const monthStats = getMonthlyEventStats();

  // NOVO: Função para obter eventos de um dia específico (para tooltips)
  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return events.filter(event => event.date === dateStr);
  };

  return (
    <Card className="shadow-md h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary" /> Calendário
          </CardTitle>
          {/* NOVO: Estatísticas do mês */}
          <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 bg-red-50 dark:bg-red-950/20 px-2 py-1 rounded">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span className="font-medium">{monthStats.events}</span>
              <span>Evento{monthStats.events !== 1 ? 's' : ''}</span>
            </span>
            <span className="flex items-center gap-1 bg-blue-50 dark:bg-blue-950/20 px-2 py-1 rounded">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="font-medium">{monthStats.holidays}</span>
              <span>Feriado{monthStats.holidays !== 1 ? 's' : ''}</span>
            </span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/calendar")}>
          <Eye className="h-4 w-4 mr-2" /> Ver Tudo
        </Button>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-4">
        <TooltipProvider>
          <div className="mb-4 max-w-md mx-auto">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border w-full"
              locale={ptBR}
              modifiers={{
                hasEvent: getEventDates(), // Eventos regulares
                hasHoliday: getHolidayDates(), // Feriados
                today: new Date(),
              }}
              modifiersStyles={{
                hasEvent: {
                  backgroundColor: '#ef4444', // Vermelho para eventos
                  color: '#ffffff',
                  borderRadius: '0.375rem',
                  fontWeight: 'bold',
                },
                hasHoliday: {
                  backgroundColor: '#3b82f6', // Azul para feriados
                  color: '#ffffff',
                  borderRadius: '0.375rem',
                  fontWeight: 'bold',
                },
                today: {
                  backgroundColor: '#1f2937', // Cinza escuro para hoje
                  color: '#ffffff',
                  borderRadius: '0.375rem',
                  fontWeight: 'bold',
                  border: '2px solid #f59e0b', // Borda dourada para destacar
                },
              }}
              modifiersClassNames={{
                hasEvent: 'calendar-event-day',
                hasHoliday: 'calendar-holiday-day',
                today: 'calendar-today-day',
              }}
              fromYear={new Date().getFullYear() - 5}
              toYear={new Date().getFullYear() + 5}
            />
          </div>
        </TooltipProvider>

        <h3 className="font-semibold text-md mb-3 border-b pb-2 flex items-center justify-between">
          <span>Eventos em {format(selectedDate || new Date(), "dd/MM/yyyy", { locale: ptBR })}</span>
          {eventsForSelectedDate.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {eventsForSelectedDate.length} evento{eventsForSelectedDate.length !== 1 ? 's' : ''}
            </span>
          )}
        </h3>

        {/* NOVO: Legenda do calendário */}
        <div className="mb-3 p-2 bg-muted/30 rounded-lg">
          <p className="text-xs font-medium mb-2">Legenda:</p>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-500 rounded"></div>
              <span>Eventos</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              <span>Feriados</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-gray-700 border-2 border-yellow-500 rounded"></div>
              <span>Hoje</span>
            </div>
          </div>
        </div>
        
        <ScrollArea className="flex-1 pr-2">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : displayedEvents.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              <p>Nenhum evento para esta data.</p>
              {isManagerOrAdmin && (
                <Button variant="link" className="mt-2" onClick={() => navigate("/calendar")}>
                  <PlusCircle className="h-4 w-4 mr-2" /> Adicionar Evento
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {displayedEvents.map((event) => {
                const displayTitle = event.bannerTitle || event.title;
                const EventIcon = event.type === 'holiday' ? PartyPopper : Briefcase;

                return (
                  <Card key={event.id} className={cn(
                    "shadow-sm overflow-hidden hover:shadow-md transition-all duration-200 border-l-4",
                    event.type === 'holiday' 
                      ? "border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20" 
                      : "border-l-red-500 bg-red-50/50 dark:bg-red-950/20"
                  )}>
                    <CardContent className="p-3 flex items-start space-x-3">
                      <div className={cn(
                        "flex-shrink-0 p-2 rounded-full",
                        event.type === 'holiday' 
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300" 
                          : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                      )}>
                        <EventIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <p className="font-semibold text-base leading-tight">{displayTitle}</p>
                          <span className={cn(
                            "text-xs px-2 py-1 rounded-full font-medium",
                            event.type === 'holiday'
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          )}>
                            {event.type === 'event' ? 'Evento' : 'Feriado'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {event.time && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 bg-muted/50 px-2 py-1 rounded">
                              <Clock className="h-3 w-3" /> {event.time}
                            </span>
                          )}
                          {event.location && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 bg-muted/50 px-2 py-1 rounded">
                              <MapPin className="h-3 w-3" /> {event.location}
                            </span>
                          )}
                        </div>
                        <Button variant="link" size="sm" className="h-auto p-0 mt-2 text-xs" onClick={() => navigate(`/events/${event.id}`)}>
                          Ver Detalhes →
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
          {hasMoreEvents && (
            <Button variant="outline" className="mt-4 w-full" onClick={() => navigate("/calendar")}>
              <Eye className="h-4 w-4 mr-2" /> Ver Mais Eventos ({eventsForSelectedDate.length - 3})
            </Button>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default CalendarWidget;