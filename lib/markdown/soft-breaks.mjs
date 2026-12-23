/** 将 Markdown 文本节点中的单个换行转为显式换行，保留空行的分段语义。 */
export function remarkSoftBreaks() {
  return (tree) => {
    function walk(node) {
      if (!Array.isArray(node.children)) return;

      node.children = node.children.flatMap((child) => {
        if (child.type !== "text" || !child.value.includes("\n")) {
          walk(child);
          return [child];
        }

        const lines = child.value.split("\n");
        return lines.flatMap((line, index) => [
          ...(index > 0 ? [{ type: "break" }] : []),
          ...(line ? [{ ...child, value: line }] : []),
        ]);
      });
    }

    walk(tree);
  };
}
