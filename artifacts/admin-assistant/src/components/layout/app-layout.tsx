import { Link, useLocation } from "wouter";
import { 
  Home, 
  MessageSquare, 
  FileText, 
  XOctagon, 
  ReceiptEuro,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  { name: "Tableau de bord", href: "/", icon: Home },
  { name: "Chatbot IA", href: "/chatbot", icon: MessageSquare },
  { name: "Documents", href: "/documents", icon: FileText },
  { name: "Résiliations", href: "/resiliations", icon: XOctagon },
  { name: "Remboursements", href: "/remboursements", icon: ReceiptEuro },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const Sidebar = () => (
    <div className="flex h-full w-full flex-col bg-sidebar border-r">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-primary tracking-tight">MonAssistant</h1>
        <p className="text-sm text-muted-foreground mt-1">Gérez votre administratif</p>
      </div>
      <nav className="flex-1 space-y-1 px-4">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.name} href={item.href}>
              <span
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                  isActive 
                    ? "bg-primary text-primary-foreground font-medium" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <div className="hidden md:block w-64 shrink-0">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card">
          <h1 className="text-xl font-bold text-primary">MonAssistant</h1>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <Sidebar />
            </SheetContent>
          </Sheet>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}