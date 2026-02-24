"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { useThemeLogo } from "../hooks/use-theme-logo";

const TwoFactorVerify = () => {
  const { currentUser, send2FACodeEmail, verify2FACode, set2FAVerified } = useAuth();
  const navigate = useNavigate();
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const logoSrc = useThemeLogo();

  useEffect(() => {
    // Envia o código automaticamente ao carregar a página
    if (currentUser?.email) {
      handleSendCode(false); // false para não mostrar a notificação de sucesso inicial
    }
  }, [currentUser?.email]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSendCode = async (showNotification = true) => {
    if (!currentUser?.email) {
      showError("Não foi possível obter o e-mail do usuário.");
      return;
    }
    setIsSendingCode(true);
    try {
      await send2FACodeEmail(); // SECURE: No email parameter
      if (showNotification) {
        showSuccess("Novo código de verificação enviado.");
      }
      setCountdown(60);
    } catch (error) {
      showError("Falha ao enviar código de verificação.");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.email || !verificationCode) {
      showError("Por favor, insira o código de verificação.");
      return;
    }
    setLoading(true);
    try {
      const isValid = await verify2FACode(verificationCode); // SECURE: Only code parameter
      if (isValid) {
        set2FAVerified(true); // Atualiza o estado global
        navigate("/"); // Redireciona para a home
      } else {
        // A função verify2FACode já mostra o erro
      }
    } catch (error) {
      // A função verify2FACode já trata o erro
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1c64be] to-[#1d83b6] dark:bg-gradient-to-br dark:from-[#0B0F1A] dark:to-[#1C2230] p-4">
      <Card className="w-full max-w-md mx-auto bg-white dark:bg-card text-foreground shadow-lg rounded-lg">
        <CardHeader className="text-center">
          <img
            src={logoSrc}
            alt="TECNOLOG Logo"
            className="mx-auto h-20 w-auto mb-4"
          />
          <CardTitle className="text-2xl font-bold">Verificação de Dois Fatores</CardTitle>
          <CardDescription className="text-muted-foreground">
            Um código foi enviado para seu e-mail. Insira-o abaixo para continuar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="verificationCode">Código de Verificação</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="verificationCode"
                  type="text"
                  placeholder="Insira o código de 6 dígitos"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  required
                  maxLength={6}
                  className="pl-10"
                  disabled={loading}
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full bg-[#1d4ed8] text-white hover:bg-[#1d4ed8]/90 transition-colors duration-200"
              disabled={loading || verificationCode.length !== 6}
            >
              {loading ? "Verificando..." : "Verificar e Entrar"}
            </Button>
            <Button
              type="button"
              variant="link"
              className="w-full"
              onClick={() => handleSendCode(true)}
              disabled={isSendingCode || countdown > 0}
            >
              {isSendingCode ? "Enviando..." : `Reenviar Código ${countdown > 0 ? `(${countdown}s)` : ""}`}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default TwoFactorVerify;