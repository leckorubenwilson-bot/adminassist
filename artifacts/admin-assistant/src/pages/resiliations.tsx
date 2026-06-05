import { useState } from "react";
import {
  useListResiliations,
  useDeleteResiliation,
  useUpdateResiliation,
  getListResiliationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { XOctagon, Plus, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ResiliationForm } from "@/components/forms/ResiliationForm";
import { Badge } from "@/components/ui/badge";

const STATUS_OPTIONS = [
  { value: "en_attente", label: "En attente", color: "border-yellow-300 bg-yellow-50 text-yellow-800", badge: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200" },
  { value: "envoyee",   label: "Envoyée",    color: "border-blue-300 bg-blue-50 text-blue-800",       badge: "bg-blue-100 text-blue-800 hover:bg-blue-200" },
  { value: "confirmee", label: "Confirmée",  color: "border-green-300 bg-green-50 text-green-800",    badge: "bg-green-100 text-green-800 hover:bg-green-200" },
  { value: "refusee",   label: "Refusée",    color: "border-red-300 bg-red-50 text-red-800",          badge: "bg-red-100 text-red-800 hover:bg-red-200" },
] as const;

type StatutResiliation = typeof STATUS_OPTIONS[number]["value"];

const colorByValue = Object.fromEntries(STATUS_OPTIONS.map(o => [o.value, o.color]));
const badgeByValue = Object.fromEntries(STATUS_OPTIONS.map(o => [o.value, o.badge]));

function StatusSelect({ id, statut }: { id: number; statut: string }) {
  const queryClient = useQueryClient();
  const update = useUpdateResiliation();

  const handleChange = (newStatut: StatutResiliation) => {
    if (newStatut === statut) return;
    update.mutate({ id, data: { statut: newStatut } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListResiliationsQueryKey() }),
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={statut} onValueChange={handleChange} disabled={update.isPending}>
        <SelectTrigger className={`h-7 text-xs font-medium border px-2 w-auto min-w-[110px] ${colorByValue[statut] ?? "border-gray-200 bg-gray-50 text-gray-800"}`}>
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

export default function Resiliations() {
  const queryClient = useQueryClient();
  const { data: resiliations, isLoading } = useListResiliations();
  const deleteRes = useDeleteResiliation();
  const [formOpen, setFormOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<StatutResiliation | "tous">("tous");

  const handleDelete = (id: number) => {
    if (confirm("Supprimer cette demande ?")) {
      deleteRes.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListResiliationsQueryKey() }),
      });
    }
  };

  const countByStatus = (statut: string) => resiliations?.filter(r => r.statut === statut).length ?? 0;

  const filtered = activeFilter === "tous"
    ? resiliations
    : resiliations?.filter(r => r.statut === activeFilter);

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

      {/* Filter bar */}
      {!isLoading && (resiliations?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-2">
          <Badge
            onClick={() => setActiveFilter("tous")}
            className={`cursor-pointer px-3 py-1 text-xs font-medium select-none ${activeFilter === "tous" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
          >
            Tous ({resiliations?.length ?? 0})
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
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground">Chargement...</div>
      ) : filtered?.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center">
          <XOctagon className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-lg font-medium">
            {activeFilter === "tous" ? "Aucune résiliation" : "Aucune résiliation dans ce statut"}
          </p>
          <p className="text-muted-foreground">
            {activeFilter === "tous"
              ? "Cliquez sur « Nouvelle résiliation » pour commencer."
              : <button className="underline text-primary" onClick={() => setActiveFilter("tous")}>Voir toutes les résiliations</button>}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered?.map((res) => (
            <Card key={res.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg leading-tight pr-2">{res.service}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive -mt-2 -mr-2 shrink-0"
                    onClick={() => handleDelete(res.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground font-medium">{res.fournisseur}</div>
              </CardHeader>
              <CardContent className="space-y-2">
                <StatusSelect id={res.id} statut={res.statut} />
                {res.motif && (
                  <p className="text-xs text-muted-foreground truncate">{res.motif}</p>
                )}
                {res.dateResiliation && (
                  <div className="text-xs text-muted-foreground">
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
