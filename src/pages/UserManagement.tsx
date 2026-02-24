"use client";

import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth, PublicUserProfile } from "../context/AuthContext";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { User, Mail, Briefcase, Building, CalendarDays, FileText, Trash2, Edit, Eye, AtSign, ShieldCheck, UserCog, History } from "lucide-react";
import { showSuccess, showError } from "../utils/toast";
import { Switch } from "@/components/ui/switch";
import { useNavigate } from "react-router-dom"; // Importar useNavigate

const UserManagement = () => {
  const { currentUser, userProfile, getAllUserProfiles, updateAnyUserProfile, updateUserRole, updateUserManager, deleteUserProfile, getManagers, testNotificationSystem, testSocialFeedPermissions, testUserPermissions, migratePosts } = useAuth();
  const [users, setUsers] = useState<PublicUserProfile[]>([]);
  const [managers, setManagers] = useState<PublicUserProfile[]>([]); // Estado para armazenar os gestores
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<PublicUserProfile | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAssignManagerDialogOpen, setIsAssignManagerDialogOpen] = useState(false);
  const [selectedManagerUid, setSelectedManagerUid] = useState<string | null>(null);
  const navigate = useNavigate(); // Inicializar useNavigate

  const fetchUsersAndManagers = useCallback(async () => {
    setLoading(true);
    try {
      console.log("UserManagement: Iniciando fetchUsersAndManagers...");
      const fetchedUsers = await getAllUserProfiles();
      const fetchedManagers = await getManagers();
      console.log("UserManagement: fetchedUsers (todos os usuários):", fetchedUsers);
      console.log("UserManagement: fetchedManagers (apenas gestores):", fetchedManagers);
      setUsers(fetchedUsers);
      setManagers(fetchedManagers); // Atualiza o estado de gestores
    } catch (error) {
      console.error("UserManagement: Erro ao buscar usuários:", error);
      showError("Erro ao carregar usuários.");
    } finally {
      setLoading(false);
      console.log("UserManagement: Finalizado fetchUsersAndManagers.");
    }
  }, [getAllUserProfiles, getManagers]);

  useEffect(() => {
    fetchUsersAndManagers();
  }, [fetchUsersAndManagers]);

  const handleEditClick = (user: UserProfileWithRole) => {
    navigate(`/users/${user.uid}`);
  };

  const handleViewClick = (user: UserProfileWithRole) => {
    navigate(`/users/${user.uid}`);
  };

  const handleDeleteClick = (user: UserProfileWithRole) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedUser) return;
    setLoading(true);
    try {
      await deleteUserProfile(selectedUser.uid);
      showSuccess("Usuário excluído com sucesso!");
      setIsDeleteDialogOpen(false);
      fetchUsersAndManagers(); // Refresh the list
    } catch (error: any) {
      showError(`Erro ao excluir usuário: ${error.message}`);
      console.error("Erro ao excluir usuário:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignManagerClick = (user: UserProfileWithRole) => {
    setSelectedUser(user);
    setSelectedManagerUid(user.managerUid || null);
    setIsAssignManagerDialogOpen(true);
  };

  const handleConfirmAssignManager = async () => {
    if (!selectedUser) return;
    setLoading(true);
    try {
      const oldManagerUid = selectedUser.managerUid || null;
      const newManagerUid = selectedManagerUid;
      
      // SECURITY FIX: Use secure function to update manager
      await updateUserManager(selectedUser.uid, newManagerUid);
      
      // Note: Audit log is now created automatically by the Cloud Function
      
      showSuccess(`Gestor ${newManagerUid ? 'atribuído' : 'removido'} com sucesso!`);
      setIsAssignManagerDialogOpen(false);
      fetchUsersAndManagers(); // Refresh the list
    } catch (error: any) {
      showError(`Erro ao atribuir gestor: ${error.message}`);
      console.error("Erro ao atribuir gestor:", error);
    } finally {
      setLoading(false);
    }
  };

  const getManagerName = (managerUid: string | null | undefined) => {
    if (!managerUid) return "N/A";
    const manager = managers.find(m => m.uid === managerUid);
    return manager?.displayName || manager?.email?.split('@')[0] || "N/A";
  };

  const filteredUsers = users.filter(user =>
    // Removido o filtro de `currentManagerUid` e `user.role !== "admin"`
    // para que a lista mostre todos os usuários que o admin pode gerenciar.
    // A filtragem de admins e do próprio usuário logado pode ser feita aqui se desejado,
    // mas para fins de depuração, é melhor ver todos os dados.
    true // Por enquanto, não filtra para ver todos os usuários
  );

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Gerenciamento de Usuários</h1>
          <p className="text-sm opacity-90">Visualize, edite e exclua usuários da plataforma.</p>
        </div>

        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Todos os Usuários</CardTitle>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="default" 
                size="sm" 
                onClick={() => navigate('/manager-change-log')}
                className="flex items-center gap-2"
              >
                <History className="h-4 w-4" />
                Histórico de Mudanças
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={testNotificationSystem}
              >
                Testar Notificações
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={testSocialFeedPermissions}
              >
                Testar Feed Social
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={testUserPermissions}
              >
                Testar Permissões
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={migratePosts}
              >
                Migrar Posts
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando usuários...</p>
            ) : users.length === 0 ? (
              <p className="text-muted-foreground">Nenhum usuário encontrado.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>Cargo</TableHead>
                      <TableHead>Email Teams</TableHead>
                      <TableHead>Gestor</TableHead>
                      <TableHead>2FA</TableHead>
                      <TableHead>Papel</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.uid}>
                        <TableCell className="font-medium">{user.displayName || "N/A"}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.department || "N/A"}</TableCell>
                        <TableCell>{user.position || "N/A"}</TableCell>
                        <TableCell>{user.teamsEmail || "N/A"}</TableCell>
                        <TableCell>{getManagerName(user.managerUid)}</TableCell>
                        <TableCell>
                          {user.twoFactorEnabled ? (
                            <ShieldCheck className="h-5 w-5 text-green-500" />
                          ) : (
                            <ShieldCheck className="h-5 w-5 text-gray-400" />
                          )}
                        </TableCell>
                        <TableCell>{user.role}</TableCell>
                        <TableCell className="text-right flex gap-2 justify-end">
                          <Button variant="outline" size="icon" onClick={() => handleViewClick(user)} title="Visualizar">
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">Visualizar</span>
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleAssignManagerClick(user)} title="Atribuir Gestor">
                            <UserCog className="h-4 w-4" />
                            <span className="sr-only">Atribuir Gestor</span>
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleEditClick(user)} title="Editar">
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Editar</span>
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleDeleteClick(user)} title="Excluir">
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Excluir</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Delete User Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão</DialogTitle>
            </DialogHeader>
            <p>Tem certeza que deseja excluir o usuário <strong>{selectedUser?.displayName || selectedUser?.email}</strong>?</p>
            <p className="text-sm text-red-500">
              Atenção: Esta ação removerá o perfil do usuário do Firestore e seu papel, mas não o excluirá do Firebase Authentication. Para exclusão completa, é necessário gerenciar no console do Firebase.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Cancelar</Button>
              <Button variant="destructive" onClick={handleConfirmDelete} disabled={loading}>
                {loading ? "Excluindo..." : "Excluir"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assign Manager Dialog */}
        <Dialog open={isAssignManagerDialogOpen} onOpenChange={setIsAssignManagerDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Atribuir Gestor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p>Selecione o gestor para <strong>{selectedUser?.displayName || selectedUser?.email}</strong>:</p>
              <div className="space-y-2">
                <Label htmlFor="manager-select">Gestor</Label>
                <Select value={selectedManagerUid || "none"} onValueChange={(value) => setSelectedManagerUid(value === "none" ? null : value)}>
                  <SelectTrigger id="manager-select">
                    <SelectValue placeholder="Selecione um gestor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum (Remover Gestor)</SelectItem>
                    {managers.map((manager) => (
                      <SelectItem key={manager.uid} value={manager.uid}>
                        {manager.displayName || manager.email} - {manager.position || 'Sem cargo'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAssignManagerDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleConfirmAssignManager} disabled={loading}>
                {loading ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default UserManagement;