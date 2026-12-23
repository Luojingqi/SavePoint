import {
  getInteractionModality,
  reportInteractionModality,
  subscribeInteractionModality,
  type InteractionModality,
} from "@/lib/accessibility/interaction-modality";

const KEYBOARD_NAVIGATION_KEYS = new Set([
  "Tab",
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Escape",
]);

const SPACE_KEYS = new Set([" ", "Spacebar"]);
const MODIFIER_KEYS = new Set([
  "Alt",
  "AltGraph",
  "Control",
  "Meta",
  "Shift",
]);

type BrowserWindow = Window & typeof globalThis;
type KeyboardModalitySignal = "navigation" | "enter" | "space";

type PendingActivation =
  | {
      source: "keyboard";
      signal: "enter" | "space";
      code: string;
    }
  | {
      source: "pointer";
      pointerId: number | null;
    };

interface DocumentTracking {
  references: number;
  dispose: () => void;
}

const trackingByDocument = new WeakMap<Document, DocumentTracking>();

function isTextEntryTarget(
  target: EventTarget | null,
  ownerWindow: BrowserWindow | null,
) {
  if (!ownerWindow || !(target instanceof ownerWindow.HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) return true;
  if (target instanceof ownerWindow.HTMLTextAreaElement) return true;

  if (!(target instanceof ownerWindow.HTMLInputElement)) return false;

  return ![
    "button",
    "checkbox",
    "color",
    "file",
    "hidden",
    "image",
    "radio",
    "range",
    "reset",
    "submit",
  ].includes(target.type);
}

function isMultilineTextEntryTarget(
  target: EventTarget | null,
  ownerWindow: BrowserWindow | null,
) {
  if (!ownerWindow || !(target instanceof ownerWindow.HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target instanceof ownerWindow.HTMLTextAreaElement
  );
}

function getKeyboardModalitySignal(
  event: KeyboardEvent,
  ownerWindow: BrowserWindow | null,
): KeyboardModalitySignal | null {
  if (
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  ) {
    return null;
  }

  if (KEYBOARD_NAVIGATION_KEYS.has(event.key)) return "navigation";

  if (
    event.key === "Enter" &&
    !isMultilineTextEntryTarget(event.target, ownerWindow)
  ) {
    return "enter";
  }

  if (
    SPACE_KEYS.has(event.key) &&
    !isTextEntryTarget(event.target, ownerWindow)
  ) {
    return "space";
  }

  return null;
}

function isVirtualPointerEvent(event: PointerEvent) {
  return (
    event.pointerType === "mouse" &&
    event.width === 0 &&
    event.height === 0
  );
}

function createDocumentTracking(ownerDocument: Document) {
  const root = ownerDocument.documentElement;
  const ownerWindow = ownerDocument.defaultView;
  const scheduleTask = (callback: () => void) => {
    if (ownerWindow) {
      ownerWindow.setTimeout(callback, 0);
      return;
    }

    setTimeout(callback, 0);
  };
  let pendingFocusOrigin: InteractionModality | null = null;
  let pendingFocusOriginVersion = 0;
  let pendingActivation: PendingActivation | null = null;
  let pendingActivationVersion = 0;

  const clearPendingFocusOriginAfterCurrentTask = () => {
    const version = pendingFocusOriginVersion;

    scheduleTask(() => {
      if (pendingFocusOriginVersion === version) {
        pendingFocusOrigin = null;
        pendingFocusOriginVersion += 1;
      }
    });
  };

  const markPendingFocusOrigin = (modality: InteractionModality) => {
    pendingFocusOriginVersion += 1;
    pendingFocusOrigin = modality;
    clearPendingFocusOriginAfterCurrentTask();
  };

  const clearPendingFocusOrigin = () => {
    pendingFocusOrigin = null;
    pendingFocusOriginVersion += 1;
  };

  const setPendingActivation = (activation: PendingActivation) => {
    pendingActivation = activation;
    pendingActivationVersion += 1;
  };

  const clearPendingActivation = () => {
    pendingActivation = null;
    pendingActivationVersion += 1;
  };

  const clearPendingActivationAfterCurrentTask = (
    activation: PendingActivation,
  ) => {
    const version = pendingActivationVersion;

    scheduleTask(() => {
      if (
        pendingActivationVersion === version &&
        pendingActivation === activation
      ) {
        clearPendingActivation();
      }
    });
  };

  const syncDocumentState = () => {
    const modality = getInteractionModality();

    if (modality === null) {
      delete root.dataset.interactionModality;
      return;
    }

    root.dataset.interactionModality = modality;
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!event.isTrusted) return;

    const signal = getKeyboardModalitySignal(event, ownerWindow);
    if (signal === null) {
      if (!MODIFIER_KEYS.has(event.key)) clearPendingActivation();
      return;
    }

    if (signal === "navigation") {
      clearPendingActivation();
    } else {
      const activation: PendingActivation = {
        source: "keyboard",
        signal,
        code: event.code,
      };
      setPendingActivation(activation);

      // Enter 的默认 click 在 keydown 阶段完成；Space 则要等到 keyup。
      if (signal === "enter") {
        clearPendingActivationAfterCurrentTask(activation);
      }
    }

    markPendingFocusOrigin("keyboard");
    reportInteractionModality("keyboard");
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    if (!event.isTrusted || pendingActivation?.source !== "keyboard") return;

    const activation = pendingActivation;
    const matchesSignal =
      (activation.signal === "enter" && event.key === "Enter") ||
      (activation.signal === "space" && SPACE_KEYS.has(event.key));
    const matchesCode =
      activation.code === "" ||
      event.code === "" ||
      activation.code === event.code;

    if (matchesSignal && matchesCode) {
      clearPendingActivationAfterCurrentTask(activation);
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (!event.isTrusted) return;

    if (isVirtualPointerEvent(event)) {
      clearPendingActivation();
      markPendingFocusOrigin("virtual");
      reportInteractionModality("virtual");
      return;
    }

    setPendingActivation({
      source: "pointer",
      pointerId: event.pointerId,
    });
    markPendingFocusOrigin("pointer");
    reportInteractionModality("pointer");
  };

  const handleMouseDown = (event: MouseEvent) => {
    if (!event.isTrusted || event.detail <= 0) return;

    // 一些真实指针会错误报告 0 × 0 接触面积。非零 click count 的
    // 兼容鼠标事件用于确认物理输入，并覆盖先前的 virtual 猜测。
    setPendingActivation({
      source: "pointer",
      pointerId: null,
    });
    markPendingFocusOrigin("pointer");
    reportInteractionModality("pointer");
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (
      !event.isTrusted ||
      pendingActivation?.source !== "pointer" ||
      (pendingActivation.pointerId !== null &&
        pendingActivation.pointerId !== event.pointerId)
    ) {
      return;
    }

    clearPendingActivationAfterCurrentTask(pendingActivation);
  };

  const handleMouseUp = (event: MouseEvent) => {
    if (
      !event.isTrusted ||
      pendingActivation?.source !== "pointer" ||
      pendingActivation.pointerId !== null
    ) {
      return;
    }

    clearPendingActivationAfterCurrentTask(pendingActivation);
  };

  const handlePointerCancel = (event: PointerEvent) => {
    if (!event.isTrusted) return;

    if (
      pendingActivation?.source === "pointer" &&
      (pendingActivation.pointerId === null ||
        pendingActivation.pointerId === event.pointerId)
    ) {
      clearPendingActivation();
    }
  };

  const handleClick = (event: MouseEvent) => {
    if (!event.isTrusted) return;

    if (event.detail > 0) {
      const activation: PendingActivation = {
        source: "pointer",
        pointerId: null,
      };
      setPendingActivation(activation);
      clearPendingActivationAfterCurrentTask(activation);
      reportInteractionModality("pointer");
      return;
    }

    if (event.detail !== 0) return;

    if (pendingActivation?.source === "keyboard") {
      clearPendingActivation();
      reportInteractionModality("keyboard");
      return;
    }

    if (pendingActivation?.source === "pointer") {
      clearPendingActivation();
      reportInteractionModality("pointer");
      return;
    }

    reportInteractionModality("virtual");
  };

  const handleFocusIn = (event: FocusEvent) => {
    if (pendingFocusOrigin !== null) {
      const focusOrigin = pendingFocusOrigin;
      clearPendingFocusOrigin();
      reportInteractionModality(focusOrigin);
      return;
    }

    const currentModality = getInteractionModality();
    if (
      currentModality === "keyboard" ||
      currentModality === "virtual" ||
      isTextEntryTarget(event.target, ownerWindow)
    ) {
      return;
    }

    const target = event.target;
    if (
      ownerWindow &&
      target instanceof ownerWindow.Element &&
      target.matches(":focus-visible")
    ) {
      reportInteractionModality("virtual");
    }
  };

  const handleWindowBlur = () => {
    clearPendingActivation();
    clearPendingFocusOrigin();
  };

  const unsubscribe = subscribeInteractionModality(syncDocumentState);
  syncDocumentState();

  ownerDocument.addEventListener("keydown", handleKeyDown, true);
  ownerDocument.addEventListener("keyup", handleKeyUp, true);
  ownerDocument.addEventListener("pointerdown", handlePointerDown, true);
  ownerDocument.addEventListener("mousedown", handleMouseDown, true);
  ownerDocument.addEventListener("pointerup", handlePointerUp, true);
  ownerDocument.addEventListener("mouseup", handleMouseUp, true);
  ownerDocument.addEventListener("pointercancel", handlePointerCancel, true);
  ownerDocument.addEventListener("click", handleClick, true);
  ownerDocument.addEventListener("focusin", handleFocusIn, true);
  ownerWindow?.addEventListener("blur", handleWindowBlur);

  return () => {
    unsubscribe();
    ownerDocument.removeEventListener("keydown", handleKeyDown, true);
    ownerDocument.removeEventListener("keyup", handleKeyUp, true);
    ownerDocument.removeEventListener("pointerdown", handlePointerDown, true);
    ownerDocument.removeEventListener("mousedown", handleMouseDown, true);
    ownerDocument.removeEventListener("pointerup", handlePointerUp, true);
    ownerDocument.removeEventListener("mouseup", handleMouseUp, true);
    ownerDocument.removeEventListener(
      "pointercancel",
      handlePointerCancel,
      true,
    );
    ownerDocument.removeEventListener("click", handleClick, true);
    ownerDocument.removeEventListener("focusin", handleFocusIn, true);
    ownerWindow?.removeEventListener("blur", handleWindowBlur);
    clearPendingActivation();
    clearPendingFocusOrigin();
    delete root.dataset.interactionModality;
  };
}

/**
 * 为一个 Document 安装一次输入模态追踪。引用计数用于兼容 Strict Mode、
 * Fast Refresh 以及未来可能出现的多个 React 根节点。
 */
export function installInteractionModalityTracking(ownerDocument: Document) {
  const existingTracking = trackingByDocument.get(ownerDocument);

  if (existingTracking) {
    existingTracking.references += 1;
  } else {
    trackingByDocument.set(ownerDocument, {
      references: 1,
      dispose: createDocumentTracking(ownerDocument),
    });
  }

  return () => {
    const tracking = trackingByDocument.get(ownerDocument);
    if (!tracking) return;

    tracking.references -= 1;
    if (tracking.references > 0) return;

    tracking.dispose();
    trackingByDocument.delete(ownerDocument);
  };
}
