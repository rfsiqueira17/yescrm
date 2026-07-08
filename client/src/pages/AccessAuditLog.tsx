import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { CheckCircle, XCircle, LogIn, LogOut, Lock, Download } from "lucide-react";

const PERIOD_OPTIONS = [
  { label: "Últimos 7 dias", value: 7 },
  { label: "Últimos 15 dias", value: 15 },
  { label: "Últimos 30 dias", value: 30 },
  { label: "Últimos 60 dias", value: 60 },
  { label: "Últimos 90 dias", value: 90 },
  { label: "Últimos 120 dias", value: 120 },
];

export default function AccessAuditLog() {
  const [franchiseId, setFranchiseId] = useState<number | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState(7);

  useEffect(() => {
    const franchise = localStorage.getItem("franchise");
    if (franchise) {
      setFranchiseId(Number(franchise));
    }
  }, []);

  const auditLogQuery = trpc.franchise.access.auditLogByPeriod.useQuery(
    { franchiseId: franchiseId || 0, days: selectedPeriod },
    { enabled: !!franchiseId }
  );

  const getActionIcon = (action: string) => {
    switch (action) {
      case "login":
        return <LogIn className="w-4 h-4 text-blue-600" />;
      case "logout":
        return <LogOut className="w-4 h-4 text-gray-600" />;
      case "password_change":
        return <Lock className="w-4 h-4 text-orange-600" />;
      default:
        return null;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case "login":
        return "Login";
      case "logout":
        return "Logout";
      case "password_change":
        return "Alteração de Senha";
      case "delete":
        return "Exclusão de Acesso";
      default:
        return action;
    }
  };

  const exportToCSV = () => {
    if (!auditLogQuery.data || auditLogQuery.data.length === 0) {
      alert("Nenhum dado para exportar");
      return;
    }

    const headers = [
      "Data/Hora",
      "Email",
      "Papel",
      "Ação",
      "Status",
      "IP",
      "Motivo",
    ];

    const rows = auditLogQuery.data.map((log) => [
      new Date(log.createdAt).toLocaleString("pt-BR"),
      log.email,
      log.role === "admin" ? "Administrador" : "Vendedor",
      getActionLabel(log.action),
      log.status === "success" ? "Sucesso" : "Falha",
      log.ipAddress || "-",
      log.reason || "-",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row
          .map((cell) => `"${cell}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `auditoria_${selectedPeriod}dias_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!franchiseId) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Auditoria de Acessos</h1>
        <p className="text-gray-600 mt-2">Histórico de logins e atividades dos acessos</p>
      </div>

      <div className="mb-6 flex flex-wrap gap-3 items-center">
        <div className="flex gap-2 flex-wrap">
          {PERIOD_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={selectedPeriod === option.value ? "default" : "outline"}
              onClick={() => setSelectedPeriod(option.value)}
              className={selectedPeriod === option.value ? "bg-red-600 hover:bg-red-700" : ""}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <Button
          onClick={exportToCSV}
          disabled={!auditLogQuery.data || auditLogQuery.data.length === 0}
          className="bg-green-600 hover:bg-green-700 text-white ml-auto"
        >
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {auditLogQuery.isLoading ? (
        <div className="text-center py-12">Carregando auditoria...</div>
      ) : auditLogQuery.data && auditLogQuery.data.length > 0 ? (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 mb-4">
            Total de registros: <strong>{auditLogQuery.data.length}</strong>
          </div>

          {auditLogQuery.data.map((log) => (
            <Card key={log.id} className="border-l-4 border-l-red-600">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100">
                      {getActionIcon(log.action)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">
                          {getActionLabel(log.action)}
                        </span>
                        <span className="text-sm text-gray-600">
                          {log.role === "admin" ? "👤 Administrador" : "💼 Vendedor"}
                        </span>
                        <span className="text-sm text-gray-600">
                          {log.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span>
                          {new Date(log.createdAt).toLocaleDateString("pt-BR")} às{" "}
                          {new Date(log.createdAt).toLocaleTimeString("pt-BR")}
                        </span>
                        {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                      </div>
                      {log.reason && (
                        <div className="text-sm text-red-600 mt-1">{log.reason}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {log.status === "success" ? (
                      <>
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="text-sm font-medium text-green-600">Sucesso</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-red-600" />
                        <span className="text-sm font-medium text-red-600">Falha</span>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Nenhum registro de auditoria encontrado para este período
          </CardContent>
        </Card>
      )}
    </div>
  );
}
