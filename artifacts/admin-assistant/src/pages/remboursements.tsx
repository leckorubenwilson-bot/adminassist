import { useState } from "react";
import { useListRemboursements, useDeleteRemboursement, getListRemboursementsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReceiptEuro, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { RemboursementForm } from "@/components/forms/RemboursementForm";

const statusColors: Record<string, string> = {
  en_attente: "bg-yellow-100 text-yellow-800",
  soumis: "bg-blue-100 text-blue-800",
  approuve: "bg-green-100 text-green-800",
  rembourse: "bg-purple-100 text-purple-800",
  rejete: "bg-red-100 text-red-800",
};

const statusLabels: Record<string, string> = {
  en_attente: "En attente",
  soumis: "Soumis",
  approuve: "Approuvé",
  rembourse: "Remboursé",
  rejete: "Rejeté",
};

export default function Remboursements() {
  const queryClient = useQueryClient();
  const { data: remboursements, isLoading } = useListRemboursements();
  const deleteRemb = useDeleteRemboursement();
  const [formOpen, setFormOpen] = useState(false);

  const handleDelete = (id: number) => {
    if (confirm("Supprimer cette demande ?")) {
      deleteRemb.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemboursementsQueryKey() });
        },
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Remboursements</h2>
          <p className="text-muted-foreground">Suivez vos demandes de remboursement.</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle demande
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground">Chargement...</div>
      ) : remboursements?.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center">
          <ReceiptEuro className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-lg font-medium">Aucun remboursement</p>
          <p className="text-muted-foreground">Cliquez sur « Nouvelle demande » pour commencer.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {remboursements?.map((remb) => (
            <Card key={remb.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{remb.objet}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive -mt-2 -mr-2"
                    onClick={() => handleDelete(remb.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-2xl font-bold text-primary">
                  {Number(remb.montant).toFixed(2)} {remb.devise}
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-2">
                  <Badge className={statusColors[remb.statut] ?? "bg-gray-100 text-gray-800"}>
                    {statusLabels[remb.statut] ?? remb.statut}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  Destinataire : {remb.destinataire}
                </div>
                {remb.motif && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">{remb.motif}</p>
                )}
                {remb.dateAchat && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Achat du {format(new Date(remb.dateAchat), "dd MMM yyyy", { locale: fr })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RemboursementForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
