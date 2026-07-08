import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { TrendingUp } from "lucide-react";

interface ConversionChartProps {
  lists: Array<{
    id: number;
    name: string;
    order: number;
    isDefault: boolean;
  }>;
  leadCounts: Record<number, number>;
}

export default function ConversionChart({ lists, leadCounts }: ConversionChartProps) {
  // Ordenar listas pela ordem (funil)
  const sortedLists = [...lists].sort((a, b) => a.order - b.order);
  
  // Calcular dados de conversão
  const totalInFirstList = leadCounts[sortedLists[0]?.id] || 0;
  
  const chartData = sortedLists.map((list, index) => {
    const count = leadCounts[list.id] || 0;
    const conversionRate = totalInFirstList > 0 ? (count / totalInFirstList) * 100 : 0;
    
    return {
      name: list.name,
      leads: count,
      conversao: Math.round(conversionRate * 10) / 10,
    };
  });

  // Calcular taxa de conversão entre etapas
  const conversionRates = sortedLists.map((list, index) => {
    if (index === 0) return null;
    
    const currentCount = leadCounts[list.id] || 0;
    const previousCount = leadCounts[sortedLists[index - 1].id] || 0;
    const rate = previousCount > 0 ? (currentCount / previousCount) * 100 : 0;
    
    return {
      from: sortedLists[index - 1].name,
      to: list.name,
      taxa: Math.round(rate * 10) / 10,
    };
  }).filter(Boolean);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Gráfico de Distribuição */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <TrendingUp className="w-5 h-5" />
            Distribuição de Leads
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="leads" fill="#dc2626" name="Quantidade" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gráfico de Taxa de Conversão */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <TrendingUp className="w-5 h-5" />
            Taxa de Conversão (%)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis label={{ value: "% do Total", angle: -90, position: "insideLeft" }} />
              <Tooltip formatter={(value) => `${value}%`} />
              <Line 
                type="monotone" 
                dataKey="conversao" 
                stroke="#dc2626" 
                strokeWidth={2}
                dot={{ fill: "#dc2626", r: 4 }}
                name="Conversão (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabela de Conversão Entre Etapas */}
      {conversionRates.length > 0 && (
        <Card className="border-red-200 lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <TrendingUp className="w-5 h-5" />
              Taxa de Conversão Entre Etapas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {conversionRates.map((rate, index) => (
                <div key={index} className="bg-gradient-to-r from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
                  <p className="text-xs text-gray-600 mb-2">
                    {rate?.from} → {rate?.to}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-red-600">{rate?.taxa}</span>
                    <span className="text-sm text-gray-600">%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
