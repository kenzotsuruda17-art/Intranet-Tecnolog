import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Frown } from "lucide-react"; // Importando um ícone para a página
import Layout from "../components/Layout"; // Importa o componente Layout

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <Layout> {/* Envolve o conteúdo com o Layout */}
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
        <div className="text-center flex flex-col items-center">
          <Frown className="h-20 w-20 text-muted-foreground mb-6" /> {/* Ícone amigável */}
          <h1 className="text-3xl font-bold mb-4">Página não encontrada!</h1> {/* Destaque para a frase */}
          <p className="text-lg text-muted-foreground mb-8">Infelizmente o conteúdo que procurava não está aqui.</p>
          <a href="/" className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            VOLTAR PARA O SITE
          </a>
        </div>
      </div>
    </Layout>
  );
};

export default NotFound;