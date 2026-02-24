import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export const useThemeLogo = () => {
  const { theme, resolvedTheme } = useTheme();
  const [logoSrc, setLogoSrc] = useState<string>(() => {
    // Inicialização inteligente: verifica o tema atual no DOM se disponível
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') 
        ? "/logo-dark.svg" 
        : "/logo-light.svg";
    }
    return "/logo-light.svg";
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Usa resolvedTheme que resolve "system" para o tema atual
    const currentTheme = resolvedTheme || theme;
    
    const newLogoSrc = currentTheme === 'dark' ? "/logo-dark.svg" : "/logo-light.svg";
    
    // Só atualiza se realmente mudou para evitar re-renders desnecessários
    if (newLogoSrc !== logoSrc) {
      setLogoSrc(newLogoSrc);
    }
  }, [theme, resolvedTheme, mounted, logoSrc]);

  return logoSrc;
};