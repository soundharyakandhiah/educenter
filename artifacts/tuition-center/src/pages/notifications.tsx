import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useListNotifications, useCreateNotification, useMarkNotificationRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Bell, Info, AlertTriangle, CheckCircle, AlertCircle, Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { formatDistanceToNow } from "date-fns";

interface NotifForm { title: string; message: string; type: string; }

const typeConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  info: { icon: Info, color: "text-blue-600", bg: "bg-blue-100" },
  warning: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-100" },
  success: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
  alert: { icon: AlertCircle, color: "text-red-600", bg: "bg-red-100" },
};

export default function NotificationsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const { data: notifications, isLoading } = useListNotifications();
  const createNotif = useCreateNotification();
  const markRead = useMarkNotificationRead();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { register, handleSubmit, reset, setValue } = useForm<NotifForm>();

  const onSubmit = (data: NotifForm) => {
    createNotif.mutate({ data: { ...data, type: data.type as "info" | "warning" | "success" | "alert" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
        toast({ title: "Notification sent" });
        setShowCreate(false);
        reset();
      },
      onError: () => toast({ title: "Failed to send", variant: "destructive" }),
    });
  };

  const handleMarkRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  const unread = notifications?.filter(n => !n.isRead).length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {unread > 0 ? `${unread} unread notification${unread !== 1 ? "s" : ""}` : "All caught up"}
            </p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2"><Plus className="w-4 h-4" /> Send Notification</Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="space-y-2">
            {(notifications ?? []).map(n => {
              const cfg = typeConfig[n.type] ?? typeConfig.info;
              const Icon = cfg.icon;
              return (
                <Card key={n.id} data-testid={`card-notification-${n.id}`}
                  className={`border shadow-sm transition-all ${n.isRead ? "border-card-border opacity-70" : "border-card-border bg-white shadow-sm ring-1 ring-primary/10"}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                        <Icon className={`w-4 h-4 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className={`text-sm font-semibold ${n.isRead ? "text-muted-foreground" : "text-foreground"}`}>{n.title}</p>
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground">{n.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      {!n.isRead && (
                        <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n.id)} className="h-7 text-xs gap-1 flex-shrink-0">
                          <Check className="w-3.5 h-3.5" /> Mark read
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {notifications?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No notifications</p>
              </div>
            )}
          </div>
        )}

        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Send Notification</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input {...register("title", { required: true })} placeholder="Notification title" />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select onValueChange={v => setValue("type", v)}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                    <SelectItem value="alert">Alert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Message</Label>
                <Textarea {...register("message", { required: true })} placeholder="Notification message..." rows={3} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createNotif.isPending}>
                  {createNotif.isPending ? "Sending..." : "Send"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
