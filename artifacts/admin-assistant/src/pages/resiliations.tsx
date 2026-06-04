import { useState } from "react";
import { useListResiliations, useDeleteResiliation, getListResiliationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XOctagon, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { ResiliationForm } from "@/components/forms/ResiliationForm";

const statusColors: Record<string, string> = {
  en_attente: "bg-yellow-100 text-yellow-800",
  envoyee: "bg-blue-100 text-blue-800",
  confirmee: "bg-green-100 text-green-800",
  refusee: "bg-red-100 text-red-800",
};

const statusLabels: Record<string, string> = {
  en_attente: "En attente",
  envoyee: "Envoyée",
  confirmee: "Confirmée",
  refusee: "Refusée",
};

export default function Resiliations() {
  const queryClient = useQueryClient();
  const { data: resiliations, isLoading } = useListResiliations();
  const deleteRes = useDeleteResiliation();
  const [formOpen, setFormOpen] = useState(false);

  const handleDelete = (id: number) => {
    if (confirm("Supprimer cette demande ?")) {
      deleteRes.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListResiliationsQueryKey() });
        },
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Résiliations</h2>
          <p className="text-muted-foreground">Suivez vos demandes de résiliation d'abonnement.</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle résiliation
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground">Chargement...</div>
      ) : resiliations?.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center">
          <XOctagon className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-lg font-medium">Aucune résiliation</p>
          <p className="text-muted-foreground">Cliquez sur « Nouvelle résiliation » pour commencer.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resiliations?.map((res) => (
            <Card key={res.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{res.service}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive -mt-2 -mr-2"
                    onClick={() => handleDelete(res.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground font-medium">{res.fournisseur}</div>
              </CardHeader>
              <CardContent>
                <div className="mt-2">
                  <Badge className={statusColors[res.statut] ?? "bg-gray-100 text-gray-800"}>
                    {statusLabels[res.statut] ?? res.statut}
                  </Badge>
                </div>
                {res.motif && (
                  <p className="text-xs text-muted-foreground mt-2 truncate">{res.motif}</p>
                )}
                {res.dateResiliation && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Prévue le {format(new Date(res.dateResiliation), "dd MMM yyyy", { locale: fr })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ResiliationForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
