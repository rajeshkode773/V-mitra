import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { useT } from "@/lib/i18n";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, User, Send, CheckCircle2, ClipboardList, AlertTriangle, MapPin, ArrowLeft, Volume2 } from "lucide-react";
import { speak } from "@/lib/tts";
import { MicButton } from "@/components/MicButton";
import ReactMarkdown from "react-markdown";
import { useToast } from "@/hooks/use-toast";

const intents = [
  { id: "voter_id", icon: ClipboardList, color: "bg-blue-100 text-blue-700 border-blue-200", labelKey: "applyVoterId" },
  { id: "complaint", icon: AlertTriangle, color: "bg-red-100 text-red-700 border-red-200", labelKey: "fileComplaint" },
  { id: "booth", icon: MapPin, color: "bg-green-100 text-green-700 border-green-200", labelKey: "findBoothTitle" },
];

type Message = { role: "user" | "agent"; content: string };

export default function Applications() {
  const { token } = useAuth();
  const { language, getLocale } = useLanguage();
  const t = useT();
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: user } = useGetMe({
    query: { queryKey: getGetMeQueryKey(), enabled: !!token }
  });

  const [intent, setIntent] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendToAgent = async (text: string) => {
    if (!text.trim() || isStreaming) return;
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setInput("");
    setIsStreaming(true);
    setMessages(prev => [...prev, { role: "agent", content: "" }]);

    try {
      const response = await fetch("/api/chat/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: text, language }),
      });

      if (!response.body) throw new Error("No body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) break;
              if (data.content) {
                setMessages(prev => {
                  const last = prev[prev.length - 1];
                  return [...prev.slice(0, -1), { ...last, content: last.content + data.content }];
                });
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages(prev => [...prev.slice(0, -1), { role: "agent", content: "Sorry, something went wrong. Please try again." }]);
    } finally {
      setIsStreaming(false);
    }
  };

  const startFlow = (selectedIntent: string) => {
    setIntent(selectedIntent);
    setMessages([]);
    setSubmitted(false);

    const userProfile = user
      ? `User profile: Name=${user.fullName}, Phone=${user.phone}, Address=${user.address || "unknown"}, Age=${user.age || "unknown"}`
      : "";

    const firstMsg =
      selectedIntent === "voter_id" ? `I want to apply for voter ID. ${userProfile}`
      : selectedIntent === "complaint" ? `I want to file an election complaint. ${userProfile}`
      : `I want to find my polling booth. ${userProfile}`;

    setTimeout(() => sendToAgent(firstMsg), 100);
  };

  const handleSubmitApplication = async () => {
    if (!intent) return;
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type: intent, details: messages.map(m => `${m.role}: ${m.content}`).join("\n"), status: "pending" }),
      });
      if (res.ok) { setSubmitted(true); toast({ title: t("success") }); }
    } catch {
      toast({ title: "Failed to submit", variant: "destructive" });
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 p-8 text-center">
        <div className="w-24 h-24 rounded-full bg-secondary/20 flex items-center justify-center">
          <CheckCircle2 className="w-14 h-14 text-secondary" />
        </div>
        <h2 className="text-2xl font-bold">{t("success")}</h2>
        <p className="text-muted-foreground">Your request has been recorded and will be processed by the election office.</p>
        <Button className="rounded-full px-8" onClick={() => { setIntent(null); setMessages([]); setSubmitted(false); }}>
          <ArrowLeft className="w-4 h-4 mr-2" /> {t("back")}
        </Button>
      </div>
    );
  }

  if (!intent) {
    return (
      <div className="flex flex-col h-full space-y-4">
        <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ClipboardList className="w-6 h-6" />
            {t("stepByStep")}
          </h2>
          <p className="text-sm opacity-90 mt-1">{t("selectIntent")}</p>
        </div>
        <div className="space-y-3 pt-2">
          {intents.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => startFlow(item.id)}
                className={`w-full ${item.color} border-2 rounded-2xl p-5 flex items-center gap-4 active:scale-[0.98] transition-transform text-left shadow-sm`}>
                <div className="w-12 h-12 rounded-full bg-white/60 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-lg">{t(item.labelKey)}</p>
                  <p className="text-sm opacity-70">AI-guided step-by-step</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const activeIntent = intents.find(i => i.id === intent);

  return (
    <div className="flex flex-col h-full bg-background rounded-3xl overflow-hidden border border-border shadow-sm">
      <div className="bg-primary p-4 text-primary-foreground flex items-center gap-3">
        <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-white hover:bg-white/20"
          onClick={() => { setIntent(null); setMessages([]); }}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="font-bold text-lg">{activeIntent ? t(activeIntent.labelKey) : ""}</h2>
          <p className="text-xs opacity-80">{t("stepByStep")}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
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
                {msg.role === "agent" && msg.content && (
                  <Button variant="ghost" size="sm" className="mt-1 h-7 px-2 text-xs rounded-full opacity-60 hover:opacity-100"
                    onClick={() => speak(msg.content, getLocale())}>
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

      {messages.length >= 4 && !isStreaming && (
        <div className="px-4 pb-2 flex gap-2">
          <Button className="flex-1 rounded-xl bg-secondary text-white hover:bg-secondary/90 h-11" onClick={handleSubmitApplication}>
            <CheckCircle2 className="w-4 h-4 mr-2" /> {t("confirm")}
          </Button>
          <Button variant="outline" className="flex-1 rounded-xl h-11" onClick={() => { setIntent(null); setMessages([]); }}>
            <ArrowLeft className="w-4 h-4 mr-2" /> {t("edit")}
          </Button>
        </div>
      )}

      <div className="p-4 bg-background border-t">
        <form onSubmit={(e) => { e.preventDefault(); sendToAgent(input); }} className="flex gap-2">
          <Input value={input} onChange={e => setInput(e.target.value)}
            placeholder={t("typeQuestion")}
            className="flex-1 rounded-full h-12 bg-muted border-none focus-visible:ring-primary"
            disabled={isStreaming} />
          <MicButton onTranscript={(text) => { setInput(text); sendToAgent(text); }} disabled={isStreaming} />
          <Button type="submit" size="icon" className="w-12 h-12 rounded-full shrink-0" disabled={isStreaming || !input.trim()}>
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
