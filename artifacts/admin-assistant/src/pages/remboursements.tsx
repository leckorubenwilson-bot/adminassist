import { useState } from "react";
import {
  useListRemboursements,
  useDeleteRemboursement,
  useUpdateRemboursement,
  getListRemboursementsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReceiptEuro, Plus, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RemboursementForm } from "@/components/forms/RemboursementForm";

const statusColors: Record<string, string> = {
  en_attente: "border-yellow-300 bg-yellow-50 text-yellow-800",
  soumis: "border-blue-300 bg-blue-50 text-blue-800",
  approuve: "border-green-300 bg-green-50 text-green-800",
  rembourse: "border-purple-300 bg-purple-50 text-purple-800",
  rejete: "border-red-300 bg-red-50 text-red-800",
};

const STATUS_OPTIONS = [
  { value: "en_attente", label: "En attente" },
  { value: "soumis", label: "Soumis" },
  { value: "approuve", label: "Approuvé" },
  { value: "rembourse", label: "Remboursé" },
  { value: "rejete", label: "Rejeté" },
] as const;

type StatutRemboursement = typeof STATUS_OPTIONS[number]["value"];

function StatusSelect({ id, statut }: { id: number; statut: string }) {
  const queryClient = useQueryClient();
  const update = useUpdateRemboursement();

  const handleChange = (newStatut: StatutRemboursement) => {
    if (newStatut === statut) return;
    update.mutate(
      { id, data: { statut: newStatut } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemboursementsQueryKey() });
        },
      }
    );
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={statut} onValueChange={handleChange} disabled={update.isPending}>
        <SelectTrigger
          className={`h-7 text-xs font-medium border px-2 w-auto min-w-[120px] ${statusColors[statut] ?? "border-gray-200 bg-gray-50 text-gray-800"}`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {update.isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </div>
  );
}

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
                  <CardTitle className="text-base font-semibold leading-tight pr-2">{remb.objet}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive -mt-2 -mr-2 shrink-0"
                    onClick={() => handleDelete(remb.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-xl font-bold text-primary">
                  {Number(remb.montant).toFixed(2)} {remb.devise}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <StatusSelect id={remb.id} statut={remb.statut} />
                <div className="text-sm text-muted-foreground">
                  Destinataire : {remb.destinataire}
                </div>
                {remb.motif && (
                  <p className="text-xs text-muted-foreground truncate">{remb.motif}</p>
                )}
                {remb.dateAchat && (
                  <div className="text-xs text-muted-foreground">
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
