import { useState } from "react";
import { useCreateResiliation, getListResiliationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function ResiliationForm({ open, onClose }: Props) {
  const queryClient = useQueryClient();
  const create = useCreateResiliation();
  const [form, setForm] = useState({
    service: "",
    fournisseur: "",
    motif: "",
    statut: "en_attente",
    dateResiliation: "",
    notes: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        data: {
          service: form.service,
          fournisseur: form.fournisseur,
          ...(form.motif ? { motif: form.motif } : {}),
          statut: form.statut,
          ...(form.dateResiliation ? { dateResiliation: form.dateResiliation } : {}),
          ...(form.notes ? { notes: form.notes } : {}),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListResiliationsQueryKey() });
          setForm({ service: "", fournisseur: "", motif: "", statut: "en_attente", dateResiliation: "", notes: "" });
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Nouvelle résiliation</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="service">Service *</Label>
            <Input
              id="service"
              placeholder="Ex: Abonnement Netflix, Internet Fibre…"
              value={form.service}
              onChange={(e) => set("service", e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fournisseur">Fournisseur *</Label>
            <Input
              id="fournisseur"
              placeholder="Ex: Orange, Netflix, SFR…"
              value={form.fournisseur}
              onChange={(e) => set("fournisseur", e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="motif">Motif</Label>
            <Input
              id="motif"
              placeholder="Ex: Déménagement, trop onéreux…"
              value={form.motif}
              onChange={(e) => set("motif", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="statut">Statut</Label>
              <Select value={form.statut} onValueChange={(v) => set("statut", v)}>
                <SelectTrigger id="statut">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en_attente">En attente</SelectItem>
                  <SelectItem value="envoyee">Envoyée</SelectItem>
                  <SelectItem value="confirmee">Confirmée</SelectItem>
                  <SelectItem value="refusee">Refusée</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dateResiliation">Date prévue</Label>
              <Input
                id="dateResiliation"
                type="date"
                value={form.dateResiliation}
                onChange={(e) => set("dateResiliation", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Informations complémentaires…"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Création…" : "Créer la résiliation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
