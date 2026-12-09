import { createFileRoute } from "@tanstack/react-router";
import { AuthCard } from "@/components/AuthCard";
import { EmailCodeRequest } from "@/components/EmailCodeRequest";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [
    { title: "Create account — ClassRecall" },
    { name: "description", content: "Create a ClassRecall student or lecturer account with a verification code sent to your email." },
    { property: "og:title", content: "Create account — ClassRecall" },
    { property: "og:description", content: "Passwordless student and lecturer accounts." },
  ] }),
  component: () => (
    <AuthCard title="Create your account" subtitle="No password needed — we'll email you a one-time verification code.">
      <EmailCodeRequest mode="signup" />
    </AuthCard>
  ),
});
