import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp } from "lucide-react";

interface DailyConversionData {
  date: string;
  leads: number;
  negotiations: number;
  enrollments: number;
  conversions: number;
  conversionRate: number;
}

interface ConversionEvolutionChartProps {
  data: DailyConversionData[];
  isLoading: boolean;
}

export default function ConversionEvolutionChart({ data, isLoading }: ConversionEvolutionChartProps) {
  if (isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Evolução Diária de Conversão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block animate-spin">
                <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-600 rounded-full"></div>
              </div>
              <p className="text-gray-600 mt-4">Carregando gráfico...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Evolução Diária de Conversão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12 text-center">
            <div>
              <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">Nenhum dado disponível</p>
              <p className="text-sm text-gray-500 mt-1">
                Selecione um período para visualizar a evolução
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Formatar datas para exibição mais legível
  const formattedData = data.map((item) => ({
    ...item,
    dateDisplay: new Date(item.date).toLocaleDateString("pt-BR", { month: "short", day: "numeric" }),
  }));

  return (
    <div className="w-full space-y-6">
      {/* Gráfico de Linha - Taxa de Conversão */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            Taxa de Conversão Diária (%)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={formattedData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="dateDisplay"
                stroke="#6b7280"
                style={{ fontSize: "12px" }}
              />
              <YAxis
                stroke="#6b7280"
                style={{ fontSize: "12px" }}
                label={{ value: "Taxa (%)", angle: -90, position: "insideLeft" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                formatter={(value: any) => {
                  if (typeof value === "number") {
                    return `${value.toFixed(1)}%`;
                  }
                  return value;
                }}
                labelFormatter={(label) => `Data: ${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="conversionRate"
                stroke="#8b5cf6"
                strokeWidth={3}
                dot={{ fill: "#8b5cf6", r: 5 }}
                activeDot={{ r: 7 }}
                name="Taxa de Conversão"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gráfico de Barras - Leads, Negociações e Matrículas */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Evolução Diária de Leads, Negociações e Matrículas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={formattedData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="dateDisplay"
                stroke="#6b7280"
                style={{ fontSize: "12px" }}
              />
              <YAxis
                stroke="#6b7280"
                style={{ fontSize: "12px" }}
                label={{ value: "Quantidade", angle: -90, position: "insideLeft" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
                labelFormatter={(label) => `Data: ${label}`}
              />
              <Legend />
              <Bar dataKey="leads" fill="#3b82f6" name="Leads Criados" />
              <Bar dataKey="negotiations" fill="#f59e0b" name="Negociações" />
              <Bar dataKey="enrollments" fill="#10b981" name="Matrículas" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabela de Resumo Diário */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Resumo Diário</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Data</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">Leads</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">Negociações</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">Matrículas</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">Total Conversões</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">Taxa Conversão</th>
                </tr>
              </thead>
              <tbody>
                {formattedData.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.dateDisplay}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-semibold">
                        {item.leads}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full font-semibold">
                        {item.negotiations}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full font-semibold">
                        {item.enrollments}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block bg-purple-100 text-purple-800 px-3 py-1 rounded-full font-semibold">
                        {item.conversions}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-3 py-1 rounded-full font-semibold ${
                        item.conversionRate >= 75
                          ? "bg-green-100 text-green-800"
                          : item.conversionRate >= 50
                          ? "bg-blue-100 text-blue-800"
                          : item.conversionRate >= 25
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}>
                        {item.conversionRate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
