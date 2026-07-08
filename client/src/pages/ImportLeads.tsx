import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Upload, FileUp } from "lucide-react";
import Papa from "papaparse";

interface ParsedLead {
  name: string;
  phone?: string;
  email?: string;
  childName?: string;
  childAge?: string;
}

export default function ImportLeads() {
  const [franchiseId] = useState(() => {
    const stored = localStorage.getItem("franchise");
    return stored ? parseInt(stored) : 1;
  });
  const [loading, setLoading] = useState(false);
  const [parsedLeads, setParsedLeads] = useState<ParsedLead[]>([]);

  const createLeadMutation = trpc.leads.create.useMutation();
  const listsQuery = trpc.lists.getAll.useQuery({ franchiseId });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: any) => {
        const leads = results.data as ParsedLead[];
        setParsedLeads(leads);
        toast.success(`${leads.length} leads carregados para revisão`);
      },
      error: (error: any) => {
        toast.error(`Erro ao ler arquivo: ${error.message}`);
      },
    });
  };

  const handleImport = async () => {
    if (parsedLeads.length === 0) {
      toast.error("Nenhum lead para importar");
      return;
    }

    // Find "Novos Leads" list
    const novosLeadsListList = listsQuery.data?.find(l => l.name === "Novos Leads");
    if (!novosLeadsListList) {
      toast.error("Lista 'Novos Leads' não encontrada");
      return;
    }

    setLoading(true);
    let successCount = 0;
    let errorCount = 0;

    for (const lead of parsedLeads) {
      try {
        await createLeadMutation.mutateAsync({
          franchiseId,
          listId: novosLeadsListList.id,
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          childName: lead.childName,
          childAge: lead.childAge ? parseInt(lead.childAge) : undefined,
        });
        successCount++;
      } catch (error) {
        errorCount++;
      }
    }

    setLoading(false);
    toast.success(`${successCount} leads importados com sucesso!`);
    if (errorCount > 0) {
      toast.error(`${errorCount} leads falharam na importação`);
    }
    setParsedLeads([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader className="bg-red-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Importar Leads
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {/* Upload Area */}
              <div className="border-2 border-dashed border-red-200 rounded-lg p-8 text-center hover:bg-red-50 transition-colors">
                <FileUp className="w-12 h-12 text-red-600 mx-auto mb-3" />
                <p className="text-gray-700 font-medium mb-2">
                  Arraste um arquivo CSV ou Excel aqui
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  ou clique para selecionar
                </p>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-input"
                />
                <label htmlFor="file-input">
                  <Button
                    asChild
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <span>Selecionar Arquivo</span>
                  </Button>
                </label>
              </div>

              {/* Format Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-900 mb-2">
                  Formato esperado do arquivo:
                </p>
                <p className="text-xs text-blue-800 font-mono">
                  nome, telefone, email, nomeFilho, idadeFilho
                </p>
                <p className="text-xs text-blue-700 mt-2">
                  Exemplo: João Silva, (21) 99999-9999, joao@email.com, Maria, 8
                </p>
              </div>

              {/* Preview */}
              {parsedLeads.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Prévia ({parsedLeads.length} leads)
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {parsedLeads.slice(0, 5).map((lead, idx) => (
                      <div
                        key={idx}
                        className="bg-gray-100 p-3 rounded text-sm text-gray-700"
                      >
                        <p className="font-medium">{lead.name}</p>
                        {lead.phone && <p className="text-xs text-gray-600">{lead.phone}</p>}
                        {lead.childName && (
                          <p className="text-xs text-gray-600">
                            Filho: {lead.childName} ({lead.childAge}a)
                          </p>
                        )}
                      </div>
                    ))}
                    {parsedLeads.length > 5 && (
                      <p className="text-xs text-gray-500 text-center py-2">
                        ... e mais {parsedLeads.length - 5} leads
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {parsedLeads.length > 0 && (
                <div className="flex gap-3">
                  <Button
                    onClick={handleImport}
                    disabled={loading}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    {loading ? "Importando..." : "Importar Leads"}
                  </Button>
                  <Button
                    onClick={() => setParsedLeads([])}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
