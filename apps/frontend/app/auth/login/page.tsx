import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in and continue where you left off."
      subtitle="The login form validates locally, posts to your backend, and stores the returned token in the browser."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
