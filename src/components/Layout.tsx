"use client";

import React, { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer"; // Importa o novo componente Footer

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-1 flex flex-col p-4 md:p-8 overflow-auto">
        {children}
      </main>
      <Footer /> {/* Adiciona o Footer aqui */}
    </div>
  );
};

export default Layout;