"use client";

import React from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { ProjectProvider } from "@/components/project-provider";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - appears on the right in RTL (first in flex = rightmost) */}
      <Sidebar />

      {/* Main Content Area - takes remaining width */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-3 md:p-6">
          <ProjectProvider>{children}</ProjectProvider>
        </main>
      </div>
    </div>
  );
}
