import { useState } from "react";
import { useCreateRemboursement, getListRemboursementsQueryKey } from "@workspace/api-client-react";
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

export function RemboursementForm({ open, onClose }: Props) {
  const queryClient = useQueryClient();
  const create = useCreateRemboursement();
  const [form, setForm] = useState({
    objet: "",
    montant: "",
    devise: "EUR",
    destinataire: "",
    motif: "",
    dateAchat: "",
    notes: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const montantNum = parseFloat(form.montant);
    if (isNaN(montantNum) || montantNum <= 0) return;

    create.mutate(
      {
        data: {
          objet: form.objet,
          montant: montantNum,
          devise: form.devise,
          destinataire: form.destinataire,
          ...(form.motif ? { motif: form.motif } : {}),
          ...(form.dateAchat ? { dateAchat: form.dateAchat } : {}),
          ...(form.notes ? { notes: form.notes } : {}),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRemboursementsQueryKey() });
          setForm({ objet: "", montant: "", devise: "EUR", destinataire: "", motif: "", dateAchat: "", notes: "" });
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Nouvelle demande de remboursement</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="objet">Objet *</Label>
            <Input
              id="objet"
              placeholder="Ex: Frais médicaux, billet de train annulé…"
              value={form.objet}
              onChange={(e) => set("objet", e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="montant">Montant *</Label>
              <Input
                id="montant"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.montant}
                onChange={(e) => set("montant", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="devise">Devise</Label>
              <Select value={form.devise} onValueChange={(v) => set("devise", v)}>
                <SelectTrigger id="devise">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EUR">EUR €</SelectItem>
                  <SelectItem value="USD">USD $</SelectItem>
                  <SelectItem value="GBP">GBP £</SelectItem>
                  <SelectItem value="CHF">CHF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="destinataire">Destinataire *</Label>
            <Input
              id="destinataire"
              placeholder="Ex: Sécurité Sociale, SNCF, Amazon…"
              value={form.destinataire}
              onChange={(e) => set("destinataire", e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="dateAchat">Date d'achat</Label>
              <Input
                id="dateAchat"
                type="date"
                value={form.dateAchat}
                onChange={(e) => set("dateAchat", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="motif">Motif</Label>
              <Input
                id="motif"
                placeholder="Raison du remboursement"
                value={form.motif}
                onChange={(e) => set("motif", e.target.value)}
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
              {create.isPending ? "Création…" : "Créer la demande"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
