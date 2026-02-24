"use client";

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { showSuccess, showError } from "../utils/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useThemeLogo } from "../hooks/use-theme-logo";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const logoSrc = useThemeLogo();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // SECURITY FIX: App Check valida automaticamente antes desta chamada
      // Não é mais necessário gerar ou enviar token reCAPTCHA manualmente
      await signInWithEmailAndPassword(auth, email, password);
      showSuccess("Login realizado com sucesso!");
      navigate("/");
    } catch (error: any) {
      if (error.code === 'auth/invalid-credential') {
        showError("e-mail ou senha incorretos, tente novamente");
      } else if (error.code === 'auth/app-check-token-invalid') {
        showError("Falha na verificação de segurança. Recarregue a página e tente novamente.");
      } else {
        showError(`Erro ao fazer login: ${error.message}`);
      }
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
          <CardDescription className="text-muted-foreground">Faça login para acessar a intranet</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="********"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="sr-only">{showPassword ? "Esconder senha" : "Mostrar senha"}</span>
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#1d4ed8] text-white hover:bg-[#1d4ed8]/90 transition-colors duration-200"
              disabled={loading}
            >
              {loading ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;