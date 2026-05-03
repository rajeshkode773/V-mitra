import { useState } from "react";
import { useListCandidates, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Users, Search, Sparkles, Volume2, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { speak, stopSpeaking } from "@/lib/tts";
import ReactMarkdown from "react-markdown";

const indianStates = [
  "All", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi",
];

export default function Candidates() {
  const { token } = useAuth();
  const { language, getLocale } = useLanguage();
  const t = useT();
  const [search, setSearch] = useState("");
  const [selectedState, setSelectedState] = useState("All");
  const [explaining, setExplaining] = useState<number | null>(null);
  const [explanation, setExplanation] = useState<Record<number, string>>({});
  const [loadingExplain, setLoadingExplain] = useState<number | null>(null);

  const { data: candidates, isLoading } = useListCandidates(undefined, {
    query: { queryKey: getListCandidatesQueryKey(), enabled: !!token }
  });

  const filtered = candidates?.filter(c => {
    const matchesSearch = !search || 
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.party.toLowerCase().includes(search.toLowerCase()) ||
      c.constituency.toLowerCase().includes(search.toLowerCase());
    const matchesState = selectedState === "All" || c.state === selectedState;
    return matchesSearch && matchesState;
  });

  type Candidate = NonNullable<typeof candidates>[number];
  const handleExplain = async (candId: number, cand: Candidate) => {
    if (explaining === candId) {
      setExplaining(null);
      stopSpeaking();
      return;
    }
    if (explanation[candId]) {
      setExplaining(candId);
      speak(explanation[candId], getLocale());
      return;
    }
    setLoadingExplain(candId);
    try {
      const response = await fetch(`/api/gemini/conversations/1/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          content: `Explain ${cand.party} party and candidate ${cand.name} simply in 2-3 sentences for an illiterate voter. Their symbol is ${cand.symbol}. Keep it neutral and factual.`,
          language,
        }),
      });
      if (!response.body) throw new Error();
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) text += data.content;
            } catch {}
          }
        }
      }
      setExplanation(prev => ({ ...prev, [candId]: text }));
      setExplaining(candId);
      speak(text, getLocale());
    } catch {}
    finally { setLoadingExplain(null); }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6" />
          {t("leaders")}
        </h2>
        <div className="mt-3 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("searchState")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-background text-foreground border-none pl-9 h-10 rounded-xl"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {indianStates.map(state => (
          <button
            key={state}
            onClick={() => setSelectedState(state)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              selectedState === state
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:bg-muted"
            }`}
          >
            {state}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading && [1,2,3].map(i => <Skeleton key={i} className="w-full h-32 rounded-2xl" />)}

        {!isLoading && filtered?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No leaders found</p>
          </div>
        )}

        {filtered?.map((cand) => (
          <Card key={cand.id} className="rounded-2xl overflow-hidden border shadow-sm">
            <div className="p-4 flex gap-4 items-center">
              <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center text-3xl shrink-0 border shadow-inner">
                {cand.symbol}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg truncate">{cand.name}</h3>
                <p className="text-sm font-semibold text-primary truncate">{cand.party}</p>
                <p className="text-xs text-muted-foreground mt-1 truncate">{cand.constituency}, {cand.state}</p>
              </div>
              <Button
                variant={explaining === cand.id ? "destructive" : "secondary"}
                size="sm"
                className="rounded-full shadow-sm shrink-0"
                disabled={loadingExplain === cand.id}
                onClick={() => handleExplain(cand.id, cand)}
              >
                {loadingExplain === cand.id ? (
                  <span className="text-xs">...</span>
                ) : explaining === cand.id ? (
                  <><X className="w-3 h-3 mr-1" /><span className="text-xs">{t("stop")}</span></>
                ) : (
                  <><Sparkles className="w-3 h-3 mr-1" /><span className="text-xs">{t("explainParty")}</span></>
                )}
              </Button>
            </div>

            {explaining === cand.id && explanation[cand.id] && (
              <div className="mx-4 mb-4 bg-muted/60 rounded-xl p-3 border border-border/50">
                <div className="flex items-start gap-2">
                  <Volume2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                    <ReactMarkdown>{explanation[cand.id]}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
