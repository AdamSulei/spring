"use client";

import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-50 dark:bg-surface-950" dir="rtl">
      <div className="text-center space-y-6 p-8 max-w-md">
        <div className="flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/30">
            <ShieldOff className="h-12 w-12 text-amber-500" />
          </div>
        </div>
        <div>
          <h1 className="text-6xl font-bold text-amber-500 mb-2">403</h1>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            אין הרשאה
          </h2>
          <p className="text-surface-500 text-sm">
            אין לך הרשאות מספיקות כדי לגשת למשאב זה. פנה למנהל הפרויקט.
          </p>
        </div>
        <Link href="/">
          <Button>
            חזרה לדף הראשי
          </Button>
        </Link>
      </div>
    </div>
  );
}
