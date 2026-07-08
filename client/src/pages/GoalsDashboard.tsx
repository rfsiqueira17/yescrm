import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { Target, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";

export default function GoalsDashboard() {
  const { user } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [editingGoal, setEditingGoal] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ targetLeads: 0, targetConversions: 0 });

  const franchiseId = parseInt(localStorage.getItem("franchise") || "1");

  if (!franchiseId) return <div>Carregando...</div>;

  const { data: goals, isLoading: goalsLoading, refetch: refetchGoals } = trpc.goals.getByFranchise.useQuery({
    franchiseId,
    month: selectedMonth,
    year: selectedYear,
  });

  const { data: accesses } = trpc.franchise.access.list.useQuery({
    franchiseId,
  });

  const { data: performance } = trpc.performance.metrics.useQuery({
    franchiseId,
  });

  const updateGoalMutation = trpc.goals.update.useMutation({
    onSuccess: () => {
      toast.success("Meta atualizada com sucesso!");
      setEditingGoal(null);
      refetchGoals();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar meta");
    },
  });

  const goalsWithProgress = useMemo(() => {
    if (!goals || !performance) return [];

    return goals.map((goal) => {
      const vendorMetrics = performance.find((m) => m.accessId === goal.accessId);
      const leadsCount = vendorMetrics?.totalLeads || 0;
      const conversionsCount = vendorMetrics?.convertido || 0;

      return {
        ...goal,
        leadsCount,
        conversionsCount,
        leadsProgress: Math.min((leadsCount / goal.targetLeads) * 100, 100),
        conversionsProgress: Math.min((conversionsCount / goal.targetConversions) * 100, 100),
        leadsStatus: leadsCount >= goal.targetLeads ? "Atingida" : "Em progresso",
        conversionsStatus: conversionsCount >= goal.targetConversions ? "Atingida" : "Em progresso",
      };
    });
  }, [goals, performance]);

  const months = [
    { value: 1, label: "Janeiro" },
    { value: 2, label: "Fevereiro" },
    { value: 3, label: "Março" },
    { value: 4, label: "Abril" },
    { value: 5, label: "Maio" },
    { value: 6, label: "Junho" },
    { value: 7, label: "Julho" },
    { value: 8, label: "Agosto" },
    { value: 9, label: "Setembro" },
    { value: 10, label: "Outubro" },
    { value: 11, label: "Novembro" },
    { value: 12, label: "Dezembro" },
  ];

  const years = [2024, 2025, 2026, 2027];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard de Metas</h1>
          <p className="text-lg text-gray-600">Acompanhe as metas mensais de cada vendedor</p>
        </div>

        {/* Filtros */}
        <div className="mb-8 flex gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Mês</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ano</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cards de Metas */}
        {goalsLoading ? (
          <div className="text-center py-12">Carregando metas...</div>
        ) : goalsWithProgress.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Nenhuma meta configurada para este período</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {goalsWithProgress.map((goal) => {
              const vendorName = accesses?.find((a) => a.id === goal.accessId)?.vendorName || `Vendedor ${goal.accessId}`;

              return (
                <Card key={goal.id} className="overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-red-500 to-red-600 text-white pb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-xl">{vendorName}</CardTitle>
                        <CardDescription className="text-red-100">
                          {months.find((m) => m.value === goal.month)?.label} de {goal.year}
                        </CardDescription>
                      </div>
                      <Users className="w-8 h-8 opacity-50" />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6">
                    {/* Meta de Leads */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-blue-500" />
                          <span className="font-semibold text-gray-900">Leads</span>
                        </div>
                        <span className="text-sm font-medium text-gray-600">
                          {goal.leadsCount} / {goal.targetLeads}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-400 to-blue-600 h-full transition-all duration-500"
                          style={{ width: `${goal.leadsProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">{goal.leadsProgress.toFixed(0)}% concluído</span>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                          goal.leadsStatus === "Atingida"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {goal.leadsStatus}
                        </span>
                      </div>
                    </div>

                    {/* Meta de Conversões */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-green-500" />
                          <span className="font-semibold text-gray-900">Conversões</span>
                        </div>
                        <span className="text-sm font-medium text-gray-600">
                          {goal.conversionsCount} / {goal.targetConversions}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-green-400 to-green-600 h-full transition-all duration-500"
                          style={{ width: `${goal.conversionsProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">{goal.conversionsProgress.toFixed(0)}% concluído</span>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                          goal.conversionsStatus === "Atingida"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {goal.conversionsStatus}
                        </span>
                      </div>
                    </div>

                    {/* Edição de Metas (apenas admin) */}
                    {user?.role === "admin" && (
                      <div className="border-t pt-4">
                        {editingGoal === goal.id ? (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Meta de Leads</label>
                              <Input
                                type="number"
                                value={editValues.targetLeads}
                                onChange={(e) =>
                                  setEditValues({ ...editValues, targetLeads: Number(e.target.value) })
                                }
                                className="w-full"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Meta de Conversões</label>
                              <Input
                                type="number"
                                value={editValues.targetConversions}
                                onChange={(e) =>
                                  setEditValues({ ...editValues, targetConversions: Number(e.target.value) })
                                }
                                className="w-full"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                className="flex-1 bg-green-600 hover:bg-green-700"
                                onClick={() => {
                                  updateGoalMutation.mutate({
                                    goalId: goal.id,
                                    targetLeads: editValues.targetLeads,
                                    targetConversions: editValues.targetConversions,
                                  });
                                }}
                              >
                                Salvar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => setEditingGoal(null)}
                              >
                                Cancelar
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full"
                            onClick={() => {
                              setEditingGoal(goal.id);
                              setEditValues({
                                targetLeads: goal.targetLeads,
                                targetConversions: goal.targetConversions,
                              });
                            }}
                          >
                            Editar Meta
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
