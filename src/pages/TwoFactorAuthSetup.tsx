"use client";

import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, Mail, CheckCircle2, XCircle } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";

const TwoFactorAuthSetup = () => {
  const { currentUser, userProfile, updateUserProfile, send2FACodeEmail, verify2FACode, loadingAuth } = useAuth();
  const navigate = useNavigate();

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(userProfile?.twoFactorEnabled || false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [countdown, setCountdown] = useState(0); // Countdown for resending code

  useEffect(() => {
    if (userProfile) {
      setTwoFactorEnabled(userProfile.twoFactorEnabled || false);
    }
  }, [userProfile]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleToggle2FA = async (checked: boolean) => {
    if (!currentUser?.email) {
      showError("Não foi possível obter o e-mail do usuário para 2FA.");
      return;
    }

    if (checked) {
      // User wants to enable 2FA
      setIsSendingCode(true);
      try {
        await send2FACodeEmail(); // SECURE: No email parameter
        showSuccess("Código de verificação enviado para seu e-mail.");
        setShowVerificationInput(true);
        setCountdown(60); // Start 60-second countdown
      } catch (error) {
        console.error("Erro ao enviar código 2FA:", error);
        showError("Falha ao enviar código de verificação.");
      } finally {
        setIsSendingCode(false);
      }
    } else {
      // User wants to disable 2FA directly (no re-verification needed for disabling)
      try {
        await updateUserProfile({ twoFactorEnabled: false });
        setTwoFactorEnabled(false);
        showSuccess("Autenticação de dois fatores desativada com sucesso!");
        setShowVerificationInput(false);
        setVerificationCode("");
      } catch (error) {
        console.error("Erro ao desativar 2FA:", error);
        showError("Falha ao desativar autenticação de dois fatores.");
      }
    }
  };

  const handleVerifyCode = async () => {
    if (!currentUser?.email || !verificationCode) {
      showError("Por favor, insira o código de verificação.");
      return;
    }

    setIsVerifyingCode(true);
    try {
      const isValid = await verify2FACode(verificationCode); // SECURE: Only code parameter
      if (isValid) {
        await updateUserProfile({ twoFactorEnabled: true });
        setTwoFactorEnabled(true);
        showSuccess("Autenticação de dois fatores ativada com sucesso!");
        setShowVerificationInput(false);
        setVerificationCode("");
        navigate("/settings"); // Redirect back to settings
      } else {
        showError("Código de verificação inválido ou expirado.");
      }
    } catch (error) {
      console.error("Erro ao verificar código 2FA:", error);
      showError("Falha ao verificar código de verificação.");
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleResendCode = async () => {
    if (!currentUser?.email) {
      showError("Não foi possível obter o e-mail do usuário para 2FA.");
      return;
    }
    setIsSendingCode(true);
    try {
      await send2FACodeEmail(); // SECURE: No email parameter
      showSuccess("Novo código de verificação enviado.");
      setCountdown(60); // Reset countdown
    } catch (error) {
      console.error("Erro ao reenviar código 2FA:", error);
      showError("Falha ao reenviar código de verificação.");
    } finally {
      setIsSendingCode(false);
    }
  };

  if (loadingAuth) {
    return <Layout><div className="min-h-screen flex items-center justify-center">Carregando...</div></Layout>;
  }

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Configuração de Autenticação de Dois Fatores (2FA)</h1>
          <p className="text-sm opacity-90">Adicione uma camada extra de segurança à sua conta.</p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" /> Status do 2FA
            </CardTitle>
            <CardDescription>
              {twoFactorEnabled
                ? "A autenticação de dois fatores está ATIVADA para sua conta."
                : "A autenticação de dois fatores está DESATIVADA para sua conta."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between space-x-2">
              <Label htmlFor="two-factor-auth" className="text-base">
                Ativar 2FA
              </Label>
              <Switch
                id="two-factor-auth"
                checked={twoFactorEnabled}
                onCheckedChange={handleToggle2FA}
                disabled={isSendingCode || isVerifyingCode}
              />
            </div>

            {twoFactorEnabled && (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-5 w-5" />
                <span>2FA Ativado!</span>
              </div>
            )}

            {!twoFactorEnabled && showVerificationInput && (
              <div className="space-y-4 p-4 border rounded-md bg-muted/20">
                <p className="text-sm text-muted-foreground">
                  Um código de verificação foi enviado para <strong>{currentUser?.email}</strong>. Por favor, insira-o abaixo para ativar o 2FA.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="verificationCode">Código de Verificação</Label>
                  <Input
                    id="verificationCode"
                    type="text"
                    placeholder="Insira o código de 6 dígitos"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    maxLength={6}
                    disabled={isVerifyingCode}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <Button
                    variant="outline"
                    onClick={handleResendCode}
                    disabled={isSendingCode || countdown > 0}
                  >
                    {isSendingCode ? "Enviando..." : `Reenviar Código ${countdown > 0 ? `(${countdown}s)` : ""}`}
                  </Button>
                  <Button onClick={handleVerifyCode} disabled={isVerifyingCode || verificationCode.length !== 6}>
                    {isVerifyingCode ? "Verificando..." : "Verificar e Ativar"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default TwoFactorAuthSetup;