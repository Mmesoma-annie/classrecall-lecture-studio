import { createFileRoute } from "@tanstack/react-router";
import { AuthCard } from "@/components/AuthCard";
import { EmailCodeRequest } from "@/components/EmailCodeRequest";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [
    { title: "Log in — ClassRecall" },
    { name: "description", content: "Log in to ClassRecall with a one-time code sent to your email." },
    { property: "og:title", content: "Log in — ClassRecall" },
    { property: "og:description", content: "Passwordless login for students and lecturers." },
  ] }),
  component: () => (
    <AuthCard title="Welcome back" subtitle="Enter your registered email and we'll send you a new verification code.">
      <EmailCodeRequest mode="login" />
    </AuthCard>
  ),
});
