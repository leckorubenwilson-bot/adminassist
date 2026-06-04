import { useState, useRef, useEffect } from "react";
import {
  useListAnthropicConversations,
  useCreateAnthropicConversation,
  getListAnthropicConversationsQueryKey,
  useGetAnthropicConversation,
  useDeleteAnthropicConversation,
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

  const { data: conversations, isLoading: isLoadingConvs } = useListAnthropicConversations();
  const createConv = useCreateAnthropicConversation();
  const deleteConv = useDeleteAnthropicConversation();

  const { data: activeConv, refetch: refetchActive } = useGetAnthropicConversation(
    activeConvId!,
    { query: { enabled: !!activeConvId } }
  );

  const handleCreate = () => {
    createConv.mutate(
      { data: { title: "Nouvelle conversation" } },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
          setActiveConvId(data.id);
        },
      }
    );
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConv.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
          if (activeConvId === id) setActiveConvId(null);
        },
      }
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeConvId || isStreaming) return;

    const userMsg = input;
    setInput("");
    setIsStreaming(true);
    setStreamingMessage("");

    try {
      const response = await fetch(`/api/anthropic/conversations/${activeConvId}/messages`, {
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
          const lines = chunk.split("\n").filter((line) => line.trim().startsWith("data: "));

          for (const line of lines) {
            const dataStr = line.replace("data: ", "");
            try {
              const data = JSON.parse(dataStr);
              if (data.done) break;
              if (data.content) {
                setStreamingMessage((prev) => prev + data.content);
              }
            } catch {
              // ignore parse errors
            }
          }
        }
      }

      await refetchActive();
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le message.",
        variant: "destructive",
      });
    } finally {
      setIsStreaming(false);
      setStreamingMessage("");
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv?.messages, streamingMessage]);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Sidebar conversations */}
      <Card className="w-72 flex flex-col border bg-card/50 shrink-0">
        <div className="p-4 border-b">
          <Button onClick={handleCreate} className="w-full" disabled={createConv.isPending}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle conversation
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {isLoadingConvs ? (
              <div className="p-4 text-center text-sm text-muted-foreground">Chargement...</div>
            ) : conversations?.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">Aucune conversation</div>
            ) : (
              conversations?.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setActiveConvId(conv.id)}
                  className={`p-3 rounded-lg flex justify-between items-center cursor-pointer transition-colors ${
                    activeConvId === conv.id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="truncate text-sm font-medium">{conv.title}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={(e) => handleDelete(conv.id, e)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* Zone de chat */}
      <Card className="flex-1 flex flex-col bg-card/50 min-w-0">
        {activeConvId ? (
          <>
            <div className="p-4 border-b bg-card shrink-0">
              <h3 className="font-semibold truncate">{activeConv?.title ?? "Conversation"}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Propulsé par Claude (Anthropic)</p>
            </div>
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              <div className="space-y-4">
                {activeConv?.messages?.map((msg) => (
                  <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {msg.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div
                      className={`px-4 py-2 rounded-lg max-w-[80%] whitespace-pre-wrap text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isStreaming && (
                  <div className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="px-4 py-2 rounded-lg max-w-[80%] whitespace-pre-wrap text-sm leading-relaxed bg-muted">
                      {streamingMessage || <span className="text-muted-foreground italic">Claude réfléchit…</span>}
                      <span className="inline-block w-1.5 h-4 ml-0.5 bg-primary animate-pulse align-middle rounded-sm" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <div className="p-4 border-t bg-card shrink-0">
              <form onSubmit={handleSend} className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Posez une question administrative…"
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
            <Bot className="h-12 w-12 text-muted-foreground/30" />
            <div className="text-center">
              <p className="font-medium">Aucune conversation sélectionnée</p>
              <p className="text-sm mt-1">Créez ou sélectionnez une conversation pour commencer.</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
