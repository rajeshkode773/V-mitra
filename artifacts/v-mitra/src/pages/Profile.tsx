import { useGetProfile, getGetProfileQueryKey, useLogout } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { User, LogOut, CheckCircle2, AlertTriangle, ShieldCheck, Mail, Phone, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";

export default function Profile() {
  const { token, logout: clearAuth } = useAuth();
  const [, setLocation] = useLocation();
  const logoutMut = useLogout();

  const { data: user, isLoading } = useGetProfile(undefined, {
    query: { queryKey: getGetProfileQueryKey(), enabled: !!token }
  });

  const handleLogout = () => {
    logoutMut.mutate(undefined, {
      onSettled: () => {
        clearAuth();
        setLocation("/");
      }
    });
  };

  if (isLoading) return <div className="p-4 space-y-4"><Skeleton className="h-32 w-full rounded-2xl" /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  if (!user) return null;

  const isVoterActive = user.voterIdStatus === 'active';

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <User className="w-6 h-6" />
          My Profile
        </h2>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="text-primary-foreground hover:bg-primary/20">
          <LogOut className="w-4 h-4 mr-2" /> Logout
        </Button>
      </div>

      <Card className="rounded-2xl p-6 border shadow-sm flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full bg-primary/10 border-4 border-background shadow-md flex items-center justify-center mb-4">
          <User className="w-12 h-12 text-primary" />
        </div>
        <h3 className="text-2xl font-bold">{user.fullName}</h3>
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-muted mt-2 text-sm">
          <span className="text-muted-foreground mr-2">ID:</span>
          <span className="font-mono font-bold">{user.appUserId}</span>
        </div>
      </Card>

      <Card className={`rounded-2xl p-5 border shadow-sm ${isVoterActive ? 'bg-secondary/10 border-secondary/30' : 'bg-destructive/10 border-destructive/30'}`}>
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-full ${isVoterActive ? 'bg-secondary text-secondary-foreground' : 'bg-destructive text-destructive-foreground'}`}>
            {isVoterActive ? <ShieldCheck className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-bold text-lg">Voter ID Status</h4>
            <p className="text-sm font-medium mt-1">
              {isVoterActive ? "Verified and Active" : "Pending or Not Applied"}
            </p>
            {user.voterIdNumber && (
              <p className="text-sm mt-2 font-mono bg-background/50 px-2 py-1 rounded inline-block">
                {user.voterIdNumber}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="rounded-2xl p-5 border shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <Mail className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Email</p>
            <p className="font-medium">{user.email}</p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-secondary" />
        </div>
        
        <div className="flex items-center gap-3">
          <Phone className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Phone</p>
            <p className="font-medium">{user.phone}</p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-secondary" />
        </div>

        <div className="flex items-center gap-3">
          <MapPin className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Address</p>
            <p className="font-medium">{user.address || "Not provided"}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
