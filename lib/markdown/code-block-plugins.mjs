const codeBlockNamePattern = /(?:^|\s)name=(?:"([^"]*)"|'([^']*)')(?=\s|$)/;
const codeBlockTitlePattern = /(?:^|\s)title=(?:"[^"]*"|'[^']*')(?=\s|$)/g;

function walk(node, visitor) {
  visitor(node);

  if (!Array.isArray(node.children)) return;
  for (const child of node.children) walk(child, visitor);
}

function readText(node) {
  if (node.type === "text") return node.value;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(readText).join("");
}

function hasDataProperty(node, expectedName) {
  const normalizedExpectedName = expectedName.replace(/[^a-z0-9]/gi, "").toLowerCase();

  return Object.keys(node.properties ?? {}).some(
    (propertyName) =>
      propertyName.replace(/[^a-z0-9]/gi, "").toLowerCase() ===
      normalizedExpectedName,
  );
}

/** 将代码围栏中的 name="..." 转为 rehype-pretty-code 支持的标题元数据。 */
export function remarkCodeBlockName() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== "code" || typeof node.meta !== "string") return;

      const nameMatch = node.meta.match(codeBlockNamePattern);
      if (!nameMatch) return;

      const codeBlockName = nameMatch[1] ?? nameMatch[2] ?? "";
      const remainingMeta = node.meta
        .replace(codeBlockNamePattern, " ")
        .replace(codeBlockTitlePattern, " ")
        .replace(/\s+/g, " ")
        .trim();

      node.meta = [remainingMeta, `title=${JSON.stringify(codeBlockName)}`]
        .filter(Boolean)
        .join(" ");
    });
  };
}

/** 将生成的静态标题转交给交互式 CodeBlock，并移除重复的 figcaption。 */
export function rehypeExposeCodeBlockName() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== "element" || node.tagName !== "figure") return;
      if (!Array.isArray(node.children)) return;

      const titleIndex = node.children.findIndex(
        (child) =>
          child.type === "element" &&
          (child.tagName === "figcaption" || child.tagName === "div") &&
          hasDataProperty(child, "data-rehype-pretty-code-title"),
      );

      if (titleIndex < 0) return;

      const titleNode = node.children[titleIndex];
      const preNode = node.children.find(
        (child) => child.type === "element" && child.tagName === "pre",
      );

      if (preNode?.type === "element") {
        preNode.properties ??= {};
        preNode.properties["data-code-name"] = readText(titleNode).trim();
      }

      node.children.splice(titleIndex, 1);
    });
  };
}
