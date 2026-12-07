import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { notify } from "@/lib/notifications";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { courses, type Lecture } from "@/lib/data";
import { validateRecording } from "@/lib/recording";
import { actions, deleteRecording } from "@/lib/store";

/** Edit/delete controls; renders nothing for lectures not recorded on this device. */
export function RecordingActions({ lecture, compact, onDeleted }: { lecture: Lecture; compact?: boolean; onDeleted?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", courseId: "", lecturer: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!lecture.local) return null;

  const openEdit = () => {
    setForm({ title: lecture.title, courseId: lecture.courseId, lecturer: lecture.lecturer, description: lecture.description });
    setErrors({});
    setEditing(true);
  };
  const save = () => {
    const e = validateRecording(form);
    setErrors(e as Record<string, string>);
    if (Object.keys(e).length) return;
    try {
      actions.updateRecording(lecture.id, { title: form.title.trim(), courseId: form.courseId, lecturer: form.lecturer.trim(), description: form.description.trim() });
      notify("success", "Recording updated", `Details for “${form.title.trim()}” have been saved on this device.`);
      setEditing(false);
    } catch {
      notify("error", "Recording update failed", "Changes could not be saved. Your browser storage may be full.");
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await deleteRecording(lecture.id);
      notify("success", "Recording deleted", `“${lecture.title}” was removed from this device.`);
      setConfirming(false);
      onDeleted?.();
    } catch {
      notify("error", "Recording deletion failed", "The recording could not be deleted. Please try again.");
    } finally { setBusy(false); }
  };
  const field = "h-10 w-full rounded-lg border bg-card px-3 text-sm";

  return (
    <>
      {compact ? (
        <div className="flex shrink-0">
          <button onClick={openEdit} aria-label="Edit recording" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirming(true)} aria-label="Delete recording" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openEdit}><Pencil /> Edit details</Button>
          <Button variant="ghost" className="text-destructive" onClick={() => setConfirming(true)}><Trash2 /> Delete recording</Button>
        </div>
      )}
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit recording</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <label className="block text-sm font-medium">Lecture title
              <input className={field} value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              {errors["title"] && <span className="text-xs text-destructive">{errors["title"]}</span>}
            </label>
            <label className="block text-sm font-medium">Course
              <select className={field} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Lecturer
              <input className={field} value={form.lecturer} maxLength={80} onChange={(e) => setForm({ ...form, lecturer: e.target.value })} />
              {errors["lecturer"] && <span className="text-xs text-destructive">{errors["lecturer"]}</span>}
            </label>
            <label className="block text-sm font-medium">Description
              <textarea className="w-full rounded-lg border bg-card p-3 text-sm" rows={3} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this recording?</AlertDialogTitle>
            <AlertDialogDescription>"{lecture.title}" and its bookmarks will be permanently removed from this device. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={(e) => { e.preventDefault(); void remove(); }}>
              {busy ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
