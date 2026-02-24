import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Search, History, ArrowRight, UserX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { collection, query, orderBy, getDocs, limit } from "firebase/firestore";
import { db } from "../lib/firebase";
import { showError } from "../utils/toast";

interface ManagerChangeLogEntry {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  oldManagerUid: string | null;
  oldManagerName: string | null;
  newManagerUid: string | null;
  newManagerName: string | null;
  changedBy: string;
  changedByName: string;
  changedByEmail: string;
  timestamp: number;
  action: 'assigned' | 'changed' | 'removed';
}

const ManagerChangeLogPage = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<ManagerChangeLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const logsQuery = query(
        collection(db, "managerChangeLog"),
        orderBy("timestamp", "desc"),
        limit(500) // Limit to last 500 entries
      );
      const querySnapshot = await getDocs(logsQuery);
      const fetchedLogs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as ManagerChangeLogEntry));
      setLogs(fetchedLogs);
    } catch (error) {
      console.error("Erro ao buscar logs:", error);
      showError("Erro ao carregar histórico de mudanças.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'assigned':
        return <ArrowRight className="h-4 w-4 text-green-500" />;
      case 'changed':
        return <History className="h-4 w-4 text-blue-500" />;
      case 'removed':
        return <UserX className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getActionText = (action: string) => {
    switch (action) {
      case 'assigned':
        return 'Atribuído';
      case 'changed':
        return 'Alterado';
      case 'removed':
        return 'Removido';
      default:
        return action;
    }
  };

  const filteredLogs = logs.filter(log =>
    log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.oldManagerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.newManagerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.changedByName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button variant="ghost" className="absolute top-4 left-4 text-white hover:bg-white/20" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          <h1 className="text-2xl font-bold text-center">Histórico de Mudanças de Gestor</h1>
          <p className="text-sm opacity-90 text-center">Registro completo de todas as atribuições e alterações de gestores</p>
        </div>

        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" /> Buscar no Histórico
            </CardTitle>
            <CardDescription>Filtre por nome do colaborador, gestor ou admin que fez a mudança</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Buscar por nome, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" /> Registro de Mudanças ({filteredLogs.length})
            </CardTitle>
            <CardDescription>
              Histórico completo e imutável de todas as mudanças de gestor realizadas no sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Carregando histórico...</p>
            ) : filteredLogs.length === 0 ? (
              <p className="text-muted-foreground">Nenhum registro encontrado.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data/Hora</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Colaborador</TableHead>
                      <TableHead>Gestor Anterior</TableHead>
                      <TableHead>Gestor Novo</TableHead>
                      <TableHead>Alterado Por</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-sm">{formatDate(log.timestamp)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getActionIcon(log.action)}
                            <span>{getActionText(log.action)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{log.userName}</p>
                            <p className="text-xs text-muted-foreground">{log.userEmail}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {log.oldManagerName || <span className="text-muted-foreground italic">Nenhum</span>}
                        </TableCell>
                        <TableCell>
                          {log.newManagerName || <span className="text-muted-foreground italic">Nenhum</span>}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{log.changedByName}</p>
                            <p className="text-xs text-muted-foreground">{log.changedByEmail}</p>
                          </div>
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

export default ManagerChangeLogPage;
