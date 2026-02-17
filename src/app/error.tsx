"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center" dir="rtl">
      <div className="text-center space-y-6 p-8 max-w-md">
        <div className="flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30">
            <AlertTriangle className="h-12 w-12 text-red-500" />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            משהו השתבש
          </h2>
          <p className="text-surface-500 text-sm">
            אירעה שגיאה בלתי צפויה. נסה לרענן את הדף או לחזור למסך הראשי.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => (window.location.href = "/")}>
            דף ראשי
          </Button>
          <Button onClick={() => reset()}>
            נסה שוב
          </Button>
        </div>
      </div>
    </div>
  );
}
