import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TrendingUp, Users, Target, CheckCircle2, Download, Calendar } from "lucide-react";
import { useState } from "react";
import * as XLSX from "xlsx";

interface VendorRankingData {
  position: number;
  accessId: number;
  vendorName: string;
  email: string;
  totalLeads: number;
  negotiation: number;
  enrollment: number;
  totalConversions: number;
  conversionRate: number;
}

interface VendorRankingTableProps {
  data: VendorRankingData[];
  isLoading: boolean;
  onDateRangeChange?: (startDate: Date | undefined, endDate: Date | undefined) => void;
}

export default function VendorRankingTable({ data, isLoading, onDateRangeChange }: VendorRankingTableProps) {
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const handleDateChange = () => {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    onDateRangeChange?.(start, end);
  };

  const exportToExcel = () => {
    const exportData = data.map((vendor) => ({
      Posição: vendor.position,
      Vendedor: vendor.vendorName,
      Email: vendor.email,
      Leads: vendor.totalLeads,
      Negociação: vendor.negotiation,
      Matriculados: vendor.enrollment,
      "Total Conversões": vendor.totalConversions,
      "Taxa Conversão (%)": vendor.conversionRate.toFixed(2),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Ranking");

    // Ajustar largura das colunas
    worksheet["!cols"] = [
      { wch: 10 },
      { wch: 20 },
      { wch: 25 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
    ];

    const fileName = `ranking_vendedores_${new Date().toISOString().split("T")[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const getPositionColor = (position: number) => {
    if (position === 1) return "bg-yellow-100 text-yellow-800 border-yellow-300";
    if (position === 2) return "bg-gray-100 text-gray-800 border-gray-300";
    if (position === 3) return "bg-orange-100 text-orange-800 border-orange-300";
    return "bg-blue-50 text-blue-700 border-blue-200";
  };

  const getConversionColor = (rate: number) => {
    if (rate >= 75) return "bg-green-100 text-green-800";
    if (rate >= 50) return "bg-blue-100 text-blue-800";
    if (rate >= 25) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getMedalIcon = (position: number) => {
    if (position === 1) return "🥇";
    if (position === 2) return "🥈";
    if (position === 3) return "🥉";
    return "";
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl">Ranking de Vendedores</CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                Desempenho de todos os vendedores ordenado por taxa de conversão
              </p>
            </div>
          </div>
          <Button onClick={exportToExcel} variant="outline" size="sm" className="gap-2">
            <Download className="w-4 h-4" />
            Exportar Excel
          </Button>
        </div>

        {/* Filtro de Datas */}
        <div className="flex flex-col md:flex-row gap-3 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 block mb-1">
              <Calendar className="w-4 h-4 inline mr-1" />
              Data Inicial
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full"
            />
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 block mb-1">
              <Calendar className="w-4 h-4 inline mr-1" />
              Data Final
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full"
            />
          </div>
          <Button onClick={handleDateChange} className="w-full md:w-auto">
            Filtrar
          </Button>
          <Button
            onClick={() => {
              setStartDate("");
              setEndDate("");
              onDateRangeChange?.(undefined, undefined);
            }}
            variant="outline"
            className="w-full md:w-auto"
          >
            Limpar
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block animate-spin">
                <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-600 rounded-full"></div>
              </div>
              <p className="text-gray-600 mt-4">Carregando ranking...</p>
            </div>
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="w-12 h-12 text-gray-300 mb-4" />
            <p className="text-gray-600">Nenhum vendedor encontrado</p>
            <p className="text-sm text-gray-500 mt-1">
              Adicione vendedores para visualizar o ranking
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 hover:bg-gray-50">
                  <TableHead className="w-12 text-center font-bold">Pos</TableHead>
                  <TableHead className="font-bold">Vendedor</TableHead>
                  <TableHead className="text-center font-bold">
                    <div className="flex items-center justify-center gap-1">
                      <Users className="w-4 h-4" />
                      Leads
                    </div>
                  </TableHead>
                  <TableHead className="text-center font-bold">
                    <div className="flex items-center justify-center gap-1">
                      <Target className="w-4 h-4" />
                      Negociação
                    </div>
                  </TableHead>
                  <TableHead className="text-center font-bold">
                    <div className="flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Matriculados
                    </div>
                  </TableHead>
                  <TableHead className="text-center font-bold">
                    <div className="flex items-center justify-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      Taxa Conversão
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((vendor) => (
                  <TableRow
                    key={vendor.accessId}
                    className="hover:bg-gray-50 transition-colors border-b last:border-b-0"
                  >
                    <TableCell className="text-center">
                      <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold border-2 ${getPositionColor(vendor.position)}`}>
                        {getMedalIcon(vendor.position)}
                        {!getMedalIcon(vendor.position) && vendor.position}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-900">{vendor.vendorName}</span>
                        <span className="text-xs text-gray-500">{vendor.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-sm font-bold">
                        {vendor.totalLeads}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-sm font-bold">
                        {vendor.negotiation}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-sm font-bold">
                        {vendor.enrollment}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={`${getConversionColor(vendor.conversionRate)} text-sm font-bold`}>
                        {vendor.conversionRate.toFixed(1)}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Resumo de Estatísticas */}
        {data.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t">
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-1">Total de Leads</p>
              <p className="text-2xl font-bold text-blue-600">
                {data.reduce((sum, v) => sum + v.totalLeads, 0)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-1">Total em Negociação</p>
              <p className="text-2xl font-bold text-yellow-600">
                {data.reduce((sum, v) => sum + v.negotiation, 0)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-1">Total Matriculados</p>
              <p className="text-2xl font-bold text-green-600">
                {data.reduce((sum, v) => sum + v.enrollment, 0)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-1">Taxa Média</p>
              <p className="text-2xl font-bold text-purple-600">
                {(
                  data.reduce((sum, v) => sum + v.conversionRate, 0) / data.length
                ).toFixed(1)}%
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
