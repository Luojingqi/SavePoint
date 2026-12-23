"use client";

import { ThemeProvider } from "next-themes";
import { ReactNode } from "react";
import { InteractionModalityMonitor } from "@/components/providers/interaction-modality-monitor";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <InteractionModalityMonitor />
      {children}
    </ThemeProvider>
  );
}
