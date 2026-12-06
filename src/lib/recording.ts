export type CameraFacing = "user" | "environment";
export type VideoQuality = "720p" | "1080p";
export type RecordingForm = { courseId: string; title: string; lecturer: string };
export type RecordingDraft = { blob: Blob; duration: number; form: RecordingForm };

export function cameraConstraints(facing: CameraFacing, quality: VideoQuality, exact = false): MediaStreamConstraints {
  return {
    audio: true,
    video: {
      facingMode: exact ? { exact: facing } : { ideal: facing },
      width: { ideal: quality === "1080p" ? 1920 : 1280 },
      height: { ideal: quality === "1080p" ? 1080 : 720 },
    },
  };
}

export function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function validateRecording(form: RecordingForm) {
  const errors: Partial<Record<keyof RecordingForm, string>> = {};
  if (!form.courseId) errors.courseId = "Select a course";
  if (form.title.trim().length < 3) errors.title = "Enter a lecture title (at least 3 characters)";
  if (form.lecturer.trim().length < 2) errors.lecturer = "Enter the lecturer's name";
  return errors;
}

export function recordingErrorName(error: unknown): string {
  return typeof error === "object" && error !== null && "name" in error && typeof error.name === "string" ? error.name : "";
}

export function recordingError(error: unknown) {
  const name = recordingErrorName(error);
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera or microphone permission was denied. Allow access in your browser's site settings and try again.";
  if (name === "NotFoundError") return "No camera or microphone was found on this device.";
  if (name === "OverconstrainedError") return "The requested camera is not available on this device.";
  return "The camera could not be started. Another app may be using it. Please try again.";
}