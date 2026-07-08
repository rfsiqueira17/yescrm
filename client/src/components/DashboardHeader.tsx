import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { LogOut, Plus, Search } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface DashboardHeaderProps {
  onImportClick?: () => void;
  onNewListClick?: () => void;
  onNewLeadClick?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export default function DashboardHeader({ onImportClick, onNewListClick, onNewLeadClick, searchQuery = "", onSearchChange }: DashboardHeaderProps) {
  const [, navigate] = useLocation();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState<string | null>(null);
  const [vendorName, setVendorName] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const response = await fetch("/api/franchise/me");
        if (response.ok) {
          const data = await response.json();
          setUserRole(data.role);
          setSchoolName(data.schoolName);
          setVendorName(data.vendorName);
        }
      } catch (error) {
        console.error("Erro ao buscar role do usuario:", error);
      }
    }
    fetchUserRole();
  }, []);

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/franchise/logout", {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Logout failed");
      }
      localStorage.removeItem("franchise");
      toast.success("Logout realizado com sucesso!");
      navigate("/auth");
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer logout");
    }
  };

  return (
    <header className="bg-red-600 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src="/manus-storage/WhatsAppImage2026-06-15at10.25.10(1)_4478b71c.jpeg"
            alt="YES! Idiomas"
            className="h-32 object-contain"
          />
          <div>
            <h1 className="text-2xl font-bold">YES! CRM</h1>
            <p className="text-red-100 text-xs">Funil de Vendas</p>
            {schoolName && <p className="text-red-100 text-sm font-medium">{schoolName}</p>}
            {vendorName && <p className="text-red-100 text-xs">{vendorName}</p>}
            {userRole && <p className="text-red-100 text-xs">{userRole === "admin" ? "👤 Administrador" : "💼 Vendedor"}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-1 mx-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Buscar lead por nome, email ou telefone..."
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              className="pl-10 bg-white text-gray-900 placeholder-gray-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={onNewLeadClick}
            className="bg-white text-red-600 hover:bg-red-50"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Lead
          </Button>
          <Button
            onClick={onImportClick}
            variant="outline"
            className="bg-white text-red-600 border-white hover:bg-red-50"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Importar Leads
          </Button>
          <Button
            onClick={onNewListClick}
            className="bg-white text-red-600 hover:bg-red-50"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Lista
          </Button>
          {userRole && (
            <div className="px-3 py-1 bg-red-700 rounded text-sm font-medium">
              {userRole === "admin" ? "👤 Administrador" : "📱 Vendedor"}
            </div>
          )}
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="text-white hover:bg-red-700"
            size="sm"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
}
