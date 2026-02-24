"use client";

import React from "react";
import Layout from "../components/Layout";

const BlogPage = () => {
  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          <h1 className="text-2xl font-bold">Blog da Intranet</h1>
          <p className="text-sm opacity-90">Notícias, artigos e atualizações da empresa.</p>
        </div>

        <div className="text-center p-8 border rounded-lg bg-card shadow-md">
          <h2 className="text-xl font-semibold mb-4">Em breve!</h2>
          <p className="text-muted-foreground">Estamos trabalhando para trazer conteúdo interessante para você aqui.</p>
        </div>
      </div>
    </Layout>
  );
};

export default BlogPage;