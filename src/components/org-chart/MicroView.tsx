import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, X, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserCard } from './UserCard';
import { OrgChartUser } from './hooks';
import { groupByDepartmentAndRank, groupByPositionRank } from './utils';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { showSuccess, showError } from '@/utils/toast';

interface MicroViewProps {
  coordinator: OrgChartUser;
  teamMembers: OrgChartUser[];
  onClose: () => void;
  // Admin mode
  isAdminMode?: boolean;
  onRemoveUser?: (user: OrgChartUser) => void;
  onEditPosition?: (user: OrgChartUser) => void;
}

/**
 * Visão Micro (Drill-down) do Organograma
 * Exibe o coordenador no topo e todos os seus subordinados organizados por departamento e hierarquia
 * Tela cheia com overlay e animação de zoom
 */
export const MicroView: React.FC<MicroViewProps> = ({ 
  coordinator, 
  teamMembers, 
  onClose,
  isAdminMode = false,
  onRemoveUser,
  onEditPosition
}) => {
  const hasMembers = teamMembers.length > 0;
  const contentRef = React.useRef<HTMLDivElement>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [startPos, setStartPos] = React.useState({ x: 0, y: 0 });
  const [scrollPos, setScrollPos] = React.useState({ x: 0, y: 0 });

  // Handler para iniciar o drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    // Não inicia drag se clicar em botões ou cards
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[data-card]')) return;
    
    setIsDragging(true);
    setStartPos({
      x: e.clientX,
      y: e.clientY
    });
    setScrollPos({
      x: scrollContainerRef.current.scrollLeft,
      y: scrollContainerRef.current.scrollTop
    });
  };

  // Handler para arrastar
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    
    const dx = e.clientX - startPos.x;
    const dy = e.clientY - startPos.y;
    
    scrollContainerRef.current.scrollLeft = scrollPos.x - dx;
    scrollContainerRef.current.scrollTop = scrollPos.y - dy;
  };

  // Handler para soltar
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handler para sair do container
  const handleMouseLeave = () => {
    setIsDragging(false);
  };
  
  // Agrupa membros primeiro por departamento, depois por hierarquia dentro de cada departamento
  const departmentGroups = groupByDepartmentAndRank(teamMembers);
  const hasMultipleDepartments = departmentGroups.length > 1;
  
  // Se houver apenas 1 departamento, usa agrupamento simples por hierarquia
  const simpleHierarchyGroups = groupByPositionRank(teamMembers);
  
  // Log para debug
  console.log(`📊 MicroView: ${coordinator.firstName} ${coordinator.lastName}`);
  console.log(`  Total de membros: ${teamMembers.length}`);
  console.log(`  Departamentos únicos: ${departmentGroups.length}`);
  console.log(`  Modo de exibição: ${hasMultipleDepartments ? 'AGRUPADO POR DEPARTAMENTO' : 'HIERARQUIA SIMPLES'}`);
  
  if (hasMultipleDepartments) {
    departmentGroups.forEach((dept, index) => {
      console.log(`  Departamento ${index + 1}: ${dept.department} - ${dept.hierarchyGroups.length} níveis hierárquicos`);
    });
  } else {
    console.log(`  Grupos hierárquicos: ${simpleHierarchyGroups.length}`);
  }

  const handleExportTeamPDF = async () => {
    if (!contentRef.current) return;

    try {
      showSuccess("Gerando PDF do time... Aguarde alguns segundos.");

      // Oculta botões temporariamente
      const buttonsToHide = contentRef.current.querySelectorAll('button');
      buttonsToHide.forEach((btn) => {
        (btn as HTMLElement).style.visibility = 'hidden';
      });

      // Aguarda um momento para garantir que os botões foram ocultados
      await new Promise(resolve => setTimeout(resolve, 100));

      // Captura o conteúdo com alta qualidade
      const canvas = await html2canvas(contentRef.current, {
        scale: 2, // Alta resolução para apresentações
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        windowHeight: contentRef.current.scrollHeight,
        height: contentRef.current.scrollHeight,
      });

      // Restaura visibilidade dos botões
      buttonsToHide.forEach((btn) => {
        (btn as HTMLElement).style.visibility = 'visible';
      });

      // Cria PDF em formato A3 paisagem
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a3',
      });

      const imgWidth = 420; // Largura A3 paisagem em mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Se a altura for maior que uma página, adiciona múltiplas páginas
      const pageHeight = 297; // Altura A3 paisagem em mm
      let heightLeft = imgHeight;
      let position = 0;

      // Adiciona a primeira página
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Adiciona páginas adicionais se necessário
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Gera nome do arquivo com nome do coordenador, mês e ano
      const now = new Date();
      const monthNames = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
      const month = monthNames[now.getMonth()];
      const year = now.getFullYear();
      const coordinatorName = `${coordinator.firstName}_${coordinator.lastName}`.replace(/\s+/g, '_');
      const fileName = `Organograma_Time_${coordinatorName}_${month}_${year}.pdf`;

      // Salva o PDF
      pdf.save(fileName);
      showSuccess("PDF do time gerado com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF do time:", error);
      showError("Erro ao gerar PDF. Tente novamente.");
      
      // Garante que os botões sejam restaurados mesmo em caso de erro
      const buttonsToHide = contentRef.current?.querySelectorAll('button');
      buttonsToHide?.forEach((btn) => {
        (btn as HTMLElement).style.visibility = 'visible';
      });
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        data-view="micro"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ 
            type: "spring", 
            stiffness: 300, 
            damping: 30 
          }}
          className="absolute inset-4 md:inset-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header com botão de voltar */}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 px-6 py-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={onClose}
                className="hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Voltar para Visão Macro
              </Button>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={handleExportTeamPDF}
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Download className="h-5 w-5 mr-2" />
                  Baixar PDF
                </Button>
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>

          {/* Conteúdo scrollável com drag */}
          <div 
            ref={scrollContainerRef}
            className="h-[calc(100%-80px)] overflow-auto p-6"
            style={{ 
              cursor: isDragging ? 'grabbing' : 'grab',
              userSelect: 'none'
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
          >
            <div ref={contentRef} className="w-full flex flex-col items-center space-y-4">
              {/* Coordenador no topo */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col items-center w-full space-y-4"
              >
                <div className="w-80" data-card>
                  <UserCard 
                    user={coordinator} 
                    variant="default"
                    isAdminMode={isAdminMode}
                    onRemoveUser={() => onRemoveUser?.(coordinator)}
                    onEditPosition={() => onEditPosition?.(coordinator)}
                  />
                </div>
              </motion.div>
              
              {/* Conector vertical centralizado */}
              {hasMembers && (
                <div className="w-[3px] h-8 bg-blue-600 dark:bg-blue-500" />
              )}

              {/* Time do Coordenador - Condicional: Simples ou Agrupado por Departamento */}
              {hasMembers ? (
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="w-full flex flex-col items-center"
                >
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      Time de {coordinator.firstName} {coordinator.lastName}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {teamMembers.length} {teamMembers.length === 1 ? 'colaborador' : 'colaboradores'}
                      {hasMultipleDepartments && ` em ${departmentGroups.length} departamentos`}
                    </p>
                  </div>

                  {/* MODO 1: Múltiplos Departamentos - Linha horizontal termina na última vertical */}
                  {hasMultipleDepartments ? (
                    <div className="flex justify-center gap-8">
                      {departmentGroups.map((deptGroup, deptIndex) => {
                        const totalMembersInDept = deptGroup.hierarchyGroups.flat().length;
                        const isFirst = deptIndex === 0;
                        const isLast = deptIndex === departmentGroups.length - 1;
                        
                        return (
                          <div 
                            key={deptIndex} 
                            className="flex flex-col items-center"
                            style={{ minWidth: '300px', maxWidth: '450px' }}
                          >
                            {/* Conector com linha horizontal apenas entre as verticais */}
                            <div className="relative w-full h-8">
                              {/* Linha Vertical */}
                              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[3px] h-full bg-blue-600 dark:bg-blue-500" />
                              {/* Linha Horizontal - termina na última vertical */}
                              {isFirst && (
                                <div className="absolute top-0 left-1/2 right-0 h-[3px] bg-blue-600 dark:bg-blue-500" />
                              )}
                              {isLast && (
                                <div className="absolute top-0 left-0 right-1/2 h-[3px] bg-blue-600 dark:bg-blue-500" />
                              )}
                              {!isFirst && !isLast && (
                                <div className="absolute top-0 left-0 right-0 h-[3px] bg-blue-600 dark:bg-blue-500" />
                              )}
                            </div>
                            {/* Conteúdo do departamento com padding lateral */}
                            <div className="w-full px-8"
                            >
                              {/* Header do Departamento */}
                              <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.4 + (deptIndex * 0.1) }}
                                className="flex flex-col items-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 px-4 py-2 rounded-lg"
                              >
                                <Badge 
                                  variant="outline" 
                                  className="px-6 py-2 text-lg font-bold bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-blue-700 dark:text-blue-300 border-2 border-blue-600 dark:border-blue-500"
                                >
                                  {deptGroup.department}
                                </Badge>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                  {totalMembersInDept} {totalMembersInDept === 1 ? 'colaborador' : 'colaboradores'}
                                </p>
                              </motion.div>

                              {/* Conector vertical abaixo do badge */}
                              <div className="w-[3px] h-6 bg-blue-600 dark:bg-blue-500 mx-auto" />

                              {/* Renderiza cada nível hierárquico dentro do departamento */}
                              <div className="w-full flex flex-col items-center">
                                {deptGroup.hierarchyGroups.map((group, groupIndex) => {
                                  let animationDelay = 0.5 + (deptIndex * 0.1);
                                  for (let i = 0; i < groupIndex; i++) {
                                    animationDelay += deptGroup.hierarchyGroups[i].length * 0.05;
                                  }

                                  return (
                                    <div key={groupIndex} className="w-full flex flex-col items-center">
                                      {groupIndex > 0 && (
                                        <div 
                                          className="bg-gradient-to-b from-blue-600 to-blue-400 dark:from-blue-500 dark:to-blue-300 shadow-sm" 
                                          style={{ width: '3px', height: '32px' }} 
                                        />
                                      )}
                                      
                                      <div className="relative w-full flex flex-col items-center">
                                        {group.length > 1 && (
                                          <>
                                            <div className="relative w-full flex justify-center">
                                              <div 
                                                className="bg-blue-600 dark:bg-blue-500 shadow-sm"
                                                style={{ 
                                                  height: '3px',
                                                  width: `${(group.length - 1) * 288 + 256}px`,
                                                  maxWidth: '100%'
                                                }}
                                              />
                                            </div>
                                            <div className="relative w-full flex justify-center">
                                              <div 
                                                className="flex justify-between"
                                                style={{ 
                                                  width: `${(group.length - 1) * 288 + 256}px`,
                                                  maxWidth: '100%'
                                                }}
                                              >
                                                {group.map((_, index) => (
                                                  <div 
                                                    key={index}
                                                    className="bg-blue-600 dark:bg-blue-500 shadow-sm"
                                                    style={{ 
                                                      width: '3px',
                                                      height: '32px',
                                                      marginLeft: index === 0 ? '128px' : '0',
                                                      marginRight: index === group.length - 1 ? '128px' : '0'
                                                    }}
                                                  />
                                                ))}
                                              </div>
                                            </div>
                                          </>
                                        )}
                                        
                                        <div className="w-full flex justify-center gap-8" style={{ minWidth: 'max-content' }}>
                                          {group.map((member, memberIndex) => (
                                            <motion.div
                                              key={member.uid}
                                              initial={{ opacity: 0, y: 20 }}
                                              animate={{ opacity: 1, y: 0 }}
                                              transition={{ delay: animationDelay + (memberIndex * 0.05) }}
                                              className="w-64 flex-shrink-0"
                                              data-card
                                            >
                                              <UserCard 
                                                user={member} 
                                                variant="compact"
                                                isAdminMode={isAdminMode}
                                                onRemoveUser={() => onRemoveUser?.(member)}
                                                onEditPosition={() => onEditPosition?.(member)}
                                              />
                                            </motion.div>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* MODO 2: Departamento Único - Hierarquia Simples */
                    <div className="flex flex-col items-center">
                      {simpleHierarchyGroups.map((group, groupIndex) => {
                        let animationDelay = 0.4;
                        for (let i = 0; i < groupIndex; i++) {
                          animationDelay += simpleHierarchyGroups[i].length * 0.05;
                        }

                        return (
                          <div key={groupIndex} className="w-full flex flex-col items-center">
                            {groupIndex > 0 && (
                              <div 
                                className="bg-gradient-to-b from-blue-600 to-blue-400 dark:from-blue-500 dark:to-blue-300 shadow-sm" 
                                style={{ width: '3px', height: '32px' }} 
                              />
                            )}
                            
                            <div className="relative w-full flex flex-col items-center">
                              {group.length > 1 && (
                                <>
                                  <div className="relative w-full flex justify-center">
                                    <div 
                                      className="bg-blue-600 dark:bg-blue-500 shadow-sm"
                                      style={{ 
                                        height: '3px',
                                        width: `${(group.length - 1) * 288 + 256}px`,
                                        maxWidth: '90%'
                                      }}
                                    />
                                  </div>
                                  <div className="relative w-full flex justify-center">
                                    <div 
                                      className="flex justify-between"
                                      style={{ 
                                        width: `${(group.length - 1) * 288 + 256}px`,
                                        maxWidth: '90%'
                                      }}
                                    >
                                      {group.map((_, index) => (
                                        <div 
                                          key={index}
                                          className="bg-blue-600 dark:bg-blue-500 shadow-sm"
                                          style={{ 
                                            width: '3px',
                                            height: '32px',
                                            marginLeft: index === 0 ? '128px' : '0',
                                            marginRight: index === group.length - 1 ? '128px' : '0'
                                          }}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                </>
                              )}
                              
                              <div className="w-full flex justify-center gap-8" style={{ minWidth: 'max-content' }}>
                                {group.map((member, memberIndex) => (
                                  <motion.div
                                    key={member.uid}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: animationDelay + (memberIndex * 0.05) }}
                                    className="w-64 flex-shrink-0"
                                    data-card
                                  >
                                    <UserCard 
                                      user={member} 
                                      variant="compact"
                                      isAdminMode={isAdminMode}
                                      onRemoveUser={() => onRemoveUser?.(member)}
                                      onEditPosition={() => onEditPosition?.(member)}
                                    />
                                  </motion.div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-center py-12"
                >
                  <p className="text-gray-500 dark:text-gray-400 text-lg">
                    Este coordenador ainda não possui membros no time
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
