"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authRequest, extractAuthToken } from "@/lib/api";
import { AUTH_TOKEN_KEY } from "@/lib/auth-constants";
import {
  validateLogin,
  validateSignup,
  type LoginValues,
  type SignupValues
} from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type AuthMode = "login" | "signup";

type AuthFormProps = {
  mode: AuthMode;
};

type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

type AuthFormValues = {
  name: string;
  email: string;
  password: string;
};

const initialValues: Record<AuthMode, AuthFormValues> = {
  login: { name: "", email: "", password: "" },
  signup: { name: "", email: "", password: "" }
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues[mode]);
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const updateField = (field: keyof AuthFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "", form: "" }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccessMessage("");

    const validation =
      mode === "login" ? validateLogin(values as LoginValues) : validateSignup(values as SignupValues);
    const hasErrors = Object.values(validation).some(Boolean);

    if (hasErrors) {
      setErrors(validation);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await authRequest(mode === "login" ? "/auth/login" : "/auth/signup", values);
      const token = extractAuthToken(response);

      if (token) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      }

      setSuccessMessage(mode === "login" ? "Signed in successfully." : "Account created successfully.");
      router.push("/admin/dashboard");
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setErrors({ form: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
      <form className="space-y-5" onSubmit={submit}>
        {mode === "signup" ? (
          <Input
            label="Full name"
            autoComplete="name"
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            error={errors.name}
            placeholder="Aditi Sharma"
          />
        ) : null}
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => updateField("email", event.target.value)}
          error={errors.email}
          placeholder="you@company.com"
        />
        <Input
          label="Password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={values.password}
          onChange={(event) => updateField("password", event.target.value)}
          error={errors.password}
          hint={mode === "signup" ? "Use 8+ characters with upper, lower, and a number." : undefined}
          placeholder="••••••••"
        />

        {errors.form ? <p className="rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{errors.form}</p> : null}
        {successMessage ? (
          <p className="rounded-2xl border border-success/30 bg-success/5 px-4 py-3 text-sm text-success">
            {successMessage}
          </p>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
        </Button>
        <p className="text-center text-sm text-slate-600">
          {mode === "login" ? "Need an account?" : "Already have an account?"} {" "}
          <Link
            className="font-semibold text-ink underline-offset-4 hover:underline"
            href={mode === "login" ? "/auth/signup" : "/auth/login"}
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </Link>
        </p>
      </form>
    </Card>
  );
}
