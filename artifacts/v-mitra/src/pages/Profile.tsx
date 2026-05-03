import { useState, useRef } from "react";
import { useGetProfile, getGetProfileQueryKey, useLogout, useUpdateProfile } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { useLanguage } from "@/lib/language";
import { speak } from "@/lib/tts";
import {
  User, LogOut, CheckCircle2, AlertTriangle, ShieldCheck, Mail, Phone, MapPin,
  Pencil, Save, Camera, Volume2, X
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const stateHelplines: Record<string, { name: string; number: string }[]> = {
  "Andhra Pradesh": [{ name: "State Election Commission", number: "040-23390830" }],
  "Maharashtra": [{ name: "State Election Commission", number: "022-22026765" }],
  "Karnataka": [{ name: "State Election Commission", number: "080-22258333" }],
  "Tamil Nadu": [{ name: "State Election Commission", number: "044-28520283" }],
  "Telangana": [{ name: "State Election Commission", number: "040-23392626" }],
  "Kerala": [{ name: "State Election Commission", number: "0471-2321030" }],
  "Uttar Pradesh": [{ name: "State Election Commission", number: "0522-2239167" }],
  "Bihar": [{ name: "State Election Commission", number: "0612-2215367" }],
  "West Bengal": [{ name: "State Election Commission", number: "033-22143021" }],
  "Rajasthan": [{ name: "State Election Commission", number: "0141-2227850" }],
  "Gujarat": [{ name: "State Election Commission", number: "079-23222802" }],
  "Madhya Pradesh": [{ name: "State Election Commission", number: "0755-2551024" }],
  "Delhi": [{ name: "State Election Commission", number: "011-23379169" }],
  "Punjab": [{ name: "State Election Commission", number: "0172-2740767" }],
  "Haryana": [{ name: "State Election Commission", number: "0172-2549867" }],
};

export default function Profile() {
  const { token, logout: clearAuth } = useAuth();
  const [, setLocation] = useLocation();
  const t = useT();
  const { getLocale } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const logoutMut = useLogout();
  const updateMut = useUpdateProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", age: "", phone: "", address: "" });

  const { data: user, isLoading } = useGetProfile({
    query: { queryKey: getGetProfileQueryKey(), enabled: !!token }
  });

  const handleEdit = () => {
    if (user) {
      setForm({ fullName: user.fullName, age: String(user.age || ""), phone: user.phone, address: user.address || "" });
    }
    setEditing(true);
  };

  const handleSave = () => {
    updateMut.mutate({ data: { fullName: form.fullName, age: form.age ? parseInt(form.age) : undefined, phone: form.phone, address: form.address } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
        setEditing(false);
        toast({ title: t("saveProfile") });
      },
      onError: () => toast({ title: "Failed to save", variant: "destructive" }),
    });
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAvatarUrl(url);
    }
  };

  const handleLogout = () => {
    logoutMut.mutate(undefined, {
      onSettled: () => { clearAuth(); setLocation("/"); }
    });
  };

  const handleListenProfile = () => {
    if (!user) return;
    const text = `Your name is ${user.fullName}. Phone: ${user.phone}. Address: ${user.address || "not provided"}. App User ID: ${user.appUserId}. Voter ID Status: ${user.voterIdStatus === "active" ? "verified and active" : "not yet applied"}.`;
    speak(text, getLocale());
  };

  if (isLoading) return <div className="p-4 space-y-4"><Skeleton className="h-40 w-full rounded-2xl" /><Skeleton className="h-32 w-full rounded-2xl" /></div>;
  if (!user) return null;

  const isVoterActive = user.voterIdStatus === "active";
  const userState = user.address?.split(",").pop()?.trim() || "";
  const stateLines = stateHelplines[userState] || [];

  return (
    <div className="flex flex-col h-full space-y-4 pb-2">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <User className="w-6 h-6" />
          {t("myProfile")}
        </h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 w-9 h-9 rounded-full" onClick={handleListenProfile}>
            <Volume2 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-primary-foreground hover:bg-primary/20 rounded-full px-3">
            <LogOut className="w-4 h-4 mr-1" /> {t("logout")}
          </Button>
        </div>
      </div>

      {/* Avatar + Name */}
      <Card className="rounded-2xl p-5 border shadow-sm flex flex-col items-center text-center gap-3">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-primary/10 border-4 border-background shadow-md flex items-center justify-center overflow-hidden">
            {avatarUrl
              ? <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              : <User className="w-12 h-12 text-primary" />
            }
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-0 right-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-md border-2 border-background"
          >
            <Camera className="w-4 h-4 text-white" />
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>
        {editing ? (
          <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
            className="text-center font-bold text-xl rounded-xl" placeholder={t("fullName")} />
        ) : (
          <h3 className="text-2xl font-bold">{user.fullName}</h3>
        )}
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-sm">
          <span className="text-muted-foreground mr-2">{t("appUserId")}:</span>
          <span className="font-mono font-bold text-primary">{user.appUserId}</span>
        </div>
      </Card>

      {/* Voter ID Status */}
      <Card className={`rounded-2xl p-5 border shadow-sm ${isVoterActive ? "bg-secondary/10 border-secondary/30" : "bg-destructive/10 border-destructive/30"}`}>
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-full shrink-0 ${isVoterActive ? "bg-secondary text-white" : "bg-destructive text-white"}`}>
            {isVoterActive ? <ShieldCheck className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-bold">{t("voterIdStatus")}</h4>
            <p className="text-sm mt-0.5">{isVoterActive ? t("verified") : t("notApplied")}</p>
            {user.voterIdNumber && (
              <p className="text-xs mt-1 font-mono bg-background/60 px-2 py-0.5 rounded inline-block">{user.voterIdNumber}</p>
            )}
          </div>
        </div>
      </Card>

      {/* Profile Details */}
      <Card className="rounded-2xl p-5 border shadow-sm space-y-4">
        {[
          { key: "email", icon: Mail, value: user.email, editable: false },
          { key: "phone", icon: Phone, value: editing ? form.phone : user.phone, editable: true, field: "phone" as const },
          { key: "age", icon: User, value: editing ? form.age : (user.age ? String(user.age) : ""), editable: true, field: "age" as const },
          { key: "address", icon: MapPin, value: editing ? form.address : (user.address || ""), editable: true, field: "address" as const },
        ].map(({ key, icon: Icon, value, editable, field }) => (
          <div key={key} className="flex items-center gap-3">
            <Icon className="w-5 h-5 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-0.5">{t(key)}</p>
              {editing && editable && field ? (
                <Input value={form[field] as string} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                  className="h-9 rounded-xl text-sm" placeholder={t(key)} />
              ) : (
                <p className="font-medium text-sm">{value || <span className="text-muted-foreground italic text-xs">Not provided</span>}</p>
              )}
            </div>
            {!editing && value && <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />}
          </div>
        ))}

        <div className="flex gap-2 pt-2">
          {editing ? (
            <>
              <Button className="flex-1 rounded-xl h-11" onClick={handleSave} disabled={updateMut.isPending}>
                <Save className="w-4 h-4 mr-2" /> {t("saveProfile")}
              </Button>
              <Button variant="outline" className="rounded-xl h-11 px-4" onClick={() => setEditing(false)}>
                <X className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button variant="outline" className="flex-1 rounded-xl h-11 border-primary/30 text-primary" onClick={handleEdit}>
              <Pencil className="w-4 h-4 mr-2" /> {t("editProfile")}
            </Button>
          )}
        </div>
      </Card>

      {/* Election Office Call Feature */}
      <Card className="rounded-2xl p-4 border shadow-sm bg-orange-50 border-orange-200">
        <h4 className="font-bold text-orange-800 flex items-center gap-2 mb-3">
          <Phone className="w-5 h-5" />
          {t("callOffice")}
        </h4>
        <div className="space-y-2">
          <a href="tel:1950" className="flex items-center justify-between bg-white rounded-xl p-3 border border-orange-100 shadow-sm active:scale-[0.98] transition-transform">
            <div>
              <p className="font-bold text-sm">{t("nationalHelpline")}</p>
              <p className="text-lg font-mono font-extrabold text-primary">1950</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <Phone className="w-5 h-5 text-white" />
            </div>
          </a>

          {stateLines.map((line, i) => (
            <a key={i} href={`tel:${line.number}`} className="flex items-center justify-between bg-white rounded-xl p-3 border border-orange-100 shadow-sm active:scale-[0.98] transition-transform">
              <div>
                <p className="font-bold text-sm">{line.name}</p>
                <p className="text-base font-mono font-bold text-secondary">{line.number}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Phone className="w-5 h-5 text-white" />
              </div>
            </a>
          ))}
        </div>
        <div className="mt-3 bg-destructive/10 border border-destructive/20 rounded-xl p-3 flex gap-2 items-start">
          <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <p className="text-xs text-destructive font-medium">{t("reportActivity")}</p>
        </div>
      </Card>
    </div>
  );
}
