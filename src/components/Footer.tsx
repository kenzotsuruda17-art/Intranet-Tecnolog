"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useThemeLogo } from "../hooks/use-theme-logo";
import { cn } from "@/lib/utils";

const Footer = () => {
  const { theme } = useTheme();
  const logoSrc = useThemeLogo();

  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full py-8 border-t bg-background text-foreground text-center mt-auto">
      <div className="container mx-auto px-4 md:px-6 flex flex-col items-center justify-center space-y-4">
        <img
          src={logoSrc}
          alt="TECNOLOG Logo"
          className="h-10 w-auto"
        />
        <p className="text-sm text-muted-foreground">
          Copyright © {currentYear} Tecnolog
        </p>
      </div>
    </footer>
  );
};

export default Footer;