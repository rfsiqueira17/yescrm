import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, MessageSquare, Upload, FileUp, Trophy, Bell, Filter } from "lucide-react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import DashboardHeader from "@/components/DashboardHeader";
import SortableListColumn from "@/components/SortableListColumn";
import FunnelMetrics from "@/components/FunnelMetrics";
import ConversionChart from "@/components/ConversionChart";
import { useSocket } from "@/hooks/useSocket";
import { useEffect as useEffectSocket } from "react";
import NotificationsModal from "@/components/NotificationsModal";
import { useNotifications } from "@/hooks/useNotifications";
import VendorRankingTable from "@/components/VendorRankingTable";
import ConversionEvolutionChart from "@/components/ConversionEvolutionChart";
import AdvancedSearch from "@/components/AdvancedSearch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "wouter";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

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

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { emit, on, isConnected } = useSocket();
  const [franchiseId] = useState(() => {
    const stored = localStorage.getItem("franchise");
    return stored ? parseInt(stored) : 1;
  });

  const [ranking, setRanking] = useState<any[]>([]);
  const [allVendorsRanking, setAllVendorsRanking] = useState<any[]>([]);
  const [dailyEvolution, setDailyEvolution] = useState<any[]>([]);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [rankingStartDate, setRankingStartDate] = useState<Date | undefined>();
  const [rankingEndDate, setRankingEndDate] = useState<Date | undefined>();
  const {
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
    checkRankingChanges,
  } = useNotifications();
  
  const { data: rankingData, isLoading: rankingLoading } = trpc.ranking.getTop3.useQuery(
    { franchiseId },
    { enabled: true, refetchInterval: 30000 } // Atualizar a cada 30 segundos
  );
  
  const { data: allVendorsData, isLoading: allVendorsLoading } = trpc.ranking.getAll.useQuery(
    { franchiseId },
    { enabled: true, refetchInterval: 30000 } // Atualizar a cada 30 segundos
  );
  
  const { data: allVendorsDataByDate, isLoading: allVendorsLoadingByDate } = trpc.ranking.getAllByDateRange.useQuery(
    { franchiseId, startDate: rankingStartDate, endDate: rankingEndDate },
    { enabled: true, refetchInterval: 30000 }
  );
  
  const { data: dailyEvolutionData, isLoading: dailyEvolutionLoading } = trpc.ranking.getDailyEvolution.useQuery(
    { franchiseId, startDate: rankingStartDate, endDate: rankingEndDate },
    { enabled: true, refetchInterval: 30000 }
  );
  
  useEffect(() => {
    if (rankingData) {
      checkRankingChanges(rankingData);
      setRanking(rankingData);
    }
  }, [rankingData, checkRankingChanges]);
  
  useEffect(() => {
    if (allVendorsData) {
      setAllVendorsRanking(allVendorsData);
    }
  }, [allVendorsData]);
  
  useEffect(() => {
    if (rankingStartDate || rankingEndDate) {
      if (allVendorsDataByDate) {
        setAllVendorsRanking(allVendorsDataByDate);
      }
    }
  }, [allVendorsDataByDate]);
  
  useEffect(() => {
    if (dailyEvolutionData) {
      setDailyEvolution(dailyEvolutionData);
    }
  }, [dailyEvolutionData]);

  // Verificar autenticacao de franquia ao montar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/franchise/me");
        if (!response.ok) {
          localStorage.removeItem("franchise");
          navigate("/auth");
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        navigate("/auth");
      }
    };
    checkAuth();
  }, [navigate]);
  const [lists, setLists] = useState<List[]>([]);
  const [leads, setLeads] = useState<Record<number, Lead[]>>({});
  const [observations, setObservations] = useState<Record<number, Observation[]>>({});
  const [newListName, setNewListName] = useState("");
  const [showNewListDialog, setShowNewListDialog] = useState(false);
  const [showNewLeadGlobalDialog, setShowNewLeadGlobalDialog] = useState(false);
  
  // Filtros avançados
  const [selectedVendor, setSelectedVendor] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<number | null>(null);
  const [filterStartDate, setFilterStartDate] = useState<Date | undefined>();
  const [filterEndDate, setFilterEndDate] = useState<Date | undefined>();
  const [filterMinAge, setFilterMinAge] = useState<number | undefined>();
  const [filterMaxAge, setFilterMaxAge] = useState<number | undefined>();
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [vendors, setVendors] = useState<any[]>([]);
  const [oldLeadsWarnings, setOldLeadsWarnings] = useState<Record<number, boolean>>({});
  const [vendorAssignments, setVendorAssignments] = useState<Record<number, number>>({});
  const [novosLeadsListId, setNovosLeadsListId] = useState<number | null>(null);
  const [editingListId, setEditingListId] = useState<number | null>(null);
  const [editingListName, setEditingListName] = useState("");
  const [showEditListDialog, setShowEditListDialog] = useState(false);
  const [listToDeleteId, setListToDeleteId] = useState<number | null>(null);
  const [showDeleteListConfirm, setShowDeleteListConfirm] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showLeadDetailsDialog, setShowLeadDetailsDialog] = useState(false);
  const [newObservation, setNewObservation] = useState("");
  const [editingLead, setEditingLead] = useState<Partial<Omit<Lead, 'createdAt' | 'updatedAt' | 'franchiseId' | 'listId'>> | null>(null);
  const [newLeadData, setNewLeadData] = useState({
    listId: 0,
    name: "",
    phone: "",
    email: "",
    childName: "",
    childAge: "",
  });
  const [globalNewLeadData, setGlobalNewLeadData] = useState({
    name: "",
    phone: "",
    email: "",
    childName: "",
    childAge: "",
    observation: "",
  });
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [parsedLeads, setParsedLeads] = useState<any[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newLeadObservation, setNewLeadObservation] = useState("");
  const [filteredLeads, setFilteredLeads] = useState<Record<number, Lead[]>>({});

  const listsQuery = trpc.lists.getAll.useQuery({ franchiseId });
  const leadsQuery = trpc.leads.getByFranchise.useQuery({ franchiseId });
  const createListMutation = trpc.lists.create.useMutation();
  const createLeadMutation = trpc.leads.create.useMutation();
  const updateLeadMutation = trpc.leads.update.useMutation();
  const deleteLeadMutation = trpc.leads.delete.useMutation();
  const moveLeadMutation = trpc.leads.move.useMutation();
  const observationsQuery = trpc.observations.getByLead.useQuery(
    { leadId: selectedLead?.id || 0 },
    { enabled: !!selectedLead }
  );
  const createObservationMutation = trpc.observations.create.useMutation();
  const deleteObservationMutation = trpc.observations.delete.useMutation();
  const updateListMutation = trpc.lists.update.useMutation();
  const deleteListMutation = trpc.lists.delete.useMutation();

  useEffect(() => {
    if (listsQuery.data) {
      setLists(listsQuery.data);
      const leadsMap: Record<number, Lead[]> = {};
      listsQuery.data.forEach(list => {
        leadsMap[list.id] = [];
      });
      setLeads(leadsMap);
      const novosLeadsList = listsQuery.data.find(list => list.name === "Novos Leads");
      if (novosLeadsList) {
        setNovosLeadsListId(novosLeadsList.id);
      }
    }
  }, [listsQuery.data]);

  useEffect(() => {
    if (leadsQuery.data) {
      const leadsMap: Record<number, Lead[]> = {};
      lists.forEach(list => {
        leadsMap[list.id] = leadsQuery.data.filter(lead => lead.listId === list.id);
      });
      setLeads(leadsMap);
    }
  }, [leadsQuery.data, lists]);

  // Carregar vendors
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const response = await fetch("/api/franchise/vendors");
        if (response.ok) {
          const data = await response.json();
          setVendors(data);
        }
      } catch (error) {
        console.error("Erro ao carregar vendors:", error);
      }
    };
    fetchVendors();
  }, []);

  // Detectar leads antigos sem movimento
  useEffect(() => {
    const checkOldLeads = () => {
      const warnings: Record<number, boolean> = {};
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      Object.entries(leads).forEach(([listId, listLeads]) => {
        listLeads.forEach(lead => {
          if (new Date(lead.updatedAt) < thirtyDaysAgo) {
            warnings[lead.id] = true;
          }
        });
      });
      setOldLeadsWarnings(warnings);
    };
    checkOldLeads();
  }, [leads]);

  // Filtrar leads por busca e filtros avancados
  useEffect(() => {
    let filtered: Record<number, Lead[]> = {};
    
    Object.entries(leads).forEach(([listId, listLeads]) => {
      let result = listLeads;
      
      // Filtro por vendedor
      if (selectedVendor) {
        result = result.filter(lead => vendorAssignments[lead.id] === selectedVendor);
      }
      
      // Filtro por status (lista)
      if (filterStatus) {
        result = result.filter(lead => lead.listId === filterStatus);
      }
      
      // Filtro por data
      if (filterStartDate || filterEndDate) {
        result = result.filter(lead => {
          const leadDate = new Date(lead.createdAt);
          if (filterStartDate && leadDate < filterStartDate) return false;
          if (filterEndDate && leadDate > filterEndDate) return false;
          return true;
        });
      }
      
      // Filtro por idade
      if (filterMinAge !== undefined || filterMaxAge !== undefined) {
        result = result.filter(lead => {
          if (!lead.childAge) return false;
          if (filterMinAge !== undefined && lead.childAge < filterMinAge) return false;
          if (filterMaxAge !== undefined && lead.childAge > filterMaxAge) return false;
          return true;
        });
      }
      
      // Filtro por busca
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        result = result.filter(lead =>
          lead.name.toLowerCase().includes(query) ||
          lead.phone?.toLowerCase().includes(query) ||
          lead.email?.toLowerCase().includes(query)
        );
      }
      
      filtered[parseInt(listId)] = result;
    });
    
    setFilteredLeads(filtered);
  }, [searchQuery, leads, selectedVendor, filterStatus, filterStartDate, filterEndDate, filterMinAge, filterMaxAge, vendorAssignments]);


  // Sincronizar eventos de Socket.IO
  useEffectSocket(() => {
    if (!isConnected) return;

    // Listener para novo lead criado
    const unsubscribeLeadCreated = on("lead:created", (data) => {
      leadsQuery.refetch();
      toast.success("Novo lead adicionado");
    });

    // Listener para lead atualizado
    const unsubscribeLeadUpdated = on("lead:updated", (data) => {
      leadsQuery.refetch();
      toast.success("Lead atualizado");
    });

    // Listener para lead deletado
    const unsubscribeLeadDeleted = on("lead:deleted", (data) => {
      leadsQuery.refetch();
      toast.success("Lead removido");
    });

    // Listener para lead movido
    const unsubscribeLeadMoved = on("lead:moved", (data) => {
      leadsQuery.refetch();
      toast.success("Lead movido");
    });

    // Listener para observação criada
    const unsubscribeObservationCreated = on("observation:created", (data) => {
      observationsQuery.refetch();
      toast.success("Observação adicionada");
    });

    // Listener para observação deletada
    const unsubscribeObservationDeleted = on("observation:deleted", (data) => {
      observationsQuery.refetch();
      toast.success("Observação removida");
    });

    // Listener para lista criada
    const unsubscribeListCreated = on("list:created", (data) => {
      listsQuery.refetch();
      toast.success("Nova lista criada");
    });

    return () => {
      unsubscribeLeadCreated?.();
      unsubscribeLeadUpdated?.();
      unsubscribeLeadDeleted?.();
      unsubscribeLeadMoved?.();
      unsubscribeObservationCreated?.();
      unsubscribeObservationDeleted?.();
      unsubscribeListCreated?.();
    };
  }, [isConnected, on, leadsQuery, observationsQuery, listsQuery]);

  useEffect(() => {
    if (observationsQuery.data) {
      const obsMap: Record<number, Observation[]> = {};
      if (selectedLead) {
        obsMap[selectedLead.id] = observationsQuery.data;
      }
      setObservations(obsMap);
    }
  }, [observationsQuery.data, selectedLead]);

  const handleCreateLeadGlobal = async () => {
    if (!globalNewLeadData.name.trim()) {
      toast.error("Nome do lead é obrigatório");
      return;
    }
    if (!novosLeadsListId) {
      toast.error("Lista 'Novos Leads' não encontrada");
      return;
    }
    try {
      const leadResponse = await createLeadMutation.mutateAsync({
        franchiseId,
        listId: novosLeadsListId,
        name: globalNewLeadData.name,
        phone: globalNewLeadData.phone || undefined,
        email: globalNewLeadData.email || undefined,
        childName: globalNewLeadData.childName || undefined,
        childAge: globalNewLeadData.childAge ? parseInt(globalNewLeadData.childAge) : undefined,
      });
      
      if (globalNewLeadData.observation.trim() && leadResponse?.id) {
        await createObservationMutation.mutateAsync({
          leadId: leadResponse.id,
          content: globalNewLeadData.observation,
        });
      }
      
      emit("lead:created", { name: globalNewLeadData.name });
      toast.success("Lead criado em 'Novos Leads'!");
      setGlobalNewLeadData({
        name: "",
        phone: "",
        email: "",
        childName: "",
        childAge: "",
        observation: "",
      });
      setShowNewLeadGlobalDialog(false);
      leadsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar lead");
    }
  };

  const normalizeLeadData = (lead: any) => {
    return {
      name: lead.name || lead.nome || lead.Name || "",
      phone: lead.phone || lead.telefone || lead.Phone || "",
      email: lead.email || lead.Email || "",
      childName: lead.childName || lead.nomeFilho || lead.filho || lead.ChildName || "",
      childAge: lead.childAge || lead.idadeFilho || lead.idade || lead.ChildAge || "",
    };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = event.target?.result;
          const workbook = XLSX.read(data, { type: "array" });
          const worksheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          const normalizedLeads = jsonData.map((lead: any) => normalizeLeadData(lead));
          setParsedLeads(normalizedLeads);
          toast.success(`${normalizedLeads.length} leads carregados para revisao`);
        } catch (error: any) {
          toast.error(`Erro ao ler arquivo Excel: ${error.message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results: any) => {
          const normalizedLeads = results.data.map((lead: any) => normalizeLeadData(lead));
          setParsedLeads(normalizedLeads);
          toast.success(`${normalizedLeads.length} leads carregados para revisao`);
        },
        error: (error: any) => {
          toast.error(`Erro ao ler arquivo CSV: ${error.message}`);
        },
      });
    }
  };

  const handleImportLeads = async () => {
    if (parsedLeads.length === 0) {
      toast.error("Nenhum lead para importar");
      return;
    }

    if (!novosLeadsListId) {
      toast.error("Lista 'Novos Leads' nao encontrada");
      return;
    }

    setImportLoading(true);
    let successCount = 0;
    let errorCount = 0;

    for (const lead of parsedLeads) {
      try {
        await createLeadMutation.mutateAsync({
          franchiseId,
          listId: novosLeadsListId,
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

    setImportLoading(false);
    toast.success(`${successCount} leads importados com sucesso!`);
    if (errorCount > 0) {
      toast.error(`${errorCount} leads falharam na importacao`);
    }
    setParsedLeads([]);
    setShowImportDialog(false);
    leadsQuery.refetch();
  };

  const handleEditList = async () => {
    if (!editingListName.trim() || !editingListId) {
      toast.error("Nome da lista é obrigatório");
      return;
    }
    try {
      await updateListMutation.mutateAsync({
        listId: editingListId,
        name: editingListName,
      });
      emit("list:updated", { listId: editingListId });
      toast.success("Lista renomeada com sucesso!");
      setEditingListId(null);
      setEditingListName("");
      setShowEditListDialog(false);
      listsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao renomear lista");
    }
  };

  const handleDeleteList = (listId: number) => {
    const leadsInList = leads[listId]?.length || 0;
    
    if (leadsInList > 0) {
      toast.error(`Nao eh possivel deletar lista com ${leadsInList} lead(s). Mova os leads primeiro.`);
      return;
    }
    
    setListToDeleteId(listId);
    setShowDeleteListConfirm(true);
  };

  const handleConfirmDeleteList = async () => {
    if (!listToDeleteId) return;
    
    try {
      await deleteListMutation.mutateAsync({ listId: listToDeleteId });
      emit("list:deleted", { listId: listToDeleteId });
      toast.success("Lista deletada com sucesso!");
      setListToDeleteId(null);
      setShowDeleteListConfirm(false);
      listsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar lista");
    }
  };

  const handleCreateList = async () => {
    if (!newListName.trim()) {
      toast.error("Nome da lista é obrigatório");
      return;
    }
    try {
      await createListMutation.mutateAsync({ franchiseId, name: newListName });
      emit("list:created", { franchiseId });
      toast.success("Lista criada com sucesso!");
      setNewListName("");
      setShowNewListDialog(false);
      listsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar lista");
    }
  };

  const handleCreateLead = async (listId: number) => {
    if (!newLeadData.name.trim()) {
      toast.error("Nome do lead é obrigatório");
      return;
    }
    try {
      await createLeadMutation.mutateAsync({
        franchiseId,
        listId,
        name: newLeadData.name,
        phone: newLeadData.phone || undefined,
        email: newLeadData.email || undefined,
        childName: newLeadData.childName || undefined,
        childAge: newLeadData.childAge ? parseInt(newLeadData.childAge) : undefined,
      });
      emit("lead:created", { franchiseId, listId });
      toast.success("Lead criado com sucesso!");
      setNewLeadData({
        listId: 0,
        name: "",
        phone: "",
        email: "",
        childName: "",
        childAge: "",
      });
      leadsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar lead");
    }
  };

  const handleDeleteLead = async (leadId: number) => {
    try {
      await deleteLeadMutation.mutateAsync({ leadId, franchiseId });
      emit("lead:deleted", { leadId });
      toast.success("Lead deletado com sucesso!");
      leadsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar lead");
    }
  };

  const handleUpdateLead = async () => {
    if (!editingLead || !selectedLead) return;
    try {
      await updateLeadMutation.mutateAsync({
        leadId: selectedLead.id,
        franchiseId: franchiseId,
        name: editingLead.name,
        phone: editingLead.phone ?? undefined,
        email: editingLead.email ?? undefined,
        childName: editingLead.childName ?? undefined,
        childAge: editingLead.childAge ?? undefined,
      });
      emit("lead:updated", { leadId: selectedLead.id });
      toast.success("Lead atualizado com sucesso!");
      setEditingLead(null);
      leadsQuery.refetch();
      setSelectedLead(null);
      setShowLeadDetailsDialog(false);
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar lead");
    }
  };

  const handleAddObservation = async () => {
    if (!newObservation.trim() || !selectedLead) {
      toast.error("Observação não pode estar vazia");
      return;
    }
    try {
      await createObservationMutation.mutateAsync({
        leadId: selectedLead.id,
        content: newObservation,
      });
      emit("observation:created", { leadId: selectedLead.id });
      toast.success("Observação adicionada!");
      setNewObservation("");
      observationsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao adicionar observação");
    }
  };

  const handleDeleteObservation = async (observationId: number) => {
    try {
      await deleteObservationMutation.mutateAsync({ observationId });
      emit("observation:deleted", { observationId });
      toast.success("Observação deletada!");
      observationsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar observação");
    }
  };

  const handleMoveLead = async (leadId: number, targetListId: number) => {
    try {
      // Encontrar o lead e a lista de destino para exibir nomes
      let lead: Lead | undefined;
      for (const leadsList of Object.values(leads)) {
        const found = leadsList.find(l => l.id === leadId);
        if (found) {
          lead = found;
          break;
        }
      }
      const targetList = lists.find(l => l.id === targetListId);
      
      await moveLeadMutation.mutateAsync({ 
        leadId, 
        fromListId: lead?.listId || 0, 
        toListId: targetListId, 
        franchiseId 
      });
      emit("lead:moved", { leadId, targetListId });
      
      // Notificação com detalhes
      if (lead && targetList) {
        toast.success(`✅ ${lead.name} movido para ${targetList.name}`);
      } else {
        toast.success("Lead movido com sucesso!");
      }
      
      leadsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao mover lead");
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    // Verificar se estamos arrastando um lead
    if (active.data.current?.type !== "Lead") {
      return;
    }

    const leadId = active.data.current.lead.id;
    let targetListId: number | null = null;

    // Se o over eh uma lista, usar seu ID
    if (over.data.current?.type === "List") {
      // Extrair o ID da lista do formato "list-{id}"
      const listIdStr = over.id.toString().replace("list-", "");
      targetListId = parseInt(listIdStr, 10);
    }
    // Se o over eh um lead, encontrar a lista que contem esse lead
    else if (over.data.current?.type === "Lead") {
      targetListId = over.data.current.lead.listId;
    }

    if (targetListId && targetListId !== active.data.current.lead.listId) {
      await handleMoveLead(leadId, targetListId);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader
        onNewLeadClick={() => setShowNewLeadGlobalDialog(true)}
        onNewListClick={() => setShowNewListDialog(true)}
        onImportClick={() => setShowImportDialog(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      
      {/* Botão de Notificações */}
      <div className="fixed bottom-8 right-8 z-50">
        <button
          onClick={() => setShowNotificationsModal(true)}
          className="relative bg-yellow-500 hover:bg-yellow-600 text-white rounded-full p-4 shadow-lg transition-all hover:shadow-xl"
        >
          <Bell className="w-6 h-6" />
          {notifications.length > 0 && (
            <span className="absolute top-0 right-0 bg-red-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
              {notifications.length > 9 ? "9+" : notifications.length}
            </span>
          )}
        </button>
      </div>
      
      {/* Modal de Notificações */}
      <NotificationsModal
        open={showNotificationsModal}
        onOpenChange={setShowNotificationsModal}
        notifications={notifications}
        onClear={clearNotifications}
        onRemove={removeNotification}
      />

      <div className="max-w-7xl mx-auto p-6" style={{ paddingBottom: "120px" }}>
        {/* Filtro de Vendedor e Busca Avançada */}
        <div className="mb-6 flex gap-4 items-end">
          <div className="flex-1 max-w-xs">
            <label className="text-sm font-medium text-gray-700 block mb-2">Filtrar por Vendedor</label>
            {vendors.length > 0 ? (
              <Select value={selectedVendor?.toString() || "all"} onValueChange={(val) => setSelectedVendor(val === "all" ? null : parseInt(val))}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Todos os vendedores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os vendedores</SelectItem>
                  {vendors.map((vendor) => (
                    <SelectItem key={vendor.id} value={vendor.id.toString()}>
                      {vendor.vendorName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="p-2 text-sm text-gray-500 bg-gray-100 rounded">Carregando vendedores...</div>
            )}
          </div>
          <Button
            onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
            variant="outline"
            className="gap-2"
          >
            <Filter className="w-4 h-4" />
            Busca Avançada
          </Button>
        </div>

        {/* Componente de Busca Avançada */}
        {showAdvancedSearch && (
          <div className="mb-6">
            <AdvancedSearch
              vendors={vendors}
              lists={lists}
              onFilterChange={(filters) => {
                setSelectedVendor(filters.vendor || null);
                setFilterStatus(filters.status || null);
                setFilterStartDate(filters.startDate);
                setFilterEndDate(filters.endDate);
                setFilterMinAge(filters.minAge);
                setFilterMaxAge(filters.maxAge);
              }}
              onClose={() => setShowAdvancedSearch(false)}
            />
          </div>
        )}

        {/* New List Dialog */}
        <Dialog open={showNewListDialog} onOpenChange={setShowNewListDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Nova Lista</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Nome da lista"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
              />
              <Button
                onClick={handleCreateList}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                Criar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* New Lead Global Dialog */}
        <Dialog open={showNewLeadGlobalDialog} onOpenChange={setShowNewLeadGlobalDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Lead</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Nome do lead *"
                value={globalNewLeadData.name}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, name: e.target.value })
                }
              />
              <Input
                placeholder="Telefone"
                value={globalNewLeadData.phone}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, phone: e.target.value })
                }
              />
              <Input
                placeholder="Email"
                type="email"
                value={globalNewLeadData.email}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, email: e.target.value })
                }
              />
              <Input
                placeholder="Nome do filho"
                value={globalNewLeadData.childName}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, childName: e.target.value })
                }
              />
              <Input
                placeholder="Idade do filho"
                type="number"
                value={globalNewLeadData.childAge}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, childAge: e.target.value })
                }
              />
              <Textarea
                placeholder="Observações (opcional)"
                value={globalNewLeadData.observation}
                onChange={(e) =>
                  setGlobalNewLeadData({ ...globalNewLeadData, observation: e.target.value })
                }
                className="min-h-24"
              />
              <Button
                onClick={handleCreateLeadGlobal}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                Criar Lead em Novos Leads
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Lead Details Dialog */}
        {selectedLead && (
          <Dialog open={showLeadDetailsDialog} onOpenChange={setShowLeadDetailsDialog}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Detalhes do Lead</DialogTitle>
              </DialogHeader>
              <div className="space-y-6">
                {/* Lead Info */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome
                    </label>
                    <Input
                      value={(editingLead?.name ?? selectedLead.name) || ""}
                      onChange={(e) =>
                        setEditingLead({ ...editingLead, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Telefone
                      </label>
                      <Input
                        value={(editingLead?.phone ?? selectedLead.phone) || ""}
                        onChange={(e) =>
                          setEditingLead({ ...editingLead, phone: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <Input
                        type="email"
                        value={(editingLead?.email ?? selectedLead.email) || ""}
                        onChange={(e) =>
                          setEditingLead({ ...editingLead, email: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nome do Filho
                      </label>
                      <Input
                        value={(editingLead?.childName ?? selectedLead.childName) || ""}
                        onChange={(e) =>
                          setEditingLead({ ...editingLead, childName: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Idade do Filho
                      </label>
                      <Input
                        type="number"
                        value={(editingLead?.childAge ?? selectedLead.childAge) || ""}
                        onChange={(e) =>
                          setEditingLead({
                            ...editingLead,
                            childAge: e.target.value ? parseInt(e.target.value) : undefined,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Observations */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Observações</h3>
                  <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                    {observations[selectedLead.id]?.map((obs) => (
                      <div key={obs.id} className="bg-gray-100 p-3 rounded text-sm">
                        <div className="flex justify-between items-start">
                          <p className="text-gray-700">{obs.content}</p>
                          <button
                            onClick={() => handleDeleteObservation(obs.id)}
                            className="text-gray-400 hover:text-red-600 ml-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(obs.createdAt).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Adicionar observação..."
                      value={newObservation}
                      onChange={(e) => setNewObservation(e.target.value)}
                      className="text-sm"
                      rows={2}
                    />
                    <Button
                      onClick={handleAddObservation}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button
                    onClick={handleUpdateLead}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    Salvar Alterações
                  </Button>
                  <Button
                    onClick={() => {
                      handleDeleteLead(selectedLead.id);
                      setShowLeadDetailsDialog(false);
                    }}
                    variant="destructive"
                    className="flex-1"
                  >
                    Deletar Lead
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}


        {/* Kanban Board with Drag and Drop */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={lists.map(l => `list-${l.id}`)} strategy={verticalListSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {lists.map((list) => (
              <SortableListColumn
                key={list.id}
                list={list}
                leads={(filteredLeads[list.id] || []).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())}
                observations={observations}
                oldLeadsWarnings={oldLeadsWarnings}
                onSelectLead={(lead) => {
                  setSelectedLead(lead);
                  setEditingLead(null);
                  setShowLeadDetailsDialog(true);
                }}
                onNewLeadClick={() => {
                  setNewLeadData({
                    ...newLeadData,
                    listId: list.id,
                  });
                  setShowNewLeadGlobalDialog(true);
                }}
                onEditList={() => {
                  setEditingListId(list.id);
                  setEditingListName(list.name);
                  setShowEditListDialog(true);
                }}
                onDeleteList={() => {
                  setEditingListId(list.id);
                  setShowEditListDialog(true);
                }}
              />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {/* Funnel Metrics */}
        <FunnelMetrics
          lists={lists}
          leadCounts={Object.fromEntries(
            lists.map(list => [
              list.id,
              (filteredLeads[list.id] || []).length
            ])
          )}
          filteredLeads={filteredLeads}
        />

        {/* Conversion Chart */}
        <ConversionChart
          lists={lists}
          leadCounts={Object.fromEntries(
            lists.map(list => [
              list.id,
              (filteredLeads[list.id] || []).length
            ])
          )}
        />

        {/* Ranking Widget */}
        {ranking.length > 0 && (
          <Card className="mt-8 bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-yellow-600" />
                  <CardTitle className="text-xl">Top 3 Vendedores</CardTitle>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/ranking")}
                >
                  Ver Ranking Completo
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {ranking.map((vendor, index) => (
                  <div key={vendor.accessId} className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                        index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-600'
                      }`}>
                        {index + 1}º
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{vendor.vendorName}</p>
                        <p className="text-xs text-gray-600">{vendor.email}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Leads:</span>
                        <span className="font-semibold text-blue-600">{vendor.totalLeads}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Negociacao:</span>
                        <span className="font-semibold text-orange-600">{vendor.negotiation}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Matriculados:</span>
                        <span className="font-semibold text-green-600">{vendor.enrollment}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Taxa:</span>
                        <span className="font-semibold text-purple-600">{vendor.conversionRate}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabela Completa de Ranking */}
        <div className="mt-8">
          <VendorRankingTable 
            data={allVendorsRanking} 
            isLoading={rankingStartDate || rankingEndDate ? allVendorsLoadingByDate : allVendorsLoading}
            onDateRangeChange={(start, end) => {
              setRankingStartDate(start);
              setRankingEndDate(end);
            }}
          />
        </div>

        {/* Gráfico de Evolução Diária */}
        <div className="mt-8">
          <ConversionEvolutionChart data={dailyEvolution} isLoading={dailyEvolutionLoading} />
        </div>



        {/* Edit List Dialog */}
        <Dialog open={showEditListDialog} onOpenChange={setShowEditListDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Renomear Lista</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Nome da lista"
                value={editingListName}
                onChange={(e) => setEditingListName(e.target.value)}
              />
              <Button
                onClick={handleEditList}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                Renomear
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete List Confirmation */}
        <AlertDialog open={showDeleteListConfirm} onOpenChange={setShowDeleteListConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deletar Lista</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja deletar esta lista? Esta acao nao pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-3 justify-end">
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDeleteList}
                className="bg-red-600 hover:bg-red-700"
              >
                Deletar
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        {/* Import Leads Dialog */}
        <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Importar Leads
              </DialogTitle>
            </DialogHeader>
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
                  id="file-input-dialog"
                />
                <label htmlFor="file-input-dialog">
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
                  Exemplo: Joao Silva, (21) 99999-9999, joao@email.com, Maria, 8
                </p>
              </div>

              {/* Preview */}
              {parsedLeads.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Preview ({parsedLeads.length} leads)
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
                    onClick={handleImportLeads}
                    disabled={importLoading}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    {importLoading ? "Importando..." : "Importar Leads"}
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
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
