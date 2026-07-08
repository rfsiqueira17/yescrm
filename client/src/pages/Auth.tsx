import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [, navigate] = useLocation();

  const [formData, setFormData] = useState({
    name: "",
    cnpj: "",
    phone: "",
    email: "",
    password: "",
    role: "admin" as "admin" | "vendedor",
    vendorName: "",
  });

  const [selectedAccess, setSelectedAccess] = useState<{ id: number; role: "admin" | "vendedor"; label: string } | null>(null);
  const [availableAccesses, setAvailableAccesses] = useState<{ id: number; role: "admin" | "vendedor"; label: string }[]>([]);
  const [requiresAccessSelection, setRequiresAccessSelection] = useState(false);
  const [loginCNPJ, setLoginCNPJ] = useState("");

  const registerMutation = trpc.franchise.register.useMutation();
  const loginMutation = trpc.franchise.login.useMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
      role: formData.role,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const result = await loginMutation.mutateAsync({
          email: formData.email,
          password: formData.password,
          cnpj: selectedAccess ? loginCNPJ : undefined,
          role: selectedAccess ? selectedAccess.role : undefined,
        });

        // Se requer seleção de acesso
        if (!result.success && (result as any).requiresAccessSelection) {
          setAvailableAccesses((result as any).accesses);
          setLoginCNPJ((result as any).cnpj);
          setRequiresAccessSelection(true);
          setLoading(false);
          return;
        }

        if (result.franchiseId) {
          localStorage.setItem("franchise", result.franchiseId.toString());
        }
        toast.success("Login realizado com sucesso!");
        navigate("/dashboard");
      } else {
        const result = await registerMutation.mutateAsync({
          name: formData.name,
          cnpj: formData.cnpj,
          phone: formData.phone,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          vendorName: formData.role === "vendedor" ? formData.vendorName : undefined,
        });
        if (result.franchiseId) {
          localStorage.setItem("franchise", result.franchiseId.toString());
        }
        toast.success("Franquia registrada com sucesso!");
        navigate("/dashboard");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao processar solicitação");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAccess = async (access: { id: number; role: "admin" | "vendedor"; label: string }) => {
    setSelectedAccess(access);
    setLoading(true);

    try {
      const result = await loginMutation.mutateAsync({
        email: formData.email,
        password: formData.password,
        cnpj: loginCNPJ,
        role: access.role,
      });

      if (result.franchiseId) {
        localStorage.setItem("franchise", result.franchiseId.toString());
      }
      toast.success("Login realizado com sucesso!");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  // Tela de seleção de acesso
  if (requiresAccessSelection && availableAccesses.length > 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-white p-4">
        <Card className="w-full max-w-md border-red-200">
          <CardHeader className="bg-red-600 text-white rounded-t-lg">
            <div className="flex items-center justify-center mb-4">
              <img
                src="/manus-storage/WhatsAppImage2026-06-15at10.25.10(1)_4478b71c.jpeg"
                alt="YES! Idiomas"
                className="h-32 object-contain"
              />
            </div>
            <CardTitle className="text-2xl text-center">YES! CRM</CardTitle>
            <CardDescription className="text-red-100 text-center">
              Selecione seu tipo de acesso
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {availableAccesses.map((access) => (
                <Button
                  key={access.id}
                  onClick={() => handleSelectAccess(access)}
                  disabled={loading}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  {access.role === "admin" ? "👤" : "💼"} {access.label}
                </Button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setRequiresAccessSelection(false);
                setSelectedAccess(null);
                setAvailableAccesses([]);
              }}
              className="w-full mt-4 text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Voltar
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-white p-4">
      <Card className="w-full max-w-md border-red-200">
        <CardHeader className="bg-red-600 text-white rounded-t-lg">
          <div className="flex items-center justify-center mb-4">
            <img
              src="/manus-storage/WhatsAppImage2026-06-15at10.25.10(1)_4478b71c.jpeg"
              alt="YES! Idiomas"
              className="h-32 object-contain"
            />
          </div>
          <CardTitle className="text-2xl text-center">YES! CRM</CardTitle>
          <CardDescription className="text-red-100 text-center">
            {isLogin ? "Acesse sua franquia" : "Registre sua franquia"}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Escola
                  </label>
                  <Input
                    type="text"
                    name="name"
                    placeholder="Ex: YES! Botafogo"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CNPJ
                  </label>
                  <Input
                    type="text"
                    name="cnpj"
                    placeholder="00.000.000/0000-00"
                    value={formData.cnpj}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telefone
                  </label>
                  <Input
                    type="tel"
                    name="phone"
                    placeholder="(21) 99999-9999"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de Acesso
                  </label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as "admin" | "vendedor" })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-red-500 focus:border-red-500"
                    required
                  >
                    <option value="admin">Administrador</option>
                    <option value="vendedor">Vendedor</option>
                  </select>
                </div>
                {formData.role === "vendedor" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome do Vendedor
                    </label>
                    <Input
                      type="text"
                      name="vendorName"
                      placeholder="Ex: João Silva"
                      value={formData.vendorName}
                      onChange={handleChange}
                      required
                    />
                  </div>
                )}
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <Input
                type="email"
                name="email"
                placeholder="seu@email.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Senha
              </label>
              <Input
                type="password"
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={loading}
            >
              {loading ? "Carregando..." : isLogin ? "Entrar" : "Registrar"}
            </Button>
          </form>
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setFormData({ name: "", cnpj: "", phone: "", email: "", password: "", role: "admin", vendorName: "" });
                setRequiresAccessSelection(false);
                setSelectedAccess(null);
              }}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              {isLogin ? "Não tem conta? Registre-se" : "Já tem conta? Entre"}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
