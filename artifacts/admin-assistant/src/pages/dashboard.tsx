import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, MessageSquare, ReceiptEuro, XOctagon } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary();

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Chargement du tableau de bord...</div>;
  }

  const stats = [
    { title: "Documents stockés", value: summary?.documentsTotal || 0, icon: FileText, href: "/documents" },
    { title: "Résiliations en attente", value: summary?.resiliationsEnAttente || 0, icon: XOctagon, href: "/resiliations" },
    { title: "Remboursements en attente", value: summary?.remboursementsEnAttente || 0, icon: ReceiptEuro, href: "/remboursements" },
    { title: "Conversations IA", value: summary?.conversationsTotal || 0, icon: MessageSquare, href: "/chatbot" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Bonjour</h2>
        <p className="text-muted-foreground mt-2">Voici un résumé de votre situation administrative.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover:border-primary cursor-pointer transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-5 w-5 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}