import { describe, expect, it } from "vitest";
import { otpSchema, profileSchema, friendlyAuthError } from "@/lib/auth-validation";

describe("auth validation", () => {
  it("accepts only 6–8 digit codes", () => {
    expect(otpSchema.safeParse("123456").success).toBe(true);
    expect(otpSchema.safeParse("12a456").success).toBe(false);
    expect(otpSchema.safeParse("123").success).toBe(false);
  });
  it("requires valid username and role", () => {
    const base = { fullName: "Ada Obi", username: "ada_obi", accountType: "student", university: "", department: "" };
    expect(profileSchema.safeParse(base).success).toBe(true);
    expect(profileSchema.safeParse({ ...base, username: "a!" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, accountType: "admin" }).success).toBe(false);
  });
  it("explains expired codes", () => {
    expect(friendlyAuthError("Token has expired or is invalid")).toMatch(/expired/);
  });
});
