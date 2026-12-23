"use client";

import {
  useCallback,
  useState,
  type FocusEventHandler,
} from "react";
import { useFocusVisible } from "@/hooks/use-interaction-modality";

interface UseFocusRingOptions<ElementType extends HTMLElement> {
  onFocus?: FocusEventHandler<ElementType>;
  onBlur?: FocusEventHandler<ElementType>;
}

/** 将全局输入模态与非文本复合控件的焦点归属组合为可见焦点状态。 */
export function useFocusRing<ElementType extends HTMLElement>({
  onFocus,
  onBlur,
}: UseFocusRingOptions<ElementType> = {}) {
  const focusVisibility = useFocusVisible();
  const [focusState, setFocusState] = useState({
    isFocused: false,
    nativeFocusVisible: false,
  });

  const handleFocus = useCallback<FocusEventHandler<ElementType>>(
    (event) => {
      setFocusState({
        isFocused: true,
        nativeFocusVisible: event.currentTarget.matches(":focus-visible"),
      });
      onFocus?.(event);
    },
    [onFocus],
  );

  const handleBlur = useCallback<FocusEventHandler<ElementType>>(
    (event) => {
      setFocusState({ isFocused: false, nativeFocusVisible: false });
      onBlur?.(event);
    },
    [onBlur],
  );

  const isFocusVisible =
    focusState.isFocused &&
    (focusVisibility ?? focusState.nativeFocusVisible);

  return {
    isFocusVisible,
    focusProps: {
      onFocus: handleFocus,
      onBlur: handleBlur,
    },
  };
}
