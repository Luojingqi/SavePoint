"use client";

import { useSyncExternalStore } from "react";
import {
  getFocusVisibility,
  getInteractionModality,
  subscribeInteractionModality,
} from "@/lib/accessibility/interaction-modality";

const getServerFocusVisibility = (): boolean | null => null;
const getFocusVisibilitySnapshot = () =>
  getFocusVisibility(getInteractionModality());

/** 仅订阅焦点可见性派生值，不通过 Context 刷新无关页面树。 */
export function useFocusVisible() {
  return useSyncExternalStore(
    subscribeInteractionModality,
    getFocusVisibilitySnapshot,
    getServerFocusVisibility,
  );
}
