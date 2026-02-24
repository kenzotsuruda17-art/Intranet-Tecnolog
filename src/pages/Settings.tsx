"use client";

import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ShieldCheck, Bell, Clock, Users, Mail, BellRing, FileText, Settings as SettingsIcon, Home, Trash2, Monitor, Smartphone, ImageDown, UserCog, Flag, RefreshCw } from "lucide-react"; // NOVO: Adicionado RefreshCw
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PrivateFilesPage from "./PrivateFilesPage"; // Importa a nova página de arquivos privados
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface UserDevice {
  id: string;
  userId: string;
  deviceName: string;
  userAgent: string;
  ipAddress: string;
  lastLogin: number;
  isTrusted: boolean;
}

const Settings = () => {
  const { currentUser, userProfile, userRole, updateUserProfile, loadingAuth, getDevices, removeDevice, sendTestEmail, triggerImageCompression, requestNotificationPermissionAndGetToken, deleteMessagingToken, sendPushNotification, forceTokenRefreshAndLogClaims } = useAuth(); // NOVO: Adicionado forceTokenRefreshAndLogClaims
  const navigate = useNavigate();

  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(userProfile?.emailNotificationsEnabled || false);
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(userProfile?.pushNotificationsEnabled || false);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState<string>(String(userProfile?.sessionTimeoutMinutes || 60));
  const [loading, setLoading] = useState(false);
  const [connectedDevices, setConnectedDevices] = useState<UserDevice[]>([]
  );
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [loadingImageCompression, setLoadingImageCompression] = useState(false);


  const isAdmin = userRole === "admin";

  useEffect(() => {
    if (userProfile) {
      setEmailNotificationsEnabled(userProfile.emailNotificationsEnabled || false);
      setPushNotificationsEnabled(userProfile.pushNotificationsEnabled || false);
      setSessionTimeoutMinutes(String(userProfile.sessionTimeoutMinutes || 60));
    }
  }, [userProfile]);

  useEffect(() => {
    if (currentUser) {
      fetchConnectedDevices();
    }
  }, [currentUser]);

  const fetchConnectedDevices = async () => {
    if (!currentUser) return;
    setLoadingDevices(true);
    try {
      const devices = await getDevices(currentUser.uid);
      setConnectedDevices(devices);
    } catch (error) {
      console.error("Erro ao carregar dispositivos conectados:", error);
      showError("Erro ao carregar dispositivos conectados.");
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleRemoveDevice = async (deviceId: string) => {
    setLoading(true);
    try {
      await removeDevice(deviceId);
      fetchConnectedDevices(); // Refresh the list
    } catch (error) {
      console.error("Erro ao remover dispositivo:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      await updateUserProfile({
        emailNotificationsEnabled,
        pushNotificationsEnabled,
        sessionTimeoutMinutes: parseInt(sessionTimeoutMinutes),
      });
      showSuccess("Configurações salvas com sucesso!");
    } catch (error) {
      showError("Erro ao salvar configurações.");
      console.error("Erro ao salvar configurações:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePushNotifications = async (checked: boolean) => {
    setLoading(true);
    try {
      if (checked) {
        const token = await requestNotificationPermissionAndGetToken();
        if (token) {
          await updateUserProfile({ pushNotificationsEnabled: true, messagingToken: token });
          setPushNotificationsEnabled(true);
          showSuccess("Notificações push ativadas com sucesso!");
        } else {
          // Permissão negada ou erro ao obter token
          setPushNotificationsEnabled(false); // Garante que o switch volte ao estado original
          showError("Não foi possível ativar as notificações push. Verifique as permissões do navegador.");
        }
      } else {
        await deleteMessagingToken(); // Remove o token do Firestore
        await updateUserProfile({ pushNotificationsEnabled: false, messagingToken: null });
        setPushNotificationsEnabled(false);
        showSuccess("Notificações push desativadas com sucesso!");
      }
    } catch (error) {
      console.error("Erro ao gerenciar notificações push:", error);
      showError("Falha ao gerenciar notificações push.");
    } finally {
      setLoading(false);
    }
  };

  const handleTestPushNotification = async () => {
    if (!currentUser?.uid) {
      showError("Não foi possível obter o UID do usuário para teste.");
      return;
    }
    if (!userProfile?.messagingToken) {
      showError("Nenhum token de notificação push encontrado para este dispositivo. Ative as notificações push primeiro.");
      return;
    }
    setLoading(true);
    try {
      await sendPushNotification('TEST_NOTIFICATION', currentUser.uid); // SECURE: Uses template
    } catch (error) {
      console.error("Erro ao enviar notificação push de teste:", error);
      showError("Falha ao enviar notificação push de teste.");
    } finally {
      setLoading(false);
    }
  };

  const handleTestEmailNotification = async () => {
    if (!currentUser?.email) {
      showError("Não foi possível obter o e-mail do usuário para teste.");
      return;
    }
    setLoading(true);
    try {
      await sendTestEmail(); // SECURE: No email parameter
    } catch (error) {
      console.error("Erro ao enviar e-mail de teste:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerImageCompression = async () => {
    setLoadingImageCompression(true);
    try {
      await triggerImageCompression();
    } catch (error) {
      console.error("Erro ao disparar compactação de imagens:", error);
    } finally {
      setLoadingImageCompression(false);
    }
  };

  const handleForceSetAdminRole = async () => {
    if (!currentUser || !userProfile) {
      showError("Nenhum usuário logado ou perfil não carregado.");
      return;
    }
    setLoading(true);
    try {
      // Step 1: Temporarily set to 'user' if already 'admin' to force a change
      if (userProfile.role === "admin") {
        await updateUserProfile({ role: "user" });
        console.log("Temporarily set role to 'user' to force trigger.");
        // Give a small delay to ensure Firestore processes the first write
        await new Promise(resolve => setTimeout(resolve, 1000)); 
      }
      
      // Step 2: Set role to 'admin'
      await updateUserProfile({ role: "admin" });
      showSuccess("Seu papel foi definido como 'admin'. Por favor, faça logout e login novamente para aplicar as mudanças.");
    } catch (error) {
      showError("Erro ao forçar o papel de admin.");
      console.error("Erro ao forçar o papel de admin:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loadingAuth) {
    return <Layout><div className="min-h-screen flex items-center justify-center">Carregando...</div></Layout>;
  }

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Configurações</h1>
          <p className="text-sm opacity-90">Gerencie as configurações do sistema</p>
        </div>

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="flex w-full h-auto">
            <TabsTrigger value="general" className="flex-1 flex items-center justify-center gap-2 py-2">
              <SettingsIcon className="h-4 w-4" /> Geral
            </TabsTrigger>
            <TabsTrigger value="security" className="flex-1 flex items-center justify-center gap-2 py-2">
              <ShieldCheck className="h-4 w-4" /> Segurança
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex-1 flex items-center justify-center gap-2 py-2">
              <Bell className="h-4 w-4" /> Notificações
            </TabsTrigger>
            <TabsTrigger value="files" className="flex-1 flex items-center justify-center gap-2 py-2">
              <FileText className="h-4 w-4" /> Arquivos
            </TabsTrigger>
            {/* A aba 'Administrador' agora é condicional */}
            {isAdmin && (
              <TabsTrigger value="admin" className="flex-1 flex items-center justify-center gap-2 py-2">
                <Users className="h-4 w-4" /> Administrador
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="general" className="mt-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="h-5 w-5" /> Configurações Gerais
                </CardTitle>
                <CardDescription>Ajuste as configurações básicas da sua conta.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">Nenhuma configuração geral adicional no momento.</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5" /> Configurações de Segurança
                </CardTitle>
                <CardDescription>Gerencie a segurança da sua conta.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between space-x-2">
                  <Label htmlFor="two-factor-auth" className="text-base">
                    Autenticação de Dois Fatores (2FA)
                    <p className="text-sm text-muted-foreground">Adicionar uma camada extra de segurança à sua conta</p>
                  </Label>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/2fa-setup")}
                    disabled={loading}
                  >
                    {userProfile?.twoFactorEnabled ? "Gerenciar" : "Configurar"}
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sessionTimeout" className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-muted-foreground" /> Timeout de Sessão
                    <p className="text-sm text-muted-foreground">Tempo para desconectar automaticamente após inatividade</p>
                  </Label>
                  <Select value={sessionTimeoutMinutes} onValueChange={setSessionTimeoutMinutes} disabled={loading}>
                    <SelectTrigger id="sessionTimeout">
                      <SelectValue placeholder="Selecione o tempo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 Minutos</SelectItem>
                      <SelectItem value="60">1 Hora</SelectItem>
                      <SelectItem value="120">2 Horas</SelectItem>
                      <SelectItem value="240">4 Horas</SelectItem>
                      <SelectItem value="0">Nunca (Não recomendado)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    (A aplicação do timeout de sessão por inatividade requer lógica adicional no lado do cliente.)
                  </p>
                </div>
                <div className="space-y-2 p-4 border rounded-md bg-muted/20">
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                    <BellRing className="h-5 w-5" /> Dicas de Segurança
                  </h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 pl-4">
                    <li>Ative a autenticação de dois fatores para maior segurança.</li>
                    <li>Use senhas fortes e únicas.</li>
                    <li>Configure um timeout de sessão adequado ao seu uso.</li>
                    <li>Mantenha seus dados de login sempre atualizados.</li>
                  </ul>
                </div>
                <div className="space-y-2 p-4 border rounded-md bg-muted/20">
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                    <Monitor className="h-5 w-5" /> Dispositivos Conectados
                  </h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Gerencie os dispositivos que acessaram sua conta.
                  </p>
                  {loadingDevices ? (
                    <p className="text-sm text-muted-foreground">Carregando dispositivos...</p>
                  ) : connectedDevices.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum dispositivo conectado encontrado.</p>
                  ) : (
                    <div className="space-y-2">
                      {connectedDevices.map((device) => (
                        <div key={device.id} className="flex items-center justify-between p-2 border rounded-md bg-background">
                          <div className="flex flex-col">
                            <span className="font-medium text-sm flex items-center gap-1">
                              {device.userAgent.includes("Mobile") || device.userAgent.includes("Android") || device.userAgent.includes("iPhone") ? (
                                <Smartphone className="h-4 w-4" />
                              ) : (
                                <Monitor className="h-4 w-4" />
                              )}
                              {device.deviceName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Último acesso: {
                                device.lastLogin && !isNaN(device.lastLogin) 
                                  ? format(new Date(device.lastLogin), "dd/MM/yyyy HH:mm", { locale: ptBR })
                                  : "Data inválida"
                              }
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {device.isTrusted ? "Confiável (2FA ignorado)" : "Não Confiável (2FA necessário)"}
                            </span>
                          </div>
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => handleRemoveDevice(device.id)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Remover dispositivo</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" /> Configurações de Notificações
                </CardTitle>
                <CardDescription>Receber notificações importantes por email</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between space-x-2">
                  <Label htmlFor="emailNotifications" className="text-base">
                    Notificações por Email
                  </Label>
                  <Switch
                    id="emailNotifications"
                    checked={emailNotificationsEnabled}
                    onCheckedChange={setEmailNotificationsEnabled}
                    disabled={loading}
                  />
                </div>
                <div className="flex items-center justify-between space-x-2">
                  <Label htmlFor="pushNotifications" className="text-base">
                    Notificações Push
                  </Label>
                  <Switch
                    id="pushNotifications"
                    checked={pushNotificationsEnabled}
                    onCheckedChange={handleTogglePushNotifications}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2 p-4 border rounded-md bg-muted/20">
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                    <BellRing className="h-5 w-5" /> Status das Notificações
                  </h4>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Notificações Push</Label>
                    <span className={`text-sm font-medium ${pushNotificationsEnabled ? "text-green-500" : "text-red-500"}`}>
                      {pushNotificationsEnabled ? "Habilitadas" : "Desabilitadas"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Notificações por Email</Label>
                    <span className={`text-sm font-medium ${emailNotificationsEnabled ? "text-green-500" : "text-red-500"}`}>
                      {emailNotificationsEnabled ? "Habilitadas" : "Desabilitadas"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 p-4 border rounded-md bg-muted/20">
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                    <Mail className="h-5 w-5" /> Testar Notificações
                  </h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Use os botões acima para testar se as notificações estão funcionando corretamente.
                  </p>
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={handleTestPushNotification} disabled={!pushNotificationsEnabled || loading}>
                      <Bell className="mr-2 h-4 w-4" /> Testar Push
                    </Button>
                    <Button variant="outline" onClick={handleTestEmailNotification} disabled={!emailNotificationsEnabled || loading}>
                      <Mail className="mr-2 h-4 w-4" /> Testar Email
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 p-4 border rounded-md bg-muted/20">
                  <h4 className="font-semibold text-foreground flex items-center gap-2 mb-2">
                    <SettingsIcon className="h-5 w-5" /> Como Configurar
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-medium text-foreground">Notificações Push:</h5>
                      <ul className="list-decimal list-inside text-sm text-muted-foreground space-y-1 pl-4">
                        <li>Clique em "Habilitar" para notificações push.</li>
                        <li>Permita notificações quando o navegador solicitar.</li>
                        <li>Você receberá notificações mesmo com o site fechado.</li>
                        <li>**Nota:** A implementação completa de notificações push requer configuração de Service Worker e Firebase Cloud Messaging (FCM) no backend.</li>
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium text-foreground">Notificações por Email:</h5>
                      <ul className="list-decimal list-inside text-sm text-muted-foreground space-y-1 pl-4">
                        <li>As notificações por email são enviadas automaticamente.</li>
                        <li>Verifique sua caixa de spam se não as encontrar.</li>
                        <li>Configure na seção "Notificações" para desabilitar se desejar.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="files" className="mt-6">
            <PrivateFilesPage />
          </TabsContent>

          {/* A aba 'Administrador' e seu conteúdo agora são totalmente condicionais */}
          {isAdmin && (
            <TabsContent value="admin" className="mt-6">
              <Card className="shadow-md mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserCog className="h-5 w-5" /> Ferramenta de Depuração de Papel
                  </CardTitle>
                  <CardDescription>
                    Use esta ferramenta para forçar seu próprio papel para 'admin'.
                    Útil para depuração se o papel não estiver sendo reconhecido corretamente.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                    onClick={handleForceSetAdminRole}
                    disabled={loading}
                  >
                    {loading ? "Definindo Papel..." : "Forçar Meu Papel para Admin"}
                  </Button>
                  <Button
                    className="w-full mt-2 bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-2"
                    onClick={forceTokenRefreshAndLogClaims}
                    disabled={loading}
                  >
                    <RefreshCw className="h-4 w-4" /> {loading ? "Atualizando Token..." : "Atualizar Token e Logar Claims"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    Após clicar em "Forçar Meu Papel para Admin", faça logout e login novamente para que a mudança seja aplicada.
                    O botão "Atualizar Token e Logar Claims" mostrará os claims atuais no console do navegador.
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-md mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" /> Gerenciamento de Usuários
                  </CardTitle>
                  <CardDescription>Ações e ferramentas exclusivas para administradores.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">Gerencie todos os usuários da plataforma.</p>
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => navigate("/user-management")}
                    disabled={loading}
                  >
                    Gerenciar Usuários
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-md mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Flag className="h-5 w-5" /> Gerenciamento de Denúncias
                  </CardTitle>
                  <CardDescription>
                    Revise e gerencie as denúncias de posts enviadas pelos usuários.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                    onClick={() => navigate("/admin/reports")}
                    disabled={loading}
                  >
                    Ver Denúncias
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageDown className="h-5 w-5" /> Otimização de Imagens
                  </CardTitle>
                  <CardDescription>Compacte todas as imagens da plataforma para melhorar o desempenho.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Esta ação irá disparar um processo em segundo plano para compactar todas as imagens armazenadas no Firebase Storage.
                    Isso pode levar algum tempo dependendo do volume de imagens.
                  </p>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    onClick={handleTriggerImageCompression}
                    disabled={loadingImageCompression}
                  >
                    {loadingImageCompression ? "Compactando Imagens..." : "Compactar Todas as Imagens"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    (A compactação real é uma funcionalidade de backend e será implementada em uma Cloud Function.)
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        <div className="mt-8 text-right">
          <Button onClick={handleSaveSettings} disabled={loading}>
            {loading ? "Salvando..." : "Salvar Configurações"}
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;