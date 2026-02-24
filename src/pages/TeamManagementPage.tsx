"use client";

import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UserRoundCog, UserPlus, UserMinus, ArrowLeft, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";

const TeamManagementPage = () => {
  const { currentUser, userProfile, userRole, getAllUserProfiles, assignUserToMyTeam, removeUserFromMyTeam, getUserDisplayName } = useAuth();
  const navigate = useNavigate();

  const [allUsers, setAllUsers] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [managersMap, setManagersMap] = useState<Map<string, string>>(new Map()); // Map UID to DisplayName

  const isManager = userRole === "manager";
  const isAdmin = userRole === "admin";
  const currentManagerUid = currentUser?.uid;

  const fetchUsersAndManagers = useCallback(async () => {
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
      showError("Erro ao carregar usuários.");
    } finally {
      setLoading(false);
    }
  }, [getAllUserProfiles]);

  useEffect(() => {
    fetchUsersAndManagers();
  }, [fetchUsersAndManagers]);

  const handleAssignToMyTeam = async (userUid: string) => {
    if (!currentManagerUid) {
      showError("Você precisa estar logado como gestor para atribuir usuários.");
      return;
    }
    setLoading(true);
    try {
      await assignUserToMyTeam(userUid, currentManagerUid); // Usando a nova função
      fetchUsersAndManagers(); // Refresh list
    } catch (error: any) {
      showError(`Erro ao atribuir usuário: ${error.message}`);
      console.error("Erro ao atribuir usuário:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromMyTeam = async (userUid: string) => {
    if (!currentManagerUid) {
      showError("Você precisa estar logado como gestor para remover usuários.");
      return;
    }
    setLoading(true);
    try {
      await removeUserFromMyTeam(userUid, currentManagerUid); // Usando a nova função
      fetchUsersAndManagers(); // Refresh list
    } catch (error: any) {
      showError(`Erro ao remover usuário: ${error.message}`);
      console.error("Erro ao remover usuário:", error);
    } finally {
      setLoading(false);
    }
  };

  const getManagerName = (managerUid: string | null | undefined) => {
    if (!managerUid) return "N/A";
    return managersMap.get(managerUid) || "Desconhecido";
  };

  const filteredUsers = allUsers.filter(user =>
    (user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.position?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    user.uid !== currentManagerUid && // Don't show current manager in the list
    user.role !== "admin" // Admins are not managed in this context
  );

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Gerenciamento de Equipe</h1>
          <p className="text-sm opacity-90 text-center">Atribua e gerencie os membros da sua equipe.</p>
        </div>

        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" /> Buscar Usuários
            </CardTitle>
            <CardDescription>Encontre usuários para adicionar ou remover da sua equipe.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Buscar por nome, email ou cargo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRoundCog className="h-5 w-5" /> Todos os Usuários
            </CardTitle>
            <CardDescription>
              {isManager ? "Atribua usuários à sua equipe ou remova-os." : "Visualize e gerencie as equipes dos gestores."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando usuários...</p>
            ) : filteredUsers.length === 0 ? (
              <p className="text-muted-foreground">Nenhum usuário encontrado ou disponível para gerenciamento.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Cargo</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>Gestor Atual</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.uid}>
                        <TableCell className="font-medium">{user.displayName || "N/A"}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.position || "N/A"}</TableCell>
                        <TableCell>{user.department || "N/A"}</TableCell>
                        <TableCell>{getManagerName(user.managerUid)}</TableCell>
                        <TableCell className="text-right flex gap-2 justify-end">
                          {user.managerUid === currentManagerUid ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleRemoveFromMyTeam(user.uid)}
                              disabled={loading}
                            >
                              <UserMinus className="h-4 w-4 mr-2" /> Remover da Equipe
                            </Button>
                          ) : (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleAssignToMyTeam(user.uid)}
                              disabled={loading || (user.managerUid !== undefined && user.managerUid !== null && user.managerUid !== currentManagerUid && !isAdmin)} // Only allow if unassigned or managed by current manager (or admin)
                            >
                              <UserPlus className="h-4 w-4 mr-2" /> Atribuir à Minha Equipe
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default TeamManagementPage;