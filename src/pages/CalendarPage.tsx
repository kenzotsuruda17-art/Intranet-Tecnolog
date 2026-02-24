"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, PlusCircle, Trash2, Edit, Image as ImageIcon, XCircle, Maximize2, Link as LinkIcon, Eye, Clock, MapPin, ListTodo } from "lucide-react"; // Adicionado ListTodo
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parse } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { showSuccess, showError } from "../utils/toast";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importar Tabs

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
  imageUrl?: string | null; // Existing image for event content
  // New fields for event banner
  bannerImageUrl?: string | null;
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  bannerButtonText?: string | null;
  bannerButtonLink?: string | null;
  bannerHeight?: number | null;
}

const CalendarPage = () => {
  const { userRole, createEvent, getEvents, getEventById, deleteEvent, updateEvent } = useAuth();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddEventDialogOpen, setIsAddEventDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [currentEvent, setCurrentEvent] = useState<Event | null>(null);
  const [activeTab, setActiveTab] = useState("daily"); // Estado para controlar a aba ativa

  // Form states for event content
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventDate, setEventDate] = useState<Date | undefined>(new Date());
  const [eventTime, setEventTime] = useState(""); // NOVO: Estado para o horário
  const [eventLocation, setEventLocation] = useState(""); // NOVO: Estado para o local
  const [eventType, setEventType] = useState<'event' | 'holiday'>('event');
  const [eventImageFile, setEventImageFile] = useState<File | null>(null);
  const [eventImagePreview, setEventImagePreview] = useState<string | null>(null);
  const [removeExistingEventImage, setRemoveExistingEventImage] = useState(false);

  // Form states for event banner
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerButtonText, setBannerButtonText] = useState("");
  const [bannerButtonLink, setBannerButtonLink] = useState("");
  const [bannerHeight, setBannerHeight] = useState<number[]>([250]);
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  const [bannerImagePreview, setBannerImagePreview] = useState<string | null>(null);
  const [removeExistingBannerImage, setRemoveExistingBannerImage] = useState(false);

  const isManagerOrAdmin = userRole === "admin" || userRole === "manager"; // Nova variável para verificar se é admin ou gestor

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (currentEvent) {
      setEventTitle(currentEvent.title);
      setEventDescription(currentEvent.description);
      setEventDate(parse(currentEvent.date, 'yyyy-MM-dd', new Date())); // Usando parse
      setEventTime(currentEvent.time || ""); // NOVO: Popula o horário
      setEventLocation(currentEvent.location || ""); // NOVO: Popula o local
      setEventType(currentEvent.type);
      setEventImagePreview(currentEvent.imageUrl || null);
      setRemoveExistingEventImage(false); // Reset on edit open

      setBannerTitle(currentEvent.bannerTitle || "");
      setBannerSubtitle(currentEvent.bannerSubtitle || "");
      setBannerButtonText(currentEvent.bannerButtonText || "");
      setBannerButtonLink(currentEvent.bannerButtonLink || "");
      setBannerHeight([currentEvent.bannerHeight || 250]);
      setBannerImagePreview(currentEvent.bannerImageUrl || null);
      setRemoveExistingBannerImage(false); // Reset on edit open
    }
  }, [currentEvent]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const fetchedEvents = await getEvents();
      setEvents(fetchedEvents);
    } catch (error) {
      showError("Erro ao carregar eventos.");
      console.error("Erro ao buscar eventos:", error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEventTitle("");
    setEventDescription("");
    setEventDate(new Date());
    setEventTime(""); // NOVO: Reseta o horário
    setEventLocation(""); // NOVO: Reseta o local
    setEventType('event');
    setEventImageFile(null);
    setEventImagePreview(null);
    setRemoveExistingEventImage(false);

    setBannerTitle("");
    setBannerSubtitle("");
    setBannerButtonText("");
    setBannerButtonLink("");
    setBannerHeight([250]);
    setBannerImageFile(null);
    setBannerImagePreview(null);
    setRemoveExistingBannerImage(false);
    setCurrentEvent(null);
  };

  const handleAddEvent = async () => {
    if (!eventTitle || !eventDescription || !eventDate || !eventType) {
      showError("Por favor, preencha todos os campos obrigatórios.");
      return;
    }
    try {
      await createEvent(
        {
          title: eventTitle,
          description: eventDescription,
          date: format(eventDate, "yyyy-MM-dd"),
          time: eventTime || null, // NOVO: Passa o horário
          location: eventLocation || null, // NOVO: Passa o local
          type: eventType,
          bannerTitle: bannerTitle || null,
          bannerSubtitle: bannerSubtitle || null,
          bannerButtonText: bannerButtonText || null,
          bannerButtonLink: bannerButtonLink || null,
          bannerHeight: bannerHeight[0] || null,
        },
        eventImageFile,
        bannerImageFile
      );
      showSuccess("Evento adicionado com sucesso!");
      setIsAddEventDialogOpen(false);
      resetForm();
      fetchEvents(); // Garante que a lista de eventos seja atualizada
    } catch (error: any) {
      showError(`Erro ao adicionar evento: ${error.message}`);
    }
  };

  const handleEditEvent = async () => {
    if (!currentEvent || !eventTitle || !eventDescription || !eventDate || !eventType) {
      showError("Por favor, preencha todos os campos obrigatórios.");
      return;
    }
    try {
      await updateEvent(
        currentEvent.id,
        {
          title: eventTitle,
          description: eventDescription,
          date: format(eventDate, "yyyy-MM-dd"),
          time: eventTime || null, // NOVO: Passa o horário
          location: eventLocation || null, // NOVO: Passa o local
          type: eventType,
          bannerTitle: bannerTitle || null,
          bannerSubtitle: bannerSubtitle || null,
          bannerButtonText: bannerButtonText || null,
          bannerButtonLink: bannerButtonLink || null,
          bannerHeight: bannerHeight[0] || null,
        },
        eventImageFile,
        bannerImageFile,
        removeExistingEventImage,
        removeExistingBannerImage
      );
      showSuccess("Evento atualizado com sucesso!");
      setIsEditDialogOpen(false);
      resetForm();
      fetchEvents(); // Garante que a lista de eventos seja atualizada
    } catch (error: any) {
      showError(`Erro ao atualizar evento: ${error.message}`);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await deleteEvent(eventId);
      showSuccess("Evento excluído com sucesso!");
      fetchEvents(); // Garante que a lista de eventos seja atualizada
    } catch (error: any) {
      showError(`Erro ao excluir evento: ${error.message}`);
    }
  };

  const handleEventImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEventImageFile(file);
      setEventImagePreview(URL.createObjectURL(file));
      setRemoveExistingEventImage(false);
    } else {
      setEventImageFile(null);
      setEventImagePreview(currentEvent?.imageUrl || null);
    }
  };

  const handleRemoveEventImage = () => {
    setEventImageFile(null);
    setEventImagePreview(null);
    setRemoveExistingEventImage(true);
  };

  const handleBannerImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerImageFile(file);
      setBannerImagePreview(URL.createObjectURL(file));
      setRemoveExistingBannerImage(false);
    } else {
      setBannerImageFile(null);
      setBannerImagePreview(currentEvent?.bannerImageUrl || null);
    }
  };

  const handleRemoveBannerImage = () => {
    setBannerImageFile(null);
    setBannerImagePreview(null);
    setRemoveExistingBannerImage(true);
  };

  const eventsForSelectedDate = events.filter(
    (event) => format(parse(event.date, 'yyyy-MM-dd', new Date()), "yyyy-MM-dd") === format(selectedDate || new Date(), "yyyy-MM-dd") // Usando parse
  );

  // NOVO: Função para obter todos os dias de feriado do mês
  const getHolidayDates = () => {
    const holidays = events.filter(event => event.type === 'holiday');
    return holidays.map(event => parse(event.date, 'yyyy-MM-dd', new Date()));
  };

  // Ordena todos os eventos por data e depois por horário
  const allEventsSorted = [...events].sort((a, b) => {
    const dateA = parse(a.date, 'yyyy-MM-dd', new Date()).getTime();
    const dateB = parse(b.date, 'yyyy-MM-dd', new Date()).getTime();
    if (dateA !== dateB) return dateA - dateB;

    // Se as datas são iguais, compara pelo horário
    const timeA = a.time ? parseInt(a.time.replace(':', ''), 10) : -1; // -1 para eventos sem horário irem para o início
    const timeB = b.time ? parseInt(b.time.replace(':', ''), 10) : -1;
    return timeA - timeB;
  });

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Calendário de Eventos</h1>
          <p className="text-sm opacity-90">Gerencie e visualize os eventos e feriados da empresa.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar View */}
          <Card className="lg:col-span-2 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Visualização do Calendário</CardTitle>
              {isManagerOrAdmin && ( // Alterado: Botão visível para admin e gestor
                <Button onClick={() => { setIsAddEventDialogOpen(true); resetForm(); }}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Evento
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <div className=""> {/* Removido max-w-xl e mx-auto */}
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border w-full"
                  locale={ptBR}
                  modifiers={{
                    hasEvent: events.filter(e => e.type === 'event').map(e => parse(e.date, 'yyyy-MM-dd', new Date())),
                    hasHoliday: getHolidayDates(), // NOVO: Modificador para feriados
                    today: new Date(),
                  }}
                  modifiersStyles={{
                    hasEvent: {
                      backgroundColor: '#1c64be !important', // Azul para eventos/feriados
                      color: '#ffffff !important',
                      borderRadius: '0.375rem',
                    },
                    hasHoliday: { // NOVO: Estilo para feriados
                      backgroundColor: '#3b82f6 !important', // Azul mais claro para feriados
                      color: '#ffffff !important',
                      borderRadius: '0.375rem',
                    },
                    selected: { // Torna o estilo de seleção transparente para não sobrescrever outros
                      backgroundColor: 'transparent !important',
                      color: 'inherit !important',
                      borderRadius: '0.375rem',
                    },
                    today: { // Este deve ser o último a ser aplicado para ter prioridade
                      backgroundColor: '#ef4444 !important', // Vermelho para o dia atual
                      color: '#ffffff !important',
                      borderRadius: '0.375rem',
                    },
                  }}
                  fromYear={1900} // Opcional: Define o ano inicial para o dropdown
                  toYear={new Date().getFullYear() + 5} // Opcional: Define o ano final para o dropdown
                />
              </div>
            </CardContent>
          </Card>

          {/* Events List (Tabs) */}
          <Card className="lg:col-span-1 shadow-md">
            <CardHeader className="pb-2">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="daily" className="flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4" /> Eventos em {format(selectedDate || new Date(), "dd/MM", { locale: ptBR })}
                  </TabsTrigger>
                  <TabsTrigger value="all" className="flex items-center gap-2">
                    <ListTodo className="h-4 w-4" /> Todos os Eventos
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="daily" className="mt-4">
                  <CardContent className="p-0">
                    {loading ? (
                      <p>Carregando eventos...</p>
                    ) : eventsForSelectedDate.length === 0 ? (
                      <p className="text-muted-foreground">Nenhum evento para esta data.</p>
                    ) : (
                      <div className="space-y-4">
                        {eventsForSelectedDate.map((event) => {
                          const displayImageUrl = event.bannerImageUrl || event.imageUrl;
                          const displayTitle = event.bannerTitle || event.title;

                          return (
                            <Card key={event.id} className="shadow-sm overflow-hidden">
                              {displayImageUrl && (
                                <div
                                  className="h-32 w-full bg-cover bg-center"
                                  style={{ backgroundImage: `url(${displayImageUrl})` }}
                                ></div>
                              )}
                              <CardContent className="p-3">
                                <h3 className="font-semibold text-lg mb-1">{displayTitle}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                                <p className="text-xs text-muted-foreground mt-1">Tipo: {event.type === 'event' ? 'Evento' : 'Feriado'}</p>
                                {event.time && (
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                    <Clock className="h-3 w-3" /> {event.time}
                                  </p>
                                )}
                                {event.location && (
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                    <MapPin className="h-3 w-3" /> {event.location}
                                  </p>
                                )}
                                <div className="flex gap-2 mt-3">
                                  <Button variant="outline" size="sm" onClick={() => navigate(`/events/${event.id}`)}>
                                    <Eye className="h-4 w-4 mr-2" /> Ver Detalhes
                                  </Button>
                                  {isManagerOrAdmin && (
                                    <>
                                      <Button variant="outline" size="sm" onClick={() => { setCurrentEvent(event); setIsEditDialogOpen(true); }}>
                                        <Edit className="h-4 w-4 mr-2" /> Editar
                                      </Button>
                                      <Button variant="destructive" size="sm" onClick={() => handleDeleteEvent(event.id)}>
                                        <Trash2 className="h-4 w-4 mr-2" /> Excluir
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </TabsContent>
                <TabsContent value="all" className="mt-4">
                  <CardContent className="p-0">
                    {loading ? (
                      <p>Carregando todos os eventos...</p>
                    ) : allEventsSorted.length === 0 ? (
                      <p className="text-muted-foreground">Nenhum evento registrado.</p>
                    ) : (
                      <div className="space-y-4">
                        {allEventsSorted.map((event) => {
                          const displayImageUrl = event.bannerImageUrl || event.imageUrl;
                          const displayTitle = event.bannerTitle || event.title;

                          return (
                            <Card key={event.id} className="shadow-sm overflow-hidden">
                              {displayImageUrl && (
                                <div
                                  className="h-32 w-full bg-cover bg-center"
                                  style={{ backgroundImage: `url(${displayImageUrl})` }}
                                ></div>
                              )}
                              <CardContent className="p-3">
                                <h3 className="font-semibold text-lg mb-1">{displayTitle}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  <CalendarIcon className="h-3 w-3 inline-block mr-1" />
                                  {format(parse(event.date, 'yyyy-MM-dd', new Date()), "dd/MM/yyyy", { locale: ptBR })}
                                  {event.time && (
                                    <span className="ml-2 flex items-center gap-1 inline-flex">
                                      <Clock className="h-3 w-3" /> {event.time}
                                    </span>
                                  )}
                                </p>
                                {event.location && (
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                    <MapPin className="h-3 w-3" /> {event.location}
                                  </p>
                                )}
                                <p className="text-xs text-muted-foreground mt-1">Tipo: {event.type === 'event' ? 'Evento' : 'Feriado'}</p>
                                <div className="flex gap-2 mt-3">
                                  <Button variant="outline" size="sm" onClick={() => navigate(`/events/${event.id}`)}>
                                    <Eye className="h-4 w-4 mr-2" /> Ver Detalhes
                                  </Button>
                                  {isManagerOrAdmin && (
                                    <>
                                      <Button variant="outline" size="sm" onClick={() => { setCurrentEvent(event); setIsEditDialogOpen(true); }}>
                                        <Edit className="h-4 w-4 mr-2" /> Editar
                                      </Button>
                                      <Button variant="destructive" size="sm" onClick={() => handleDeleteEvent(event.id)}>
                                        <Trash2 className="h-4 w-4 mr-2" /> Excluir
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </TabsContent>
              </Tabs>
            </CardHeader>
          </Card>
        </div>

        {/* Add Event Dialog */}
        <Dialog open={isAddEventDialogOpen} onOpenChange={setIsAddEventDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Evento</DialogTitle>
              <DialogDescription>Preencha os detalhes para criar um novo evento ou feriado.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <h4 className="font-semibold text-lg border-b pb-2">Detalhes do Evento</h4>
              <div className="space-y-2">
                <Label htmlFor="eventTitle">Título</Label>
                <Input id="eventTitle" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventDescription">Descrição</Label>
                <Textarea id="eventDescription" value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="eventDate">Data</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !eventDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {eventDate ? format(eventDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={eventDate}
                        onSelect={setEventDate}
                        initialFocus
                        locale={ptBR}
                        fromYear={1900}
                        toYear={new Date().getFullYear() + 5}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="eventTime">Horário (Opcional)</Label>
                  <Input id="eventTime" type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventLocation">Local (Opcional)</Label>
                <Input id="eventLocation" value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} placeholder="Ex: Sala de Reuniões, Online" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventType">Tipo</Label>
                <Select value={eventType} onValueChange={(value: 'event' | 'holiday') => setEventType(value)}>
                  <SelectTrigger id="eventType">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="event">Evento</SelectItem>
                    <SelectItem value="holiday">Feriado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventImage">Imagem do Conteúdo (Opcional)</Label>
                <Input id="eventImage" type="file" accept="image/*" onChange={handleEventImageChange} />
                {eventImagePreview && (
                  <div className="relative mt-2">
                    <img src={eventImagePreview} alt="Pré-visualização" className="max-h-40 w-full object-cover rounded-md" />
                    <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveEventImage}>
                      <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              <h4 className="font-semibold text-lg border-b pb-2 mt-6">Banner Personalizado (Opcional)</h4>
              <div className="space-y-2">
                <Label htmlFor="bannerTitle">Título do Banner</Label>
                <Input id="bannerTitle" value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerSubtitle">Subtítulo do Banner</Label>
                <Textarea id="bannerSubtitle" value={bannerSubtitle} onChange={(e) => setBannerSubtitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerButtonText">Texto do Botão (Opcional)</Label>
                <Input id="bannerButtonText" value={bannerButtonText} onChange={(e) => setBannerButtonText(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerButtonLink">Link do Botão (Opcional)</Label>
                <Input id="bannerButtonLink" value={bannerButtonLink} onChange={(e) => setBannerButtonLink(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerHeight" className="flex items-center gap-1">
                  <Maximize2 className="h-4 w-4 text-muted-foreground" /> Altura do Banner (px): {bannerHeight[0]}
                </Label>
                <Slider
                  id="bannerHeight"
                  min={150}
                  max={500}
                  step={10}
                  value={bannerHeight}
                  onValueChange={setBannerHeight}
                  className="w-[60%]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bannerImage">Imagem de Fundo do Banner (Opcional)</Label>
                <Input id="bannerImage" type="file" accept="image/*" onChange={handleBannerImageChange} />
                {bannerImagePreview && (
                  <div className="relative mt-2">
                    <img src={bannerImagePreview} alt="Pré-visualização do Banner" className="max-h-40 w-full object-cover rounded-md" />
                    <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveBannerImage}>
                      <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddEventDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleAddEvent}>Adicionar Evento</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Event Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Evento</DialogTitle>
              <DialogDescription>Faça alterações nos detalhes do evento.</DialogDescription>
            </DialogHeader>
            {currentEvent && (
              <div className="grid gap-4 py-4">
                <h4 className="font-semibold text-lg border-b pb-2">Detalhes do Evento</h4>
                <div className="space-y-2">
                  <Label htmlFor="editEventTitle">Título</Label>
                  <Input id="editEventTitle" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editEventDescription">Descrição</Label>
                  <Textarea id="editEventDescription" value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} required />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="editEventDate">Data</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !eventDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {eventDate ? format(eventDate, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={eventDate}
                          onSelect={setEventDate}
                          initialFocus
                          locale={ptBR}
                          fromYear={1900}
                          toYear={new Date().getFullYear() + 5}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="editEventTime">Horário (Opcional)</Label>
                    <Input id="editEventTime" type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editEventLocation">Local (Opcional)</Label>
                  <Input id="editEventLocation" value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} placeholder="Ex: Sala de Reuniões, Online" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editEventType">Tipo</Label>
                  <Select value={eventType} onValueChange={(value: 'event' | 'holiday') => setEventType(value)}>
                    <SelectTrigger id="editEventType">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">Evento</SelectItem>
                      <SelectItem value="holiday">Feriado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editEventImage">Imagem do Conteúdo (Opcional)</Label>
                  <Input id="editEventImage" type="file" accept="image/*" onChange={handleEventImageChange} />
                  {(eventImagePreview || currentEvent.imageUrl) && (
                    <div className="relative mt-2">
                      <img src={eventImagePreview || currentEvent.imageUrl || ""} alt="Pré-visualização" className="max-h-40 w-full object-cover rounded-md" />
                      <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveEventImage}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <h4 className="font-semibold text-lg border-b pb-2 mt-6">Banner Personalizado (Opcional)</h4>
                <div className="space-y-2">
                  <Label htmlFor="editBannerTitle">Título do Banner</Label>
                  <Input id="editBannerTitle" value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBannerSubtitle">Subtítulo do Banner</Label>
                  <Textarea id="editBannerSubtitle" value={bannerSubtitle} onChange={(e) => setBannerSubtitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBannerButtonText">Texto do Botão (Opcional)</Label>
                  <Input id="editBannerButtonText" value={bannerButtonText} onChange={(e) => setBannerButtonText(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBannerButtonLink">Link do Botão (Opcional)</Label>
                  <Input id="editBannerButtonLink" value={bannerButtonLink} onChange={(e) => setBannerButtonLink(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBannerHeight" className="flex items-center gap-1">
                    <Maximize2 className="h-4 w-4 text-muted-foreground" /> Altura do Banner (px): {bannerHeight[0]}
                  </Label>
                  <Slider
                    id="editBannerHeight"
                    min={150}
                    max={500}
                    step={10}
                    value={bannerHeight}
                    onValueChange={setBannerHeight}
                    className="w-[60%]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBannerImage">Imagem de Fundo do Banner (Opcional)</Label>
                  <Input id="editBannerImage" type="file" accept="image/*" onChange={handleBannerImageChange} />
                  {bannerImagePreview && (
                    <div className="relative mt-2">
                      <img src={bannerImagePreview} alt="Pré-visualização do Banner" className="max-h-40 w-full object-cover rounded-md" />
                      <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveBannerImage}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleEditEvent}>Salvar Alterações</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default CalendarPage;