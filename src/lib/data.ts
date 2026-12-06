export type Course = { id: string; code: string; name: string; color: string };
export type TranscriptLine = { t: number; text: string };
export type Lecture = {
  id: string;
  title: string;
  lecturer: string;
  courseId: string;
  date: string;
  duration: number; // seconds
  videoUrl: string;
  description: string;
  local?: boolean;
};

export const courses: Course[] = [
  { id: "csc201", code: "CSC 201", name: "Data Structures", color: "primary" },
  { id: "mth202", code: "MTH 202", name: "Linear Algebra", color: "purple" },
  { id: "phy101", code: "PHY 101", name: "General Physics", color: "cyan" },
  { id: "eco110", code: "ECO 110", name: "Principles of Economics", color: "record" },
];

const V = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";

export const sampleLectures: Lecture[] = [
  { id: "l1", title: "Introduction to Linked Lists", lecturer: "Dr. Adaeze Okafor", courseId: "csc201", date: "2026-11-24", duration: 596, videoUrl: V + "BigBuckBunny.mp4", description: "Singly and doubly linked lists, insertion, deletion and traversal." },
  { id: "l2", title: "Stacks and Queues", lecturer: "Dr. Adaeze Okafor", courseId: "csc201", date: "2026-11-27", duration: 653, videoUrl: V + "ElephantsDream.mp4", description: "LIFO and FIFO structures with real-world use cases." },
  { id: "l3", title: "Binary Search Trees", lecturer: "Dr. Adaeze Okafor", courseId: "csc201", date: "2026-12-01", duration: 888, videoUrl: V + "Sintel.mp4", description: "Searching, inserting and balancing binary search trees." },
  { id: "l4", title: "Vector Spaces and Subspaces", lecturer: "Prof. Emeka Nwosu", courseId: "mth202", date: "2026-11-25", duration: 734, videoUrl: V + "TearsOfSteel.mp4", description: "Axioms of vector spaces, span and linear independence." },
  { id: "l5", title: "Eigenvalues and Eigenvectors", lecturer: "Prof. Emeka Nwosu", courseId: "mth202", date: "2026-12-02", duration: 596, videoUrl: V + "BigBuckBunny.mp4", description: "Characteristic polynomial and diagonalisation." },
  { id: "l6", title: "Newton's Laws of Motion", lecturer: "Dr. Funmi Bello", courseId: "phy101", date: "2026-11-26", duration: 653, videoUrl: V + "ElephantsDream.mp4", description: "Force, mass and acceleration with worked examples." },
  { id: "l7", title: "Work, Energy and Power", lecturer: "Dr. Funmi Bello", courseId: "phy101", date: "2026-12-03", duration: 888, videoUrl: V + "Sintel.mp4", description: "Kinetic and potential energy, conservation of energy." },
  { id: "l8", title: "Supply and Demand", lecturer: "Mrs. Ngozi Eze", courseId: "eco110", date: "2026-11-28", duration: 734, videoUrl: V + "TearsOfSteel.mp4", description: "Market equilibrium, shifts and price elasticity." },
];

export const sampleTranscript: TranscriptLine[] = [
  { t: 0, text: "Good morning everyone. Today we continue from where we stopped last class." },
  { t: 35, text: "Let's start by defining the key terms you need for this topic." },
  { t: 90, text: "Pay attention here, this definition will appear in your exam." },
  { t: 160, text: "Now let's look at a worked example on the board." },
  { t: 240, text: "Notice how each step builds on the previous one." },
  { t: 320, text: "A common mistake students make is skipping this check." },
  { t: 400, text: "Let's compare this approach with the alternative method." },
  { t: 480, text: "To summarise: remember the three main ideas we covered today." },
  { t: 540, text: "For next class, read chapter four and attempt the exercises." },
];

export const sampleSummary = {
  overview: "This lecture introduced the core definitions of the topic, worked through an example step by step, and compared two methods of solving the same problem.",
  points: [
    "Key definitions were introduced and flagged as likely exam content.",
    "A worked example showed how each step depends on the previous one.",
    "A common mistake is skipping the verification step.",
    "Two alternative methods were compared on efficiency and clarity.",
  ],
  todo: "Read chapter four and attempt the end-of-chapter exercises.",
};

export function courseOf(id: string) {
  return courses.find((c) => c.id === id);
}

export function fmtTime(s: number) {
  const sec = Math.max(0, Math.floor(s));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const r = sec % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? h + ":" : ""}${mm}:${String(r).padStart(2, "0")}`;
}

export function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
