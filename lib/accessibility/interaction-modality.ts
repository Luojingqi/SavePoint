export type InteractionModality = "keyboard" | "pointer" | "virtual";

export type InteractionModalitySnapshot = InteractionModality | null;

type InteractionModalityListener = () => void;

let currentModality: InteractionModalitySnapshot = null;
const listeners = new Set<InteractionModalityListener>();

/** 返回最近一次可信用户交互的输入方式；null 表示尚无可靠信号。 */
export function getInteractionModality(): InteractionModalitySnapshot {
  return currentModality;
}

/** 订阅输入方式变化，供浏览器适配层和 React 外部仓库使用。 */
export function subscribeInteractionModality(
  listener: InteractionModalityListener,
) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 向状态仓库报告浏览器适配层已经完成分类的输入方式。 */
export function reportInteractionModality(modality: InteractionModality) {
  if (modality === currentModality) return;

  currentModality = modality;
  listeners.forEach((listener) => listener());
}

/** 键盘与辅助技术输入需要显示焦点；未知来源交给浏览器兜底。 */
export function getFocusVisibility(
  modality: InteractionModalitySnapshot,
): boolean | null {
  if (modality === null) return null;
  return modality === "keyboard" || modality === "virtual";
}
