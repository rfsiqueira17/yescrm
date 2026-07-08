import { useSortable } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, Edit2, Trash2, MessageSquare, Download, FileText } from "lucide-react";
import { exportLeadsToExcel, exportLeadsToPDF } from "@/lib/exportLeads";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface Lead {
  id: number;
  franchiseId: number;
  listId: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  childName?: string | null;
  childAge?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

interface List {
  id: number;
  name: string;
  order: number;
  isDefault: boolean;
}

interface Observation {
  id: number;
  leadId: number;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SortableListColumnProps {
  list: List;
  leads: Lead[];
  observations: Record<number, Observation[]>;
  onSelectLead: (lead: Lead) => void;
  onNewLeadClick: () => void;
  onEditList: () => void;
  onDeleteList: () => void;
  oldLeadsWarnings?: Record<number, boolean>;
}

export default function SortableListColumn({
  list,
  leads,
  observations,
  onSelectLead,
  onNewLeadClick,
  onEditList,
  onDeleteList,
  oldLeadsWarnings = {},
}: SortableListColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `list-${list.id}`,
    data: {
      type: "List",
      list,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`bg-white rounded-lg shadow-sm border-2 transition-colors ${
        isOver ? "border-red-400 bg-red-50" : "border-gray-200"
      }`}
    >
      <div className="bg-red-600 text-white p-4 rounded-t-lg">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="font-semibold text-sm">{list.name}</h2>
            <p className="text-xs text-red-100 mt-1">{leads.length} leads</p>
          </div>
          <div className="flex gap-1">
            <button
                  onClick={() => {
                    const leadsWithObs = leads.map(l => ({
                      ...l,
                      observations: observations[l.id]?.map(o => o.content).join('; ') || '',
                    }));
                    exportLeadsToExcel(leadsWithObs, list.name);
                    toast.success('Exportado para Excel!');
                  }}
                  className="text-white hover:bg-red-700 p-1 rounded"
                  title="Exportar para Excel"
                >
                  <Download className="w-3 h-3" />
                </button>
                <button
                  onClick={() => {
                    const leadsWithObs = leads.map(l => ({
                      ...l,
                      observations: observations[l.id]?.map(o => o.content).join('; ') || '',
                    }));
                    exportLeadsToPDF(leadsWithObs, list.name);
                    toast.success('Exportado para PDF!');
                  }}
                  className="text-white hover:bg-red-700 p-1 rounded"
                  title="Exportar para PDF"
                >
                  <FileText className="w-3 h-3" />
                </button>
            {!list.isDefault && (
              <>
                <button
                  onClick={onEditList}
                  className="text-white hover:bg-red-700 p-1 rounded"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  onClick={onDeleteList}
                  className="text-white hover:bg-red-700 p-1 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3 min-h-96 max-h-96 overflow-y-auto">
        {leads.map((lead) => {
          const isOldLead = oldLeadsWarnings[lead.id];
          return (
            <div
              key={lead.id}
              className={isOldLead ? "relative" : ""}
              onClick={() => onSelectLead(lead)}
            >
              {isOldLead && (
                <div className="absolute -left-2 -top-2 w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow-md" title="Lead sem movimento ha 30+ dias" />
              )}
              <div className={`p-3 bg-white rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${isOldLead ? "border-orange-300 bg-orange-50" : "border-gray-200"}`}>
                <div className="font-medium text-sm text-gray-900 truncate">{lead.name}</div>
                <div className="text-xs text-gray-500 mt-1 truncate">{lead.phone || lead.email}</div>
                {isOldLead && (
                  <div className="text-xs text-orange-600 mt-1 font-semibold">Sem movimento</div>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Lead Button */}
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className="w-full text-red-600 border-red-200 hover:bg-red-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Lead
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Lead em {list.name}</DialogTitle>
            </DialogHeader>
            <div className="text-center text-gray-600">
              <p>Use o botão "Novo Lead" no header para adicionar leads.</p>
              <p className="text-sm mt-2">Todos os leads novos vão para "Novos Leads".</p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function SortableLeadCard({
  lead,
  observations,
  onSelectLead,
}: {
  lead: Lead;
  observations: Observation[];
  onSelectLead: (lead: Lead) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: lead.name,
    phone: lead.phone || "",
    email: lead.email || "",
  });
  const updateLeadMutation = trpc.leads.update.useMutation();
  const { setNodeRef, transform, transition, isDragging, attributes, listeners } = useSortable({
    id: lead.id,
    data: {
      type: "Lead",
      lead,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? undefined : (transition || "all 0.3s cubic-bezier(0.23, 1, 0.32, 1)"),
    opacity: isDragging ? 0.5 : 1,
  };

  if (isEditing) {
    return (
      <div ref={setNodeRef} style={style}>
        <Card className="border-red-400 bg-red-50">
          <CardContent className="p-3 space-y-2">
            <Input
              value={editData.name}
              onChange={(e) => setEditData({ ...editData, name: e.target.value })}
              placeholder="Nome"
              className="text-sm"
            />
            <Input
              value={editData.phone}
              onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
              placeholder="Telefone"
              className="text-sm"
            />
            <Input
              value={editData.email}
              onChange={(e) => setEditData({ ...editData, email: e.target.value })}
              placeholder="Email"
              className="text-sm"
            />
            <div className="flex gap-1">
              <Button
                size="sm"
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                onClick={async () => {
                  try {
                    await updateLeadMutation.mutateAsync({
                      leadId: lead.id,
                      franchiseId: lead.franchiseId,
                      name: editData.name,
                      phone: editData.phone || undefined,
                      email: editData.email || undefined,
                    });
                    setIsEditing(false);
                    toast.success("Lead atualizado com sucesso!");
                  } catch (error: any) {
                    toast.error(error.message || "Erro ao atualizar lead");
                  }
                }}
              >
                Salvar
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => setIsEditing(false)}
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card
        className={`cursor-move hover:shadow-md transition-all duration-300 bg-gray-100 border-gray-300 ${
          isDragging ? "shadow-lg border-red-400 scale-105" : "hover:border-gray-400 scale-100"
        }`}
        onClick={() => onSelectLead(lead)}
      >
        <CardContent className="p-3 bg-gray-100">
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <p className="font-medium text-sm text-gray-900">{lead.name}</p>
              {lead.phone && (
                <p className="text-xs text-gray-500 mt-1">{lead.phone}</p>
              )}
              {lead.childName && (
                <p className="text-xs text-gray-500 mt-1">
                  Filho: {lead.childName} ({lead.childAge}a)
                </p>
              )}
              <p className="text-xs text-gray-400 mt-2">
                Atualizado: {new Date(lead.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="flex gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditing(true);
                }}
                className="text-gray-400 hover:text-red-600 p-1"
                title="Editar lead"
              >
                <Edit2 className="w-3 h-3" />
              </button>
              {observations.length > 0 && (
                <div className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {observations.length}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
