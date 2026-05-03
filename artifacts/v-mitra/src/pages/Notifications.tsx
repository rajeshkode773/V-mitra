import { useState } from "react";
import { useListNotifications, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { useT } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/tts";
import { Bell, Play, Square, CheckCircle, AlertCircle, Info, Bookmark, BookmarkCheck, Sparkles, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Notifications() {
  const { token } = useAuth();
  const { getLocale, language } = useLanguage();
  const t = useT();
  const { toast } = useToast();
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [bookmarked, setBookmarked] = useState<Set<number>>(new Set());
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  const [generating, setGenerating] = useState(false);

  const { data: notifications, isLoading, refetch } = useListNotifications({
    query: { queryKey: getListNotificationsQueryKey(), enabled: !!token }
  });

  const handlePlay = (id: number, text: string) => {
    if (playingId === id) {
      stopSpeaking();
      setPlayingId(null);
    } else {
      speak(text, getLocale());
      setPlayingId(id);
    }
  };

  const handleMarkRead = async (id: number) => {
    setReadIds(prev => new Set([...prev, id]));
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      refetch();
    } catch {}
  };

  const handleBookmark = (id: number) => {
    setBookmarked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await fetch("/api/notifications/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ language }),
      });
      await refetch();
      toast({ title: "Smart alerts generated!" });
    } catch {
      toast({ title: "Failed to generate alerts", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "alert": return <AlertCircle className="w-5 h-5 text-destructive" />;
      case "success": return <CheckCircle className="w-5 h-5 text-secondary" />;
      default: return <Info className="w-5 h-5 text-primary" />;
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Bell className="w-6 h-6" />
            {t("alerts")}
          </h2>
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full h-8 px-3 text-xs font-semibold bg-white/20 text-white hover:bg-white/30 border-0"
            onClick={handleGenerate}
            disabled={generating}
          >
            {generating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
            {t("generateAlerts")}
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {isLoading && [1, 2, 3].map(i => <Skeleton key={i} className="w-full h-24 rounded-2xl" />)}

        {!isLoading && notifications?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>{t("noAlerts")}</p>
          </div>
        )}

        {notifications?.map((notif) => {
          const isRead = notif.isRead || readIds.has(notif.id);
          const isBookmarked = bookmarked.has(notif.id);
          return (
            <Card
              key={notif.id}
              className={`rounded-2xl overflow-hidden border transition-colors ${
                isRead ? "bg-card" : "bg-primary/5 border-primary/20"
              }`}
            >
              <div className="p-4">
                <div className="flex gap-3">
                  <div className="shrink-0 mt-0.5">{getIcon(notif.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-base leading-snug">{notif.message}</p>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 mt-3 justify-end">
                  {!isRead && (
                    <Button size="sm" variant="outline" className="h-8 rounded-full text-xs px-3"
                      onClick={() => handleMarkRead(notif.id)}>
                      <CheckCircle className="w-3 h-3 mr-1" /> {t("markRead")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className={`h-8 rounded-full text-xs px-3 ${isBookmarked ? "text-primary" : "text-muted-foreground"}`}
                    onClick={() => handleBookmark(notif.id)}
                  >
                    {isBookmarked
                      ? <><BookmarkCheck className="w-3 h-3 mr-1" />{t("bookmarked")}</>
                      : <><Bookmark className="w-3 h-3 mr-1" />{t("bookmark")}</>
                    }
                  </Button>
                  <Button
                    size="icon"
                    variant={playingId === notif.id ? "destructive" : "secondary"}
                    className="rounded-full w-8 h-8 shadow-sm shrink-0"
                    onClick={() => handlePlay(notif.id, notif.message)}
                  >
                    {playingId === notif.id ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
