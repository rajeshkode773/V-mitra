import { useState } from "react";
import { useListApplications, getListApplicationsQueryKey, useCreateApplication } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { FileText, PlusCircle, CheckCircle2, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Applications() {
  const { token } = useAuth();
  const { toast } = useToast();

  const { data: apps, isLoading, refetch } = useListApplications(undefined, {
    query: { queryKey: getListApplicationsQueryKey(), enabled: !!token }
  });

  const createMut = useCreateApplication();

  const handleCreate = (type: string) => {
    createMut.mutate({ data: { type, data: {} } }, {
      onSuccess: () => {
        toast({ title: "Application Draft Created" });
        refetch();
      }
    });
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <FileText className="w-6 h-6" />
          Apply
        </h2>
        <p className="text-sm opacity-90 mt-1">Voter ID & Complaints</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4 flex flex-col items-center justify-center text-center rounded-2xl cursor-pointer hover:bg-muted border shadow-sm transition-colors" onClick={() => handleCreate('voter_id')}>
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-3">
            <PlusCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm">New Voter ID</h3>
        </Card>
        <Card className="p-4 flex flex-col items-center justify-center text-center rounded-2xl cursor-pointer hover:bg-muted border shadow-sm transition-colors" onClick={() => handleCreate('complaint')}>
          <div className="w-12 h-12 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-3">
            <PlusCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm">File Complaint</h3>
        </Card>
      </div>

      <div className="mt-4">
        <h3 className="font-bold text-lg mb-3 px-1">My Applications</h3>
        <div className="space-y-3">
          {isLoading && [1,2].map(i => <Skeleton key={i} className="w-full h-24 rounded-2xl" />)}
          
          {apps?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No applications yet</p>
            </div>
          )}

          {apps?.map((app) => (
            <Card key={app.id} className="rounded-2xl p-4 border shadow-sm flex items-center gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${app.status === 'approved' ? 'bg-secondary/10 text-secondary' : 'bg-muted text-muted-foreground'}`}>
                {app.status === 'approved' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <h4 className="font-bold capitalize">{app.type.replace('_', ' ')}</h4>
                <p className="text-sm text-muted-foreground mt-1 capitalize">Status: {app.status}</p>
              </div>
              <Button variant="outline" size="sm" className="rounded-xl">View</Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
