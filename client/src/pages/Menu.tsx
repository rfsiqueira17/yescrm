import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { LayoutDashboard, BarChart3, Settings, FileText, Users, Lock, History, Download, Edit3, Trash2, Trophy } from "lucide-react";

export default function Menu() {
  const [, navigate] = useLocation();

  const menuOptions = [
    {
      icon: LayoutDashboard,
      title: "Dashboard",
      description: "Visualizar e gerenciar todos os leads do seu CNPJ",
      path: "/dashboard",
      color: "bg-blue-500",
    },
    {
      icon: Trophy,
      title: "Ranking",
      description: "Veja o ranking dos vendedores por conversão e matrículas",
      path: "/ranking",
      color: "bg-yellow-500",
    },
    {
      icon: BarChart3,
      title: "Desempenho",
      description: "Métricas e performance de cada vendedor",
      path: "/performance",
      color: "bg-green-500",
    },
    {
      icon: Edit3,
      title: "Alterar Login",
      description: "Editar email e nome de vendedores",
      path: "/access-management",
      color: "bg-cyan-500",
    },
    {
      icon: Trash2,
      title: "Excluir Login",
      description: "Remover acesso de um vendedor",
      path: "/access-management",
      color: "bg-red-500",
    },
    {
      icon: FileText,
      title: "Auditoria",
      description: "Relatórios de login e atividades com filtros por período",
      path: "/access-audit",
      color: "bg-orange-500",
    },
    {
      icon: Download,
      title: "Exportar Dados",
      description: "Baixar relatórios em CSV e Excel",
      path: "/performance",
      color: "bg-indigo-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Menu Principal</h1>
          <p className="text-lg text-gray-600">Escolha uma opção para começar</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {menuOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Card
                key={option.title}
                className="hover:shadow-lg transition-all cursor-pointer border-0"
                onClick={() => navigate(option.path)}
              >
                <CardHeader className="pb-3">
                  <div className={`${option.color} w-12 h-12 rounded-lg flex items-center justify-center mb-3`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-xl">{option.title}</CardTitle>
                  <CardDescription>{option.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className={`w-full ${option.color} text-white hover:opacity-90`}
                    onClick={() => navigate(option.path)}
                  >
                    Acessar
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 bg-blue-50 rounded-lg border border-blue-200 p-6 mb-8">
          <h3 className="font-semibold text-blue-900 mb-2">💡 Dica</h3>
          <p className="text-blue-800 text-sm">Use <strong>Alterar Login</strong> para editar email e nome de vendedores, e <strong>Excluir Login</strong> para remover acessos quando não forem mais necessários. O <strong>Ranking</strong> mostra os melhores vendedores por conversão, negociação e matrículas.</p>
        </div>

        <div className="mt-12 bg-white rounded-lg shadow p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Funcionalidades Disponíveis</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">📊 Para Administradores</h3>
              <ul className="space-y-2 text-gray-600 text-sm">
                <li>✓ Visualizar todos os leads do CNPJ</li>
                <li>✓ Gerenciar até 4 acessos (1 admin + 3 vendedores)</li>
                <li>✓ Editar nome, email e senha de vendedores</li>
                <li>✓ Excluir acesso de vendedores</li>
                <li>✓ Ver ranking de vendedores por conversão</li>
                <li>✓ Ver relatórios de desempenho por vendedor</li>
                <li>✓ Acessar auditoria completa de logins</li>
                <li>✓ Exportar dados em CSV</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">👤 Para Vendedores</h3>
              <ul className="space-y-2 text-gray-600 text-sm">
                <li>✓ Visualizar apenas seus próprios leads</li>
                <li>✓ Criar e editar leads</li>
                <li>✓ Mover leads entre listas</li>
                <li>✓ Adicionar observações aos leads</li>
                <li>✓ Ver seu próprio desempenho</li>
                <li>✓ Ver ranking geral de vendedores</li>
                <li>✓ Gerenciar sua própria senha</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
