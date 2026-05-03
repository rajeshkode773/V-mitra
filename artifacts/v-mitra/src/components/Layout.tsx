import { Link, useLocation } from "wouter";
import { Home, Map as MapIcon, BookOpen, Bell, Users, User, PhoneCall, HelpCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { LanguageSelector } from "./LanguageSelector";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { token } = useAuth();

  if (!token) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const navItems = [
    { href: "/home", icon: Home, label: "Home" },
    { href: "/map", icon: MapIcon, label: "Map" },
    { href: "/guide", icon: BookOpen, label: "Guide" },
    { href: "/notifications", icon: Bell, label: "Alerts" },
    { href: "/candidates", icon: Users, label: "Leaders" },
    { href: "/applications", icon: BookOpen, label: "Apply" },
    { href: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <div className="min-h-[100dvh] bg-background pb-20 font-sans text-foreground flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="V Mitra Logo" className="w-8 h-8" />
          <h1 className="text-xl font-bold text-primary tracking-tight">V Mitra</h1>
        </div>
        <LanguageSelector />
      </header>

      <main className="flex-1 w-full max-w-md mx-auto p-4 flex flex-col gap-4">
        {children}
      </main>

      <nav className="fixed bottom-0 w-full bg-card border-t border-border shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50 px-2 py-2 flex justify-around items-center overflow-x-auto gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center justify-center p-2 rounded-xl min-w-[64px] transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}>
              <Icon className={`w-6 h-6 ${isActive ? 'fill-primary/20 stroke-primary' : ''}`} />
              <span className={`text-[10px] mt-1 font-medium ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <Button
        size="icon"
        className="fixed bottom-24 right-4 w-14 h-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 hover:scale-105 transition-transform"
        onClick={() => window.location.href = '/home'}
      >
        <HelpCircle className="w-8 h-8 text-primary-foreground" />
      </Button>
    </div>
  );
}
