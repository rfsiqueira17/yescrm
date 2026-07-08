import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Spinner } from "@/components/ui/spinner";
import { AlertCircle, Download } from "lucide-react";

const PERIOD_OPTIONS = [
  { label: "Últimos 7 dias", days: 7 },
  { label: "Últimos 15 dias", days: 15 },
  { label: "Últimos 30 dias", days: 30 },
  { label: "Últimos 60 dias", days: 60 },
  { label: "Últimos 90 dias", days: 90 },
  { label: "Últimos 120 dias", days: 120 },
];

interface PerformanceMetric {
  accessId: number;
  vendorName: string;
  email: string;
  role: string;
  totalLeads: number;
  aberto: number;
  fechado: number;
  convertido: number;
}

export function PerformanceDashboard() {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [franchiseId, setFranchiseId] = useState<number | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);

  useEffect(() => {
    const fetchFranchiseId = async () => {
      try {
        const response = await fetch("/api/franchise/me");
        const data = await response.json();
        setFranchiseId(data.franchiseId);
      } catch (error) {
        console.error("Erro ao buscar franchiseId:", error);
      }
    };
    fetchFranchiseId();
  }, []);

  const metricsQuery = trpc.performance.metrics.useQuery(
    { franchiseId: franchiseId || 0 },
    { enabled: !!franchiseId }
  );

  useEffect(() => {
    if (metricsQuery.data) {
      setMetrics(metricsQuery.data);
      setIsLoading(false);
    }
  }, [metricsQuery.data]);

  const exportToCSV = () => {
    const headers = ["Vendedor", "Email", "Total", "Aberto", "Fechado", "Convertido", "Taxa"];
    const rows = metrics.map((m) => [
      m.vendorName,
      m.email,
      m.totalLeads,
      m.aberto,
      m.fechado,
      m.convertido,
      m.totalLeads > 0 ? `${((m.convertido / m.totalLeads) * 100).toFixed(1)}%` : "N/A",
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `desempenho-vendedores-${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner />
      </div>
    );
  }

  // Dados para gráfico de barras (leads por vendedor)
  const barChartData = metrics.map((m) => ({
    name: m.vendorName,
    total: m.totalLeads,
    aberto: m.aberto,
    fechado: m.fechado,
    convertido: m.convertido,
  }));

  // Cores para os status
  const COLORS = {
    aberto: "#ef4444",
    fechado: "#f97316",
    convertido: "#22c55e",
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard de Desempenho</h1>
          <p className="text-gray-600 mt-2">Visualize o desempenho de cada vendedor</p>
        </div>
        <Button onClick={exportToCSV} className="bg-green-600 hover:bg-green-700 text-white">
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {PERIOD_OPTIONS.map((option) => (
          <Button
            key={option.days}
            variant={selectedPeriod === option.days ? "default" : "outline"}
            onClick={() => setSelectedPeriod(option.days)}
            className={selectedPeriod === option.days ? "bg-blue-600 text-white" : ""}
          >
            {option.label}
          </Button>
        ))}
      </div>

      {metrics.length === 0 ? (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <p className="text-yellow-800">Nenhum vendedor registrado ainda</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Gráfico de Barras - Leads por Vendedor */}
          <Card>
            <CardHeader>
              <CardTitle>Leads por Vendedor</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="aberto" fill={COLORS.aberto} name="Aberto" />
                  <Bar dataKey="fechado" fill={COLORS.fechado} name="Fechado" />
                  <Bar dataKey="convertido" fill={COLORS.convertido} name="Convertido" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Cards de Métricas Individuais */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metrics.map((metric) => (
              <Card key={metric.accessId}>
                <CardHeader>
                  <CardTitle className="text-lg">{metric.vendorName}</CardTitle>
                  <p className="text-sm text-gray-600">{metric.email}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-red-50 p-3 rounded">
                      <p className="text-xs text-gray-600">Aberto</p>
                      <p className="text-2xl font-bold text-red-600">{metric.aberto}</p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded">
                      <p className="text-xs text-gray-600">Fechado</p>
                      <p className="text-2xl font-bold text-orange-600">{metric.fechado}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded">
                      <p className="text-xs text-gray-600">Convertido</p>
                      <p className="text-2xl font-bold text-green-600">{metric.convertido}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded">
                      <p className="text-xs text-gray-600">Total</p>
                      <p className="text-2xl font-bold text-blue-600">{metric.totalLeads}</p>
                    </div>
                  </div>

                  {/* Mini Pie Chart */}
                  {metric.totalLeads > 0 && (
                    <ResponsiveContainer width="100%" height={150}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Aberto", value: metric.aberto },
                            { name: "Fechado", value: metric.fechado },
                            { name: "Convertido", value: metric.convertido },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={30}
                          outerRadius={50}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          <Cell fill={COLORS.aberto} />
                          <Cell fill={COLORS.fechado} />
                          <Cell fill={COLORS.convertido} />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  )}

                  {/* Taxa de Conversão */}
                  {metric.totalLeads > 0 && (
                    <div className="border-t pt-2">
                      <p className="text-xs text-gray-600">Taxa de Conversão</p>
                      <p className="text-lg font-bold text-green-600">
                        {((metric.convertido / metric.totalLeads) * 100).toFixed(1)}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabela Resumida */}
          <Card>
            <CardHeader>
              <CardTitle>Resumo Geral</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2">Vendedor</th>
                      <th className="text-center py-2 px-2">Total</th>
                      <th className="text-center py-2 px-2">Aberto</th>
                      <th className="text-center py-2 px-2">Fechado</th>
                      <th className="text-center py-2 px-2">Convertido</th>
                      <th className="text-center py-2 px-2">Taxa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map((metric) => (
                      <tr key={metric.accessId} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-2">{metric.vendorName}</td>
                        <td className="text-center py-2 px-2 font-bold">{metric.totalLeads}</td>
                        <td className="text-center py-2 px-2 text-red-600">{metric.aberto}</td>
                        <td className="text-center py-2 px-2 text-orange-600">{metric.fechado}</td>
                        <td className="text-center py-2 px-2 text-green-600">{metric.convertido}</td>
                        <td className="text-center py-2 px-2 font-bold">
                          {metric.totalLeads > 0
                            ? `${((metric.convertido / metric.totalLeads) * 100).toFixed(1)}%`
                            : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
