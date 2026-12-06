import { describe, expect, it } from "vitest";
import { actions, deleteRecording } from "@/lib/store";
import { sampleLectures } from "@/lib/data";

const own = { id: "r1", title: "Old", lecturer: "Dr A", courseId: "csc201", date: "2026-12-01", duration: 42, videoUrl: "", description: "", local: true };
const other = { ...own, id: "r2", title: "Other" };

describe("Recording management", () => {
  it("edits an own recording without touching its id, date or duration", () => {
    actions.addRecording(other); actions.addRecording(own);
    actions.updateRecording("r1", { title: "New", lecturer: "Dr B", courseId: "mth202", description: "x" });
    const recs = JSON.parse(localStorage.getItem("classrecall:v1")!).recordings;
    expect(recs.find((r: { id: string }) => r.id === "r1")).toMatchObject({ title: "New", lecturer: "Dr B", courseId: "mth202", duration: 42, date: "2026-12-01" });
    expect(recs.find((r: { id: string }) => r.id === "r2").title).toBe("Other");
  });
  it("refuses to delete a lecture that was not recorded on this device", async () => {
    await expect(deleteRecording(sampleLectures[0]!.id)).rejects.toThrow();
  });
});
