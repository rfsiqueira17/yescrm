import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, Users } from "lucide-react";

interface FunnelMetricsProps {
  lists: Array<{
    id: number;
    name: string;
    order: number;
    isDefault: boolean;
  }>;
  leadCounts: Record<number, number>;
  filteredLeads: Record<number, any[]>;
}

export default function FunnelMetrics({ lists, leadCounts, filteredLeads }: FunnelMetricsProps) {
  const [period, setPeriod] = useState<7 | 15 | 30>(7);
  
  // Filtrar leads por período
  const getLeadsByPeriod = () => {
    const now = new Date();
    const cutoffDate = new Date(now.getTime() - period * 24 * 60 * 60 * 1000);
    
    const periodLeadCounts: Record<number, number> = {};
    
    Object.entries(filteredLeads).forEach(([listId, leads]: [string, any[]]) => {
      periodLeadCounts[parseInt(listId)] = leads.filter((lead: any) => {
        const leadDate = new Date(lead.createdAt);
        return leadDate >= cutoffDate;
      }).length;
    });
    
    return periodLeadCounts;
  };
  
  const periodLeadCounts = getLeadsByPeriod();
  const totalLeads = Object.values(periodLeadCounts).reduce((sum, count) => sum + count, 0);
  
  // Ordenar listas pela ordem
  const sortedLists = [...lists].sort((a, b) => a.order - b.order);

  return (
    <div className="mb-8">
      <Card className="bg-gradient-to-r from-red-50 to-red-100 border-red-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-red-600" />
              <CardTitle className="text-red-900">Métricas do Funil</CardTitle>
            </div>
            <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full">
              <Users className="w-4 h-4 text-red-600" />
              <span className="font-bold text-red-600">{totalLeads}</span>
            </div>
          </div>
          
          {/* Filtro de período */}
          <div className="flex gap-2">
            {[7, 15, 30].map((days) => (
              <Button
                key={days}
                size="sm"
                variant={period === days ? "default" : "outline"}
                onClick={() => setPeriod(days as 7 | 15 | 30)}
                className={period === days ? "bg-red-600 hover:bg-red-700" : ""}
              >
                Últimos {days}d
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {sortedLists.map((list) => (
              <div
                key={list.id}
                className="bg-white rounded-lg p-3 border border-red-200 hover:border-red-400 transition-colors"
              >
                <p className="text-xs text-gray-600 font-medium mb-1 truncate">
                  {list.name}
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-red-600">
                    {periodLeadCounts[list.id] || 0}
                  </span>
                  <span className="text-xs text-gray-500">leads</span>
                </div>
                {totalLeads > 0 && (
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-red-600 h-1.5 rounded-full transition-all duration-300"
                      style={{
                        width: `${((periodLeadCounts[list.id] || 0) / totalLeads) * 100}%`,
                      }}
                    />
                  </div>
                )}
                {totalLeads > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    {Math.round(((periodLeadCounts[list.id] || 0) / totalLeads) * 100)}%
                  </p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
