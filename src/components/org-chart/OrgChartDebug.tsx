import React from 'react';
import { useOrgChartData, useAdminActions } from './hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Users, UserX, RefreshCw } from 'lucide-react';

/**
 * Componente de debug para testar os hooks do organograma
 * Remove após validação
 */
export const OrgChartDebug: React.FC = () => {
  const { 
    allUsers, 
    macroUsers, 
    unallocatedUsers, 
    loading, 
    error,
    getTeamMembers,
    refreshData 
  } = useOrgChartData();

  const { isAllocating } = useAdminActions();

  // Log detalhado quando os dados mudarem
  React.useEffect(() => {
    if (!loading && allUsers.length > 0) {
      console.log('📊 RESUMO DO ORGANOGRAMA:');
      console.log(`   Total de usuários: ${allUsers.length}`);
      console.log(`   Visão Macro: ${macroUsers.length}`);
      console.log(`   Não Alocados: ${unallocatedUsers.length}`);
      console.log('');
      console.log('👔 Usuários da Visão Macro:');
      macroUsers.forEach(user => {
        console.log(`   - ${user.firstName} ${user.lastName} (${user.position}) - ${getTeamMembers(user.uid).length} subordinados`);
      });
    }
  }, [loading, allUsers, macroUsers, unallocatedUsers, getTeamMembers]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Carregando dados do organograma...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="pt-6">
          <p className="text-destructive">❌ {error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Estatísticas Gerais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>📊 Estatísticas do Organograma</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={refreshData}
              disabled={loading}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <Users className="h-6 w-6 mx-auto mb-2 text-blue-600" />
              <p className="text-2xl font-bold">{allUsers.length}</p>
              <p className="text-sm text-muted-foreground">Total de Usuários</p>
            </div>
            
            <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
              <Users className="h-6 w-6 mx-auto mb-2 text-green-600" />
              <p className="text-2xl font-bold">{macroUsers.length}</p>
              <p className="text-sm text-muted-foreground">Visão Macro</p>
              <p className="text-xs text-muted-foreground">(CEO/Diretores/Coord.)</p>
            </div>
            
            <div className="text-center p-4 bg-orange-50 dark:bg-orange-950 rounded-lg">
              <UserX className="h-6 w-6 mx-auto mb-2 text-orange-600" />
              <p className="text-2xl font-bold">{unallocatedUsers.length}</p>
              <p className="text-sm text-muted-foreground">Não Alocados</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usuários da Visão Macro */}
      <Card>
        <CardHeader>
          <CardTitle>👔 Visão Macro (CEO, Diretores, Coordenadores)</CardTitle>
        </CardHeader>
        <CardContent>
          {macroUsers.length === 0 ? (
            <p className="text-muted-foreground">Nenhum usuário encontrado na visão macro</p>
          ) : (
            <div className="space-y-2">
              {macroUsers.map(user => {
                const teamSize = getTeamMembers(user.uid).length;
                return (
                  <div 
                    key={user.uid} 
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent"
                  >
                    <div className="flex items-center gap-3">
                      {user.photoURL ? (
                        <img 
                          src={user.photoURL} 
                          alt={user.displayName || ''} 
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-semibold text-primary">
                            {user.firstName[0]}{user.lastName[0]}
                          </span>
                        </div>
                      )}
                      <div>
                        <p className="font-semibold">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-sm text-muted-foreground">{user.position}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{teamSize} subordinados</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usuários Não Alocados */}
      {unallocatedUsers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>⚠️ Usuários Não Alocados ({unallocatedUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {unallocatedUsers.map(user => (
                <div 
                  key={user.uid} 
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img 
                        src={user.photoURL} 
                        alt={user.displayName || ''} 
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-xs font-semibold">
                          {user.firstName[0]}{user.lastName[0]}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {user.position || 'Sem cargo definido'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status de Alocação */}
      {isAllocating && (
        <Card className="border-blue-500">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm">Processando alocação...</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
