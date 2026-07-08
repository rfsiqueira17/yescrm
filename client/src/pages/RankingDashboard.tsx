import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { Trophy, Medal, Zap } from "lucide-react";

export default function RankingDashboard() {
  const franchiseId = parseInt(localStorage.getItem("franchise") || "1");
  const [ranking, setRanking] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<number | undefined>(undefined);

  const { data: rankingData, isLoading } = trpc.ranking.getByPeriod.useQuery({
    franchiseId,
    days: selectedPeriod,
  });

  useEffect(() => {
    if (rankingData) {
      setRanking(rankingData);
    }
  }, [rankingData]);

  const getMedalIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Trophy className="w-8 h-8 text-yellow-500" />;
      case 2:
        return <Medal className="w-8 h-8 text-gray-400" />;
      case 3:
        return <Medal className="w-8 h-8 text-orange-600" />;
      default:
        return null;
    }
  };

  const getPositionColor = (position: number) => {
    switch (position) {
      case 1:
        return "from-yellow-100 to-yellow-50 border-yellow-200";
      case 2:
        return "from-gray-100 to-gray-50 border-gray-200";
      case 3:
        return "from-orange-100 to-orange-50 border-orange-200";
      default:
        return "from-gray-50 to-gray-50 border-gray-200";
    }
  };

  const getPositionBadgeColor = (position: number) => {
    switch (position) {
      case 1:
        return "bg-yellow-500 text-white";
      case 2:
        return "bg-gray-400 text-white";
      case 3:
        return "bg-orange-600 text-white";
      default:
        return "bg-gray-300 text-white";
    }
  };

  const periodOptions = [
    { label: "Todos os Tempos", value: undefined },
    { label: "Últimos 7 dias", value: 7 },
    { label: "Últimos 15 dias", value: 15 },
    { label: "Últimos 30 dias", value: 30 },
    { label: "Últimos 60 dias", value: 60 },
    { label: "Últimos 90 dias", value: 90 },
    { label: "Últimos 120 dias", value: 120 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">🏆 Ranking de Vendedores</h1>
          <p className="text-lg text-gray-600">Top 3 melhores vendedores por conversão, negociação e matrículas</p>
          
          {/* Filtro de Período */}
          <div className="mt-6 flex flex-wrap gap-2">
            {periodOptions.map((option) => (
              <button
                key={option.label}
                onClick={() => setSelectedPeriod(option.value)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  selectedPeriod === option.value
                    ? 'bg-yellow-500 text-white shadow-lg'
                    : 'bg-white text-gray-700 border border-gray-300 hover:border-yellow-500'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cards de Ranking */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Carregando ranking para o período selecionado...</div>
        ) : ranking.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Nenhum vendedor encontrado neste período</div>
        ) : (
          <div className="space-y-6">
            {ranking.map((vendor, index) => (
              <Card
                key={vendor.accessId}
                className={`overflow-hidden border-2 bg-gradient-to-r ${getPositionColor(vendor.position)}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-6">
                    {/* Posição */}
                    <div className="flex-shrink-0">
                      <div
                        className={`w-16 h-16 rounded-full ${getPositionBadgeColor(
                          vendor.position
                        )} flex items-center justify-center font-bold text-2xl`}
                      >
                        {vendor.position}º
                      </div>
                    </div>

                    {/* Informações do Vendedor */}
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-gray-900 mb-1">{vendor.vendorName}</h3>
                      <p className="text-sm text-gray-600 mb-4">{vendor.email}</p>

                      {/* Métricas em Grid */}
                      <div className="grid grid-cols-4 gap-4">
                        {/* Leads Criados */}
                        <div className="bg-white bg-opacity-60 rounded-lg p-3">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                            Leads Criados
                          </div>
                          <div className="text-3xl font-bold text-blue-600">{vendor.totalLeads}</div>
                        </div>

                        {/* Em Negociação */}
                        <div className="bg-white bg-opacity-60 rounded-lg p-3">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                            Negociação
                          </div>
                          <div className="text-3xl font-bold text-orange-600">{vendor.negotiation}</div>
                        </div>

                        {/* Matriculados */}
                        <div className="bg-white bg-opacity-60 rounded-lg p-3">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                            Matriculados
                          </div>
                          <div className="text-3xl font-bold text-green-600">{vendor.enrollment}</div>
                        </div>

                        {/* Taxa de Conversão */}
                        <div className="bg-white bg-opacity-60 rounded-lg p-3">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                            Taxa de Conversão
                          </div>
                          <div className="text-3xl font-bold text-purple-600">{vendor.conversionRate}%</div>
                        </div>
                      </div>
                    </div>

                    {/* Ícone de Posição */}
                    <div className="flex-shrink-0">{getMedalIcon(vendor.position)}</div>
                  </div>

                  {/* Barra de Progresso de Conversão */}
                  <div className="mt-6 pt-6 border-t border-gray-200 border-opacity-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">Progresso de Conversão</span>
                      <span className="text-sm font-semibold text-gray-900">
                        {vendor.totalConversions} de {vendor.totalLeads}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-green-400 to-green-600 h-full transition-all duration-500"
                        style={{
                          width: `${
                            vendor.totalLeads > 0
                              ? (vendor.totalConversions / vendor.totalLeads) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Resumo */}
        {ranking.length > 0 && (
          <Card className="mt-12 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-600" />
                Resumo do Ranking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total de Leads (Top 3)</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {ranking.reduce((sum, v) => sum + v.totalLeads, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Em Negociação (Top 3)</p>
                  <p className="text-3xl font-bold text-orange-600">
                    {ranking.reduce((sum, v) => sum + v.negotiation, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Matriculados (Top 3)</p>
                  <p className="text-3xl font-bold text-green-600">
                    {ranking.reduce((sum, v) => sum + v.enrollment, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total de Conversões (Top 3)</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {ranking.reduce((sum, v) => sum + v.totalConversions, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Taxa Média de Conversão</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {(
                      ranking.reduce((sum, v) => sum + v.conversionRate, 0) / ranking.length
                    ).toFixed(2)}
                    %
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
