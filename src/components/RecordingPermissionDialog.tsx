import { Camera, Mic } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function RecordingPermissionDialog({ open, onOpenChange, onAllow }: { open: boolean; onOpenChange: (open: boolean) => void; onAllow: () => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-md">
      <div className="flex items-center gap-2 font-bold text-navy"><LogoMark /><span>Class<span className="text-cyan">Recall</span></span></div>
      <div className="flex gap-3 text-purple"><Camera className="h-7 w-7" /><Mic className="h-7 w-7" /></div>
      <DialogHeader>
        <DialogTitle className="leading-snug">Camera & microphone access</DialogTitle>
        <DialogDescription className="pt-2 leading-relaxed">ClassRecall needs access to your camera and microphone to record your lectures. Your device will ask you to approve these permissions before recording can begin.</DialogDescription>
      </DialogHeader>
      <p className="text-xs leading-relaxed text-muted-foreground">Your browser will show this website’s address in its permission prompt. ClassRecall cannot change that address. Recordings stay on this device; always get your lecturer’s permission first.</p>
      <DialogFooter className="gap-2 sm:flex-col sm:space-x-0">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Not Now</Button>
        <Button className="h-auto min-h-11 whitespace-normal py-3" onClick={() => { onOpenChange(false); onAllow(); }}><Camera className="shrink-0" />Allow Camera and Microphone Access</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}