import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { useT } from "@/lib/i18n";
import { useGetMe, getGetMeQueryKey, useListGeminiConversations, getListGeminiConversationsQueryKey, useCreateGeminiConversation, useListGeminiMessages, getListGeminiMessagesQueryKey } from "@workspace/api-client-react";
import { MicButton } from "@/components/MicButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, CheckSquare, CreditCard, MapPin, Users, AlertTriangle, Phone, Volume2, VolumeX } from "lucide-react";
import { speak, stopSpeaking, isSpeaking } from "@/lib/tts";
import { Skeleton } from "@/components/ui/skeleton";
import ReactMarkdown from "react-markdown";
import { useLocation } from "wouter";

type QuickAction = {
  key: string;
  icon: React.ElementType;
  color: string;
  path?: string;
  msg?: string;
  tel?: string;
};

const quickActions: QuickAction[] = [
  { key: "howToVote", icon: CheckSquare, color: "bg-orange-100 text-orange-600", path: "/guide" },
  { key: "getVoterId", icon: CreditCard, color: "bg-blue-100 text-blue-600", path: "/applications" },
  { key: "findBooth", icon: MapPin, color: "bg-green-100 text-green-600", path: "/map" },
  { key: "candidates", icon: Users, color: "bg-purple-100 text-purple-600", path: "/candidates" },
  { key: "complaint", icon: AlertTriangle, color: "bg-red-100 text-red-600", msg: "I want to file an election complaint" },
  { key: "helpline", icon: Phone, color: "bg-teal-100 text-teal-600", tel: "1950" },
];

export default function Home() {
  const { token } = useAuth();
  const { language, getLocale } = useLanguage();
  const t = useT();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [ttsActive, setTtsActive] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [, setLocation] = useLocation();

  const { data: user } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), enabled: !!token }
  });

  const { data: conversations } = useListGeminiConversations({
    query: { queryKey: getListGeminiConversationsQueryKey(), enabled: !!token }
  });

  const createConv = useCreateGeminiConversation();
  const [activeConvId, setActiveConvId] = useState<number | null>(null);

  useEffect(() => {
    if (conversations && conversations.length > 0) {
      setActiveConvId(conversations[0].id);
    } else if (conversations?.length === 0 && !createConv.isPending) {
      createConv.mutate({ data: { title: "New Conversation", language } }, {
        onSuccess: (res) => setActiveConvId(res.id)
      });
    }
  }, [conversations]);

  const convId = activeConvId ?? 0;
  const { data: history } = useListGeminiMessages(convId, {
    query: { queryKey: getListGeminiMessagesQueryKey(convId), enabled: !!activeConvId }
  });

  useEffect(() => {
    if (history) {
      setMessages(history.map(m => ({ role: m.role, content: m.content })));
    }
  }, [history]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !activeConvId || isStreaming) return;
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setInput("");
    setIsStreaming(true);
    setMessages(prev => [...prev, { role: "model", content: "" }]);

    try {
      const response = await fetch(`/api/gemini/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: text, language })
      });

      if (!response.body) throw new Error("No body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            if (dataStr) {
              try {
                const data = JSON.parse(dataStr);
                if (data.done) break;
                if (data.content) {
                  fullResponse += data.content;
                  setMessages(prev => {
                    const last = prev[prev.length - 1];
                    return [...prev.slice(0, -1), { ...last, content: last.content + data.content }];
                  });
                }
              } catch {}
            }
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleQuickAction = (action: typeof quickActions[0]) => {
    if (action.tel) { window.open(`tel:${action.tel}`, "_self"); return; }
    if (action.path && !action.msg) { setLocation(action.path); return; }
    if (action.msg) sendMessage(action.msg);
    if (action.path && action.msg) setTimeout(() => setLocation(action.path!), 100);
  };

  const toggleTTS = (text: string) => {
    if (ttsActive) { stopSpeaking(); setTtsActive(false); }
    else { speak(text, getLocale()); setTtsActive(true); }
  };

  return (
    <div className="flex flex-col h-full bg-background rounded-3xl overflow-hidden shadow-sm border border-border">
      <div className="bg-primary p-4 text-primary-foreground">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Bot className="w-6 h-6" />
            V Mitra AI
          </h2>
          {user && <p className="text-sm opacity-90 font-medium">🙏 {user.fullName}</p>}
        </div>
        <div className="flex items-center gap-2 mt-2 bg-white/20 rounded-xl px-3 py-1.5">
          <Phone className="w-4 h-4" />
          <span className="text-sm font-bold">{t("nationalHelpline")}: 1950</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {!history && <Skeleton className="w-full h-24 rounded-2xl" />}

        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="bg-muted/40 rounded-2xl p-4 border border-border/50">
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-base leading-relaxed">{t("namaste")}</p>
                  <Button
                    variant="ghost" size="sm"
                    className="mt-2 text-primary hover:bg-primary/10 h-8 px-3 rounded-full"
                    onClick={() => toggleTTS(t("namaste"))}
                  >
                    {ttsActive ? <VolumeX className="w-4 h-4 mr-1" /> : <Volume2 className="w-4 h-4 mr-1" />}
                    {ttsActive ? t("stop") : t("listen")}
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.key}
                    onClick={() => handleQuickAction(action)}
                    className={`${action.color} rounded-2xl p-3 flex flex-col items-center gap-2 active:scale-95 transition-transform shadow-sm border border-white/50`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-xs font-semibold text-center leading-tight">{t(action.key)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`flex gap-2 max-w-[88%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-primary text-white" : "bg-secondary text-white"}`}>
                {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`p-3 rounded-2xl ${msg.role === "user" ? "bg-primary text-white rounded-tr-sm" : "bg-muted rounded-tl-sm shadow-sm"}`}>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
                {msg.role === "model" && msg.content && (
                  <Button
                    variant="ghost" size="sm"
                    className="mt-1 h-7 px-2 text-xs rounded-full opacity-70 hover:opacity-100"
                    onClick={() => speak(msg.content, getLocale())}
                  >
                    <Volume2 className="w-3 h-3 mr-1" /> {t("listen")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}

        {isStreaming && (
          <div className="flex justify-start">
            <div className="bg-muted p-4 rounded-2xl rounded-tl-sm flex gap-1 items-center shadow-sm">
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce [animation-delay:0.1s]" />
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce [animation-delay:0.2s]" />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-background border-t">
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(input); }} className="flex gap-2">
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={t("typeQuestion")}
            className="flex-1 rounded-full h-12 bg-muted border-none focus-visible:ring-primary"
            disabled={isStreaming}
          />
          <MicButton onTranscript={(text) => { setInput(text); sendMessage(text); }} disabled={isStreaming} />
          <Button type="submit" size="icon" className="w-12 h-12 rounded-full shrink-0" disabled={isStreaming || !input.trim()}>
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
