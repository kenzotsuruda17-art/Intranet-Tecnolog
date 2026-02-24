import React, { useRef } from "react";
import Layout from "../components/Layout";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { OrgChartView } from "../components/org-chart/OrgChartView";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { showSuccess, showError } from "../utils/toast";

const OrgChartPage = () => {
  const navigate = useNavigate();
  const orgChartRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = async () => {
    if (!orgChartRef.current) return;

    try {
      showSuccess("Gerando PDF... Aguarde alguns segundos.");

      // Oculta elementos de UI temporariamente
      const elementsToHide = orgChartRef.current.querySelectorAll('button, .admin-sidebar');
      elementsToHide.forEach((el) => {
        (el as HTMLElement).style.visibility = 'hidden';
      });

      // Aguarda um momento para garantir que os elementos foram ocultados
      await new Promise(resolve => setTimeout(resolve, 100));

      // Encontra o elemento visível (MacroView ou MicroView)
      const macroView = orgChartRef.current.querySelector('[data-view="macro"]');
      const microView = orgChartRef.current.querySelector('[data-view="micro"]');
      const targetElement = microView || macroView || orgChartRef.current;

      // Captura o elemento com alta qualidade
      const canvas = await html2canvas(targetElement as HTMLElement, {
        scale: 2, // Alta resolução para apresentações
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        windowHeight: (targetElement as HTMLElement).scrollHeight,
        height: (targetElement as HTMLElement).scrollHeight,
      });

      // Restaura visibilidade dos elementos
      elementsToHide.forEach((el) => {
        (el as HTMLElement).style.visibility = 'visible';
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

      // Gera nome do arquivo com mês e ano atual
      const now = new Date();
      const monthNames = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
      const month = monthNames[now.getMonth()];
      const year = now.getFullYear();
      
      // Nome do arquivo varia conforme a visão
      const viewType = microView ? 'Time' : 'Completo';
      const fileName = `Organograma_Tecnolog_${viewType}_${month}_${year}.pdf`;

      // Salva o PDF
      pdf.save(fileName);
      showSuccess("PDF gerado com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      showError("Erro ao gerar PDF. Tente novamente.");
      
      // Garante que os elementos sejam restaurados mesmo em caso de erro
      const elementsToHide = orgChartRef.current?.querySelectorAll('button, .admin-sidebar');
      elementsToHide?.forEach((el) => {
        (el as HTMLElement).style.visibility = 'visible';
      });
    }
  };

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <Button 
            variant="ghost" 
            className="absolute top-4 left-4 text-white hover:bg-white/20" 
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar
          </Button>
          
          <Button 
            variant="ghost" 
            className="absolute top-4 right-4 text-white hover:bg-white/20" 
            onClick={handleExportPDF}
          >
            <Download className="h-5 w-5 mr-2" /> Baixar PDF
          </Button>
          
          <h1 className="text-2xl font-bold text-center">Organograma da Empresa</h1>
          <p className="text-sm opacity-90 text-center">
            Visualize a estrutura organizacional da nossa equipe.
          </p>
        </div>

        {/* Componente Visual Definitivo */}
        <div ref={orgChartRef}>
          <OrgChartView />
        </div>
      </div>
    </Layout>
  );
};

export default OrgChartPage;
