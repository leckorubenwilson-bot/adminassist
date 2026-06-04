import { useState, useRef, useEffect } from "react";
import { 
  useListOpenaiConversations, 
  useCreateOpenaiConversation, 
  getListOpenaiConversationsQueryKey,
  useGetOpenaiConversation,
  useDeleteOpenaiConversation
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Plus, Trash2, Loader2, Bot, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function Chatbot() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversations, isLoading: isLoadingConvs } = useListOpenaiConversations();
  const createConv = useCreateOpenaiConversation();
  const deleteConv = useDeleteOpenaiConversation();
  
  const { data: activeConv, refetch: refetchActive } = useGetOpenaiConversation(
    activeConvId!,
    { query: { enabled: !!activeConvId } }
  );

  const handleCreate = () => {
    createConv.mutate(
      { data: { title: "Nouvelle conversation" } },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          setActiveConvId(data.id);
        }
      }
    );
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConv.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          if (activeConvId === id) setActiveConvId(null);
        }
      }
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeConvId || isStreaming) return;

    const userMsg = input;
    setInput("");
    
    // Add optimistic user message to local state somehow or rely on refetch later
    // The simplest way to show it immediately is via a local state overlay or just waiting for stream
    // Since we stream, we'll start streaming immediately
    
    setIsStreaming(true);
    setStreamingMessage("");

    try {
      const response = await fetch(`/api/openai/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMsg }),
      });

      if (!response.ok) throw new Error("Erreur réseau");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split("\n").filter(line => line.trim().startsWith("data: "));
          
          for (const line of lines) {
            const dataStr = line.replace("data: ", "");
            try {
              const data = JSON.parse(dataStr);
              if (data.done) break;
              if (data.content) {
                setStreamingMessage(prev => prev + data.content);
              }
            } catch (err) {
              console.error("Parse error", err);
            }
          }
        }
      }
      
      // Refresh to get full history
      await refetchActive();
    } catch (err) {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le message.",
        variant: "destructive"
      });
    } finally {
      setIsStreaming(false);
      setStreamingMessage("");
    }
  };

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv?.messages, streamingMessage]);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Sidebar for conversations */}
      <Card className="w-1/3 flex flex-col border-r bg-card/50">
        <div className="p-4 border-b">
          <Button onClick={handleCreate} className="w-full flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Nouvelle conversation
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {isLoadingConvs ? (
              <div className="p-4 text-center text-sm text-muted-foreground">Chargement...</div>
            ) : conversations?.map(conv => (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`p-3 rounded-lg flex justify-between items-center cursor-pointer transition-colors ${
                  activeConvId === conv.id ? "bg-primary/10 text-primary" : "hover:bg-muted"
                }`}
              >
                <span className="truncate text-sm font-medium">{conv.title}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={(e) => handleDelete(conv.id, e)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col bg-card/50">
        {activeConvId ? (
          <>
            <div className="p-4 border-b bg-card">
              <h3 className="font-semibold">{activeConv?.title || "Conversation"}</h3>
            </div>
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              <div className="space-y-4">
                {activeConv?.messages?.map(msg => (
                  <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                      {msg.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className={`px-4 py-2 rounded-lg max-w-[80%] whitespace-pre-wrap ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isStreaming && (
                  <div className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted text-foreground flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="px-4 py-2 rounded-lg max-w-[80%] whitespace-pre-wrap bg-muted">
                      {streamingMessage}
                      <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse align-middle" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <div className="p-4 bg-card border-t">
              <form onSubmit={handleSend} className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Posez une question administrative..."
                  disabled={isStreaming}
                  className="flex-1"
                />
                <Button type="submit" disabled={!input.trim() || isStreaming}>
                  {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
            <Bot className="h-12 w-12 text-muted-foreground/50" />
            <p>Sélectionnez ou créez une conversation pour commencer.</p>
          </div>
        )}
      </Card>
    </div>
  );
}