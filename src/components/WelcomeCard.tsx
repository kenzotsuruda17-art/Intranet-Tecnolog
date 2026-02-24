"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Briefcase } from "lucide-react";
import { useNavigate } from "react-router-dom";

const WelcomeCard = () => {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting("Bom dia");
    } else if (hour < 18) {
      setGreeting("Boa tarde");
    } else {
      setGreeting("Boa noite");
    }
  }, []);

  const getInitials = (email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  };

  // Nova função para obter o primeiro e o último nome
  const getFirstAndLastName = (fullName: string | null | undefined) => {
    if (!fullName) return "Usuário";
    const parts = fullName.split(' ').filter(Boolean); // Remove strings vazias
    if (parts.length === 0) return "Usuário";
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1]}`;
  };

  const userName = userProfile?.displayName || currentUser?.email?.split('@')[0] || "Usuário";
  const displayUserName = getFirstAndLastName(userName); // Usa a nova função aqui
  const userPosition = userProfile?.position || "Cargo não definido";

  return (
    <div className="relative flex items-center p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
      <div className="flex items-center flex-grow">
        <Avatar className="h-16 w-16 border-2 border-white mr-4">
          <AvatarImage src={userProfile?.photoURL || currentUser?.photoURL || undefined} alt={userName} className="object-cover" />
          <AvatarFallback className="bg-white text-[#1c64be] text-xl font-bold">
            {getInitials(userProfile?.email || currentUser?.email)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-xl font-bold">{greeting}, {displayUserName}!</h2> {/* Usando o nome formatado */}
          <p className="text-sm opacity-90">{userPosition}</p>
        </div>
      </div>
      <Button
        className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-md flex items-center gap-2"
        onClick={() => navigate("/hr-requests")}
      >
        <Briefcase className="h-5 w-5" />
        Meu RH
      </Button>
    </div>
  );
};

export default WelcomeCard;