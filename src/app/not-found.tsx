"use client";

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-50 dark:bg-surface-950" dir="rtl">
      <div className="text-center space-y-6 p-8 max-w-md">
        <div className="flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-surface-100 dark:bg-surface-800">
            <FileQuestion className="h-12 w-12 text-surface-400" />
          </div>
        </div>
        <div>
          <h1 className="text-6xl font-bold text-primary-500 mb-2">404</h1>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            הדף לא נמצא
          </h2>
          <p className="text-surface-500 text-sm">
            הדף שחיפשת אינו קיים או שהוסר. בדוק את הכתובת ונסה שוב.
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
