import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export default function SignupPage() {
  return (
    <AuthShell
      eyebrow="Create your account"
      title="Start with a secure signup flow."
      subtitle="Create a new DPR Solution account with client-side validation and a direct API connection to your backend."
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
