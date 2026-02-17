"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Mail, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export default function ForgotPasswordPage() {
  const { t } = useTranslation("auth");
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await resetPassword(email);
      setSent(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "שגיאה בשליחת קישור";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <Mail className="h-8 w-8 text-green-600 dark:text-green-400" />
        </div>
        <h2 className="mb-2 text-xl font-bold text-foreground">
          {t("forgotPassword.sent")}
        </h2>
        <p className="mb-6 text-sm text-surface-500 dark:text-surface-400">
          בדוק את תיבת הדואר שלך בכתובת{" "}
          <span className="font-medium text-foreground" dir="ltr">
            {email}
          </span>
        </p>
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline dark:text-primary-400"
        >
          <ArrowRight className="h-4 w-4" />
          {t("forgotPassword.back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-2 text-center text-xl font-bold text-foreground">
        {t("forgotPassword.title")}
      </h2>
      <p className="mb-6 text-center text-sm text-surface-500 dark:text-surface-400">
        {t("forgotPassword.description")}
      </p>

      {/* Error message */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            {t("login.email")}
          </label>
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              dir="ltr"
              className="h-10 w-full rounded-lg border border-surface-200 bg-surface-50 pr-10 pl-4 text-sm text-left outline-none transition-colors focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="h-10 w-full text-sm"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            t("forgotPassword.submit")
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1 text-sm text-surface-500 hover:text-foreground dark:text-surface-400"
        >
          <ArrowRight className="h-4 w-4" />
          {t("forgotPassword.back")}
        </Link>
      </div>
    </div>
  );
}
