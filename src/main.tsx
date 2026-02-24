import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";
import "./lib/firebase.ts"; // Importa o arquivo de configuração do Firebase
import { AuthProvider } from "./context/AuthContext.tsx"; // Importa AuthProvider
import { ThemeProvider } from "./components/ThemeProvider.tsx"; // Importa ThemeProvider

createRoot(document.getElementById("root")!).render(
  <ThemeProvider defaultTheme="system" attribute="class">
    <AuthProvider> {/* Envolve o App com AuthProvider */}
      <App />
    </AuthProvider>
  </ThemeProvider>
);