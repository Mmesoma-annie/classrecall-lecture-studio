import { z } from "zod";

export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, "3–30 characters: lowercase letters, numbers or underscores");
export const signUpSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "At least 8 characters").max(72),
  username: usernameSchema,
  displayName: z.string().trim().min(1, "Enter a display name").max(60),
  accountType: z.enum(["student", "lecturer"]),
});
export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
