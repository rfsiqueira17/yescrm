import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X } from "lucide-react";
import { useState } from "react";

interface AdvancedSearchProps {
  vendors: any[];
  lists: any[];
  onFilterChange: (filters: {
    vendor?: number | null;
    status?: number | null;
    startDate?: Date;
    endDate?: Date;
    minAge?: number;
    maxAge?: number;
  }) => void;
  onClose: () => void;
}

export default function AdvancedSearch({ vendors, lists, onFilterChange, onClose }: AdvancedSearchProps) {
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [minAge, setMinAge] = useState<string>("");
  const [maxAge, setMaxAge] = useState<string>("");

  const handleApplyFilters = () => {
    onFilterChange({
      vendor: selectedVendor && selectedVendor !== "all" ? parseInt(selectedVendor) : null,
      status: selectedStatus && selectedStatus !== "all" ? parseInt(selectedStatus) : null,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      minAge: minAge ? parseInt(minAge) : undefined,
      maxAge: maxAge ? parseInt(maxAge) : undefined,
    });
  };

  const handleClearFilters = () => {
    setSelectedVendor("all");
    setSelectedStatus("all");
    setStartDate("");
    setEndDate("");
    setMinAge("");
    setMaxAge("");
    onFilterChange({
      vendor: null,
      status: null,
      startDate: undefined,
      endDate: undefined,
      minAge: undefined,
      maxAge: undefined,
    });
  };

  return (
    <Card className="w-full bg-blue-50 border-blue-200">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-600" />
          <CardTitle>Busca Avançada</CardTitle>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-8 w-8 p-0"
        >
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Filtro por Vendedor */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Vendedor</label>
            <Select value={selectedVendor} onValueChange={setSelectedVendor}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Selecionar vendedor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os vendedores</SelectItem>
                {vendors.map((vendor) => (
                  <SelectItem key={vendor.id} value={vendor.id.toString()}>
                    {vendor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por Status */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Status (Lista)</label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Selecionar status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {lists.map((list) => (
                  <SelectItem key={list.id} value={list.id.toString()}>
                    {list.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por Data Inicial */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Data Inicial</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-white"
            />
          </div>

          {/* Filtro por Data Final */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Data Final</label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-white"
            />
          </div>

          {/* Filtro por Idade Mínima */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Idade Mínima</label>
            <Input
              type="number"
              min="0"
              max="18"
              value={minAge}
              onChange={(e) => setMinAge(e.target.value)}
              placeholder="Ex: 5"
              className="bg-white"
            />
          </div>

          {/* Filtro por Idade Máxima */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Idade Máxima</label>
            <Input
              type="number"
              min="0"
              max="18"
              value={maxAge}
              onChange={(e) => setMaxAge(e.target.value)}
              placeholder="Ex: 17"
              className="bg-white"
            />
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex gap-3 mt-6">
          <Button
            onClick={handleApplyFilters}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Search className="w-4 h-4 mr-2" />
            Aplicar Filtros
          </Button>
          <Button
            onClick={handleClearFilters}
            variant="outline"
            className="flex-1"
          >
            <X className="w-4 h-4 mr-2" />
            Limpar Filtros
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
