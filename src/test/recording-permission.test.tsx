import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordingPermissionDialog } from "@/components/RecordingPermissionDialog";

afterEach(cleanup);
describe("Recording permission introduction", () => {
  it("never requests device access on display or Not Now", () => {
    const allow = vi.fn(); const change = vi.fn();
    render(<RecordingPermissionDialog open onAllow={allow} onOpenChange={change} />);
    expect(allow).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Not Now" }));
    expect(change).toHaveBeenCalledWith(false);
    expect(allow).not.toHaveBeenCalled();
  });
  it("only requests access after an explicit Allow action", () => {
    const allow = vi.fn(); const change = vi.fn();
    render(<RecordingPermissionDialog open onAllow={allow} onOpenChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Allow Camera and Microphone Access" }));
    expect(change).toHaveBeenCalledWith(false);
    expect(allow).toHaveBeenCalledOnce();
  });
});