import { Link, useLocation } from "wouter";
import { Home, Map as MapIcon, BookOpen, Bell, Users, User, ClipboardList } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { LanguageSelector } from "./LanguageSelector";
import { useT } from "@/lib/i18n";
import { useListNotifications, getListNotificationsQueryKey } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { token } = useAuth();
  const t = useT();

  const { data: notifications } = useListNotifications({
    query: { queryKey: getListNotificationsQueryKey(), enabled: !!token }
  });
  const unreadCount = notifications?.filter(n => !n.isRead).length ?? 0;

  if (!token) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const navItems = [
    { href: "/home", icon: Home, labelKey: "home" },
    { href: "/map", icon: MapIcon, labelKey: "map" },
    { href: "/guide", icon: BookOpen, labelKey: "guide" },
    { href: "/notifications", icon: Bell, labelKey: "alerts", badge: unreadCount },
    { href: "/candidates", icon: Users, labelKey: "leaders" },
    { href: "/applications", icon: ClipboardList, labelKey: "apply" },
    { href: "/profile", icon: User, labelKey: "profile" },
  ];

  return (
    <div className="min-h-[100dvh] bg-background pb-20 font-sans text-foreground flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center shadow-sm">
            <span className="text-white font-extrabold text-xs">VM</span>
          </div>
          <h1 className="text-xl font-bold text-primary tracking-tight">V Mitra</h1>
        </div>
        <LanguageSelector />
      </header>

      <main className="flex-1 w-full max-w-md mx-auto p-4 flex flex-col gap-4">
        {children}
      </main>

      <nav className="fixed bottom-0 w-full bg-card border-t border-border shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50 px-1 py-1.5 flex justify-around items-center overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center p-1.5 rounded-xl min-w-[44px] transition-all relative ${
                isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? "stroke-primary" : ""}`} />
                {item.badge && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </div>
              <span className={`text-[9px] mt-0.5 font-medium leading-tight ${isActive ? "font-bold text-primary" : ""}`}>
                {t(item.labelKey)}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
