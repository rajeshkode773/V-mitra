import { useListNotifications, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { speak, stopSpeaking } from "@/lib/tts";
import { Bell, Play, Square, CheckCircle, AlertCircle, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

export default function Notifications() {
  const { token } = useAuth();
  const { getLocale } = useLanguage();
  const [playingId, setPlayingId] = useState<number | null>(null);

  const { data: notifications, isLoading } = useListNotifications({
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

  const getIcon = (type: string) => {
    switch (type) {
      case 'alert': return <AlertCircle className="w-5 h-5 text-destructive" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-secondary" />;
      default: return <Info className="w-5 h-5 text-primary" />;
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Bell className="w-6 h-6" />
          Alerts
        </h2>
      </div>

      <div className="space-y-3">
        {isLoading && [1,2,3].map(i => <Skeleton key={i} className="w-full h-24 rounded-2xl" />)}
        
        {notifications?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No new alerts</p>
          </div>
        )}

        {notifications?.map((notif) => (
          <Card key={notif.id} className={`rounded-2xl overflow-hidden border ${notif.isRead ? 'bg-card' : 'bg-primary/5 border-primary/20'}`}>
            <div className="p-4 flex gap-4">
              <div className="shrink-0 mt-1">
                {getIcon(notif.type)}
              </div>
              <div className="flex-1">
                <p className="text-base leading-snug">{notif.message}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {new Date(notif.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="shrink-0">
                <Button
                  size="icon"
                  variant={playingId === notif.id ? "destructive" : "secondary"}
                  className="rounded-full w-10 h-10 shadow-sm"
                  onClick={() => handlePlay(notif.id, notif.message)}
                >
                  {playingId === notif.id ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4 ml-1" />}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
