import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(255);
export const otpSchema = z.string().trim().regex(/^\d{6,8}$/, "Enter the code from your email (6–8 digits)");
export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, "3–30 characters: lowercase letters, numbers or underscores");
export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(60),
  username: usernameSchema,
  accountType: z.enum(["student", "lecturer"]),
  university: z.string().trim().max(120),
  department: z.string().trim().max(120),
});

/** Seconds a user must wait before asking for another code. */
export const RESEND_COOLDOWN = 60;
/** Wrong code attempts allowed before a fresh code is required. */
export const MAX_CODE_ATTEMPTS = 5;

export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("expired") || m.includes("invalid")) return "That code is incorrect or has expired. Request a new code and try again.";
  if (m.includes("signups not allowed") || m.includes("user not found")) return "No ClassRecall account uses that email. Create an account instead.";
  if (m.includes("rate") || m.includes("seconds") || m.includes("too many")) return "Too many requests. Please wait a minute before asking for another code.";
  return "Something went wrong. Please try again.";
}
