import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Trash2, Lock, Eye, EyeOff } from "lucide-react";

export default function AccessManagement() {
  const [franchiseId, setFranchiseId] = useState<number | null>(null);
  const [showPassword, setShowPassword] = useState<{ [key: number]: boolean }>({});
  const [newPassword, setNewPassword] = useState<{ [key: number]: string }>({});
  const [editingAccessId, setEditingAccessId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{ vendorName: string; email: string }>({ vendorName: "", email: "" });

  useEffect(() => {
    const franchise = localStorage.getItem("franchise");
    if (franchise) {
      setFranchiseId(Number(franchise));
    }
  }, []);

  const accessListQuery = trpc.franchise.access.list.useQuery(
    { franchiseId: franchiseId || 0 },
    { enabled: !!franchiseId }
  );

  const updatePasswordMutation = trpc.franchise.access.updatePassword.useMutation();
  const deleteAccessMutation = trpc.franchise.access.delete.useMutation();
  const updateAccessMutation = trpc.franchise.access.update.useMutation();

  const handleUpdatePassword = async (accessId: number) => {
    const password = newPassword[accessId];
    if (!password || password.length < 6) {
      toast.error("Senha deve ter no mínimo 6 caracteres");
      return;
    }

    try {
      await updatePasswordMutation.mutateAsync({ accessId, newPassword: password });
      toast.success("Senha atualizada com sucesso!");
      setNewPassword({ ...newPassword, [accessId]: "" });
      accessListQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar senha");
    }
  };

  const handleDeleteAccess = async (accessId: number) => {
    if (!confirm("Tem certeza que deseja deletar este acesso?")) return;

    try {
      await deleteAccessMutation.mutateAsync({ accessId });
      toast.success("Acesso deletado com sucesso!");
      accessListQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar acesso");
    }
  };

  const handleEditAccess = (access: any) => {
    setEditingAccessId(access.id);
    setEditForm({ vendorName: access.vendorName || "", email: access.email });
  };

  const handleSaveEdit = async () => {
    if (!editingAccessId) return;

    try {
      await updateAccessMutation.mutateAsync({
        accessId: editingAccessId,
        email: editForm.email,
        vendorName: editForm.vendorName,
      });
      toast.success("Acesso atualizado com sucesso!");
      setEditingAccessId(null);
      accessListQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar acesso");
    }
  };

  if (!franchiseId) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Gerenciamento de Acessos</h1>
        <p className="text-gray-600 mt-2">Gerencie os acessos (1 ADM + 3 Vendedor) do seu CNPJ</p>
      </div>

      {accessListQuery.isLoading ? (
        <div className="text-center py-12">Carregando acessos...</div>
      ) : accessListQuery.data && accessListQuery.data.length > 0 ? (
        <div className="space-y-4">
          {accessListQuery.data.map((access) => (
            <Card key={access.id} className="border-l-4 border-l-red-600">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {access.role === "admin" ? "👤 Administrador" : "💼 Vendedor"}
                    </CardTitle>
                    <CardDescription>{access.email}</CardDescription>
                  </div>
                  <div className="text-sm text-gray-500">
                    Criado em {new Date(access.createdAt).toLocaleDateString("pt-BR")}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <Dialog open={editingAccessId === access.id} onOpenChange={(open) => !open && setEditingAccessId(null)}>
                    <DialogTrigger asChild>
                      <Button className="bg-green-600 hover:bg-green-700 text-white flex-1" onClick={() => handleEditAccess(access)}>
                        ✏️ Editar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Editar Acesso</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Nome</label>
                          <Input
                            placeholder="Nome do vendedor"
                            value={editForm.vendorName}
                            onChange={(e) => setEditForm({ ...editForm, vendorName: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                          <Input
                            type="email"
                            placeholder="email@example.com"
                            value={editForm.email}
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          />
                        </div>
                        <Button
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                          onClick={handleSaveEdit}
                          disabled={updateAccessMutation.isPending}
                        >
                          {updateAccessMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="bg-blue-600 hover:bg-blue-700 text-white flex-1">
                        <Lock className="w-4 h-4 mr-2" />
                        Redefinir Senha
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Redefinir Senha</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nova Senha
                          </label>
                          <div className="flex gap-2">
                            <Input
                              type={showPassword[access.id] ? "text" : "password"}
                              placeholder="Mínimo 6 caracteres"
                              value={newPassword[access.id] || ""}
                              onChange={(e) =>
                                setNewPassword({ ...newPassword, [access.id]: e.target.value })
                              }
                            />
                            <Button
                              variant="outline"
                              onClick={() =>
                                setShowPassword({
                                  ...showPassword,
                                  [access.id]: !showPassword[access.id],
                                })
                              }
                            >
                              {showPassword[access.id] ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <Button
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => handleUpdatePassword(access.id)}
                          disabled={updatePasswordMutation.isPending}
                        >
                          {updatePasswordMutation.isPending ? "Atualizando..." : "Atualizar Senha"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Button
                    variant="destructive"
                    className="bg-red-600 hover:bg-red-700 text-white flex-1"
                    onClick={() => handleDeleteAccess(access.id)}
                    disabled={deleteAccessMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Deletar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Nenhum acesso encontrado
          </CardContent>
        </Card>
      )}
    </div>
  );
}
