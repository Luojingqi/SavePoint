"use client";

import { useCallback, useState } from "react";

export interface ToolFeedbackMessage {
  type: "success" | "error";
  text: string;
}

export function useToolFeedback() {
  const [feedback, setFeedback] = useState<ToolFeedbackMessage | null>(null);

  const showSuccess = useCallback((text: string) => {
    setFeedback({ type: "success", text });
  }, []);

  const showError = useCallback((text: string) => {
    setFeedback({ type: "error", text });
  }, []);

  const clearFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  return {
    feedback,
    setFeedback,
    showSuccess,
    showError,
    clearFeedback,
  };
}
