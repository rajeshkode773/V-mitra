import { useState } from "react";
import { useListCandidates, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Search, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Candidates() {
  const { token } = useAuth();
  const [search, setSearch] = useState("");

  const { data: candidates, isLoading } = useListCandidates(undefined, {
    query: { queryKey: getListCandidatesQueryKey(), enabled: !!token }
  });

  const filtered = candidates?.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.party.toLowerCase().includes(search.toLowerCase()) ||
    c.constituency.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6" />
          Leaders
        </h2>
        <div className="mt-3 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search candidate, party, area..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-background text-foreground border-none pl-9 h-10 rounded-xl"
          />
        </div>
      </div>

      <div className="space-y-3">
        {isLoading && [1,2,3].map(i => <Skeleton key={i} className="w-full h-32 rounded-2xl" />)}
        
        {filtered?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No leaders found</p>
          </div>
        )}

        {filtered?.map((cand) => (
          <Card key={cand.id} className="rounded-2xl overflow-hidden border">
            <div className="p-4 flex gap-4 items-center">
              <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center text-3xl shrink-0 border shadow-inner">
                {cand.symbol}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg truncate">{cand.name}</h3>
                <p className="text-sm font-semibold text-primary truncate">{cand.party}</p>
                <p className="text-xs text-muted-foreground mt-1 truncate">{cand.constituency}, {cand.state}</p>
              </div>
              <Button variant="secondary" size="icon" className="rounded-full w-10 h-10 shrink-0 shadow-sm">
                <Sparkles className="w-4 h-4 text-primary" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
