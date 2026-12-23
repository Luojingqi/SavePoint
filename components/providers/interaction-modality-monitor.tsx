"use client";

import { useEffect } from "react";
import { installInteractionModalityTracking } from "@/lib/accessibility/interaction-modality-browser";

/** 在客户端根节点安装一次全站输入模态追踪，无可见 UI。 */
export function InteractionModalityMonitor() {
  useEffect(() => installInteractionModalityTracking(document), []);
  return null;
}
