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
import { Badge } from "@/components/ui/badge";
import { ReceiptEuro, Plus, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RemboursementForm } from "@/components/forms/RemboursementForm";

const STATUS_OPTIONS = [
  { value: "en_attente", label: "En attente", color: "border-yellow-300 bg-yellow-50 text-yellow-800",  badge: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200" },
  { value: "soumis",     label: "Soumis",     color: "border-blue-300 bg-blue-50 text-blue-800",        badge: "bg-blue-100 text-blue-800 hover:bg-blue-200" },
  { value: "approuve",   label: "Approuvé",   color: "border-green-300 bg-green-50 text-green-800",     badge: "bg-green-100 text-green-800 hover:bg-green-200" },
  { value: "rembourse",  label: "Remboursé",  color: "border-purple-300 bg-purple-50 text-purple-800",  badge: "bg-purple-100 text-purple-800 hover:bg-purple-200" },
  { value: "rejete",     label: "Rejeté",     color: "border-red-300 bg-red-50 text-red-800",           badge: "bg-red-100 text-red-800 hover:bg-red-200" },
] as const;

type StatutRemboursement = typeof STATUS_OPTIONS[number]["value"];

const colorByValue = Object.fromEntries(STATUS_OPTIONS.map(o => [o.value, o.color]));

function StatusSelect({ id, statut }: { id: number; statut: string }) {
  const queryClient = useQueryClient();
  const update = useUpdateRemboursement();

  const handleChange = (newStatut: StatutRemboursement) => {
    if (newStatut === statut) return;
    update.mutate({ id, data: { statut: newStatut } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRemboursementsQueryKey() }),
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={statut} onValueChange={handleChange} disabled={update.isPending}>
        <SelectTrigger className={`h-7 text-xs font-medium border px-2 w-auto min-w-[120px] ${colorByValue[statut] ?? "border-gray-200 bg-gray-50 text-gray-800"}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs">{opt.label}</SelectItem>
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
  const [activeFilter, setActiveFilter] = useState<StatutRemboursement | "tous">("tous");

  const handleDelete = (id: number) => {
    if (confirm("Supprimer cette demande ?")) {
      deleteRemb.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRemboursementsQueryKey() }),
      });
    }
  };

  const countByStatus = (statut: string) => remboursements?.filter(r => r.statut === statut).length ?? 0;

  const filtered = activeFilter === "tous"
    ? remboursements
    : remboursements?.filter(r => r.statut === activeFilter);

  const totalFiltered = filtered?.reduce((sum, r) => sum + Number(r.montant), 0) ?? 0;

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

      {/* Filter bar */}
      {!isLoading && (remboursements?.length ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            onClick={() => setActiveFilter("tous")}
            className={`cursor-pointer px-3 py-1 text-xs font-medium select-none ${activeFilter === "tous" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
          >
            Tous ({remboursements?.length ?? 0})
          </Badge>
          {STATUS_OPTIONS.map(opt => {
            const count = countByStatus(opt.value);
            if (count === 0) return null;
            return (
              <Badge
                key={opt.value}
                onClick={() => setActiveFilter(activeFilter === opt.value ? "tous" : opt.value)}
                className={`cursor-pointer px-3 py-1 text-xs font-medium select-none ${activeFilter === opt.value ? opt.badge + " ring-2 ring-offset-1 ring-current" : opt.badge}`}
              >
                {opt.label} ({count})
              </Badge>
            );
          })}
          {(filtered?.length ?? 0) > 0 && (
            <span className="ml-auto text-sm text-muted-foreground font-medium">
              Total : <span className="text-foreground font-bold">{totalFiltered.toFixed(2)} EUR</span>
            </span>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground">Chargement...</div>
      ) : filtered?.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center">
          <ReceiptEuro className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-lg font-medium">
            {activeFilter === "tous" ? "Aucun remboursement" : "Aucun remboursement dans ce statut"}
          </p>
          <p className="text-muted-foreground">
            {activeFilter === "tous"
              ? "Cliquez sur « Nouvelle demande » pour commencer."
              : <button className="underline text-primary" onClick={() => setActiveFilter("tous")}>Voir toutes les demandes</button>}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered?.map((remb) => (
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
