import { useState } from "react";
import { useCreateDocument, getListDocumentsQueryKey } from "@workspace/api-client-react";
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

const TYPES = [
  { value: "identite", label: "Identité" },
  { value: "fiscal", label: "Fiscal" },
  { value: "assurance", label: "Assurance" },
  { value: "sante", label: "Santé" },
  { value: "banque", label: "Banque" },
  { value: "logement", label: "Logement" },
  { value: "travail", label: "Travail" },
  { value: "autre", label: "Autre" },
];

export function DocumentForm({ open, onClose }: Props) {
  const queryClient = useQueryClient();
  const create = useCreateDocument();
  const [form, setForm] = useState({
    nom: "",
    type: "autre",
    description: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        data: {
          nom: form.nom,
          type: form.type,
          ...(form.description ? { description: form.description } : {}),
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
          setForm({ nom: "", type: "autre", description: "" });
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Ajouter un document</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="nom">Nom du document *</Label>
            <Input
              id="nom"
              placeholder="Ex: Carte d'identité, Fiche de paie…"
              value={form.nom}
              onChange={(e) => set("nom", e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="type">Catégorie</Label>
            <Select value={form.type} onValueChange={(v) => set("type", v)}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Brève description du document…"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Ajout…" : "Ajouter le document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
