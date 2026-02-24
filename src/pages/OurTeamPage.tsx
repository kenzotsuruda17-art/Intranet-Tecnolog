"use client";

import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, UsersRound, ArrowLeft, Mail, Briefcase, Building } from "lucide-react"; // Corrigido: Users para UsersRound
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";

const OurTeamPage = () => {
  const { getAllUserProfiles, getUserProfileByUid } = useAuth();
  const navigate = useNavigate();
  const [allUsers, setAllUsers] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [managersMap, setManagersMap] = useState<Map<string, string>>(new Map()); // Map UID to DisplayName

  useEffect(() => {
    const fetchUsersAndManagers = async () => {
      setLoading(true);
      try {
        const fetchedUsers = await getAllUserProfiles();
        setAllUsers(fetchedUsers);

        const managerNames = new Map<string, string>();
        for (const user of fetchedUsers) {
          if (user.role === "manager" || user.role === "admin") {
            managerNames.set(user.uid, user.displayName || user.email?.split('@')[0] || 'Unknown');
          }
        }
        setManagersMap(managerNames);
      } catch (error) {
        console.error("Erro ao buscar usuários:", error);
        showError("Erro ao carregar perfis dos colaboradores.");
      } finally {
        setLoading(false);
      }
    };

    fetchUsersAndManagers();
  }, [getAllUserProfiles]);

  const getInitials = (email: string | null | undefined) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  const getManagerName = (managerUid: string | null | undefined) => {
    if (!managerUid) return "N/A";
    return managersMap.get(managerUid) || "Desconhecido";
  };

  const filteredUsers = allUsers.filter(user =>
    (user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.position?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.department?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Nosso Time</h1>
          <p className="text-sm opacity-90 text-center">Conheça todos os colaboradores da empresa.</p>
        </div>

        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" /> Buscar Colaboradores
            </CardTitle>
            <CardDescription>Encontre pessoas por nome, email, cargo ou departamento.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Buscar por nome, email, cargo ou departamento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UsersRound className="h-5 w-5" /> Todos os Colaboradores ({filteredUsers.length}) {/* Corrigido: Users para UsersRound */}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="flex items-center p-4 space-x-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Nenhum colaborador encontrado com os critérios de busca.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredUsers.map((user) => (
                  <Card key={user.uid} className="flex items-center p-4 space-x-4 hover:shadow-lg transition-shadow duration-200 cursor-pointer" onClick={() => navigate(`/users/${user.uid}`)}>
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={user.photoURL || undefined} alt={user.displayName || user.email} className="object-cover" />
                      <AvatarFallback>{getInitials(user.displayName || user.email)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base">{user.displayName || user.email?.split('@')[0]}</h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Briefcase className="h-3 w-3" /> {user.position || "N/A"}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Building className="h-3 w-3" /> {user.department || "N/A"}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {user.email}
                      </p>
                      {user.managerUid && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Gestor: {getManagerName(user.managerUid)}
                        </p>
                      )}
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

export default OurTeamPage;