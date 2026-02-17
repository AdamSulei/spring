"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-50 dark:bg-surface-950" dir="rtl">
      <div className="text-center space-y-6 p-8 max-w-md">
        <div className="flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30">
            <ShieldAlert className="h-12 w-12 text-red-500" />
          </div>
        </div>
        <div>
          <h1 className="text-6xl font-bold text-red-500 mb-2">401</h1>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            לא מורשה
          </h2>
          <p className="text-surface-500 text-sm">
            עליך להתחבר כדי לגשת לדף זה. אנא התחבר ונסה שוב.
          </p>
        </div>
        <Link href="/auth/login">
          <Button>
            התחבר
          </Button>
        </Link>
      </div>
    </div>
  );
}
