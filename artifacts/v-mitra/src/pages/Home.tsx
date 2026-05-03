import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { useGetMe, getGetMeQueryKey, useListGeminiConversations, useCreateGeminiConversation, useListGeminiMessages } from "@workspace/api-client-react";
import { MicButton } from "@/components/MicButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, PhoneCall, AlertTriangle, Play, Square } from "lucide-react";
import { speak, stopSpeaking } from "@/lib/tts";
import { Skeleton } from "@/components/ui/skeleton";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const { token } = useAuth();
  const { language, getLocale } = useLanguage();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { data: user } = useGetMe(undefined, {
    query: { queryKey: getGetMeQueryKey(), enabled: !!token }
  });

  const { data: conversations } = useListGeminiConversations({
    query: { enabled: !!token }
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
  }, [conversations, language]);

  const { data: history } = useListGeminiMessages(activeConvId!, {
    query: { enabled: !!activeConvId }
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
    
    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setIsStreaming(true);
    
    setMessages(prev => [...prev, { role: "model", content: "" }]);

    try {
      const response = await fetch(`/api/gemini/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: text, language })
      });

      if (!response.body) throw new Error("No body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr) {
              const data = JSON.parse(dataStr);
              if (data.done) {
                break;
              } else if (data.content) {
                setMessages(prev => {
                  const last = prev[prev.length - 1];
                  return [
                    ...prev.slice(0, -1),
                    { ...last, content: last.content + data.content }
                  ];
                });
              }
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

  const handlePlayTTS = (text: string) => {
    speak(text, getLocale());
  };

  return (
    <div className="flex flex-col h-full bg-background rounded-3xl overflow-hidden shadow-sm border border-border">
      <div className="bg-primary p-4 text-primary-foreground">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Bot className="w-6 h-6" />
          V Mitra Chat
        </h2>
        {user && <p className="text-sm opacity-90">Namaste, {user.fullName}</p>}
      </div>
      
      <div className="bg-card p-3 border-b flex gap-2 items-center text-sm">
        <PhoneCall className="w-4 h-4 text-secondary" />
        <span className="font-semibold text-secondary">National Helpline: 1950</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {!history && <Skeleton className="w-full h-24 rounded-2xl" />}
        
        {messages.length === 0 && history?.length === 0 && (
          <div className="text-center text-muted-foreground p-8 bg-muted/30 rounded-2xl">
            <Bot className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>I am your voter friend. How can I help you today?</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              <div className={`p-3 rounded-2xl relative group ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted text-foreground rounded-tl-sm shadow-sm'}`}>
                {msg.role === 'model' && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-background shadow-md border opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handlePlayTTS(msg.content)}
                  >
                    <Play className="w-4 h-4 text-primary" />
                  </Button>
                )}
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        ))}
        {isStreaming && (
          <div className="flex justify-start">
            <div className="bg-muted p-4 rounded-2xl rounded-tl-sm flex gap-1 items-center">
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce delay-100" />
              <div className="w-2 h-2 bg-secondary rounded-full animate-bounce delay-200" />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-background border-t">
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(input); }} className="flex gap-2">
          <Input 
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask me anything..." 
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
