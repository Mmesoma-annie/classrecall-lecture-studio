import { Bell, BellOff, Check, CheckCheck, CircleAlert, Info, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { notificationActions, unlockNotificationAudio, useNotifications } from "@/lib/notifications";

export function NotificationBell() {
  const { items, sound } = useNotifications();
  const unread = items.filter((n) => !n.read).length;
  return <Popover>
    <PopoverTrigger asChild>
      <Button variant="ghost" size="icon" className="relative shrink-0" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} title="Notifications">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-record px-1 text-[10px] font-bold text-destructive-foreground" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" collisionPadding={8} className="w-96 max-w-[calc(100vw-1rem)] p-0" aria-label="Notifications panel">
      <div className="flex items-center justify-between gap-2 border-b p-4">
        <h2 className="font-semibold text-navy">Notifications</h2><span className="text-xs text-muted-foreground">{unread} unread</span>
      </div>
      <div className="flex flex-wrap gap-1 border-b px-2 py-1">
        <Button size="sm" variant="ghost" disabled={!unread} onClick={notificationActions.markAllRead}><CheckCheck /> Mark all as read</Button>
        <Button size="sm" variant="ghost" disabled={!items.length} onClick={notificationActions.clearAll}><Trash2 /> Clear all</Button>
      </div>
      <div className="max-h-[min(24rem,50dvh)] overflow-y-auto">
        {!items.length ? <div className="space-y-2 p-8 text-center"><BellOff className="mx-auto h-7 w-7 text-muted-foreground" /><p className="text-sm font-medium">No notifications yet</p><p className="text-xs text-muted-foreground">Your recording updates will appear here.</p></div> : items.map((n) => {
          const Icon = n.kind === "error" ? CircleAlert : n.kind === "success" ? Check : Info;
          return <div key={n.id} className={`flex min-w-0 items-start gap-3 border-b p-3 ${n.read ? "bg-popover" : "bg-secondary/40"}`}>
            <Icon className={`mt-1 h-4 w-4 shrink-0 ${n.kind === "error" ? "text-destructive" : "text-primary"}`} />
            <div className="min-w-0 flex-1 break-words"><p className="text-sm font-semibold">{n.title}{!n.read && <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-record" />}</p><p className="mt-1 text-xs text-muted-foreground">{n.message}</p><time dateTime={new Date(n.time).toISOString()} className="mt-2 block text-[11px] text-muted-foreground">{new Date(n.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</time></div>
            <div className="flex shrink-0 flex-col">
              {!n.read && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => notificationActions.markRead(n.id)} title="Mark as read" aria-label={`Mark ${n.title} as read`}><Check className="h-3.5 w-3.5" /></Button>}
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => notificationActions.clear(n.id)} title="Clear notification" aria-label={`Clear ${n.title} notification`}><X className="h-3.5 w-3.5" /></Button>
            </div>
          </div>;
        })}
      </div>
      <div className="flex items-center justify-between gap-3 p-4"><label htmlFor="notification-sound" className="text-sm">Notification sounds</label><Switch id="notification-sound" checked={sound} onCheckedChange={(next) => { unlockNotificationAudio(); notificationActions.setSound(next); }} /></div>
      <p className="px-4 pb-3 text-xs text-muted-foreground">Notifications are kept on this device only.</p>
    </PopoverContent>
  </Popover>;
}