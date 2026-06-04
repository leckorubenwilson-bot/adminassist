import { useState } from "react";
import { useListDocuments, useDeleteDocument, getListDocumentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Trash2, UploadCloud } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { DocumentForm } from "@/components/forms/DocumentForm";

const typeLabels: Record<string, string> = {
  identite: "Identité",
  fiscal: "Fiscal",
  assurance: "Assurance",
  sante: "Santé",
  banque: "Banque",
  logement: "Logement",
  travail: "Travail",
  autre: "Autre",
};

export default function Documents() {
  const queryClient = useQueryClient();
  const { data: documents, isLoading } = useListDocuments();
  const deleteDoc = useDeleteDocument();
  const [formOpen, setFormOpen] = useState(false);

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce document ?")) {
      deleteDoc.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
        },
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Documents</h2>
          <p className="text-muted-foreground">Gérez vos pièces justificatives.</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <UploadCloud className="h-4 w-4 mr-2" />
          Ajouter un document
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground">Chargement...</div>
      ) : documents?.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center">
          <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-lg font-medium">Aucun document</p>
          <p className="text-muted-foreground">Cliquez sur « Ajouter un document » pour commencer.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents?.map((doc) => (
            <Card key={doc.id}>
              <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
                <CardTitle className="text-base font-medium truncate pr-4">
                  {doc.nom}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive -mt-2 -mr-2 shrink-0"
                  onClick={() => handleDelete(doc.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">
                  Catégorie : <span className="font-medium text-foreground">{typeLabels[doc.type] ?? doc.type}</span>
                </div>
                {doc.description && (
                  <div className="text-xs text-muted-foreground mt-1 truncate">{doc.description}</div>
                )}
                <div className="text-xs text-muted-foreground mt-2">
                  Ajouté le {format(new Date(doc.createdAt), "dd MMM yyyy", { locale: fr })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DocumentForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
