import { access, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const articlesDirectory = path.join(projectRoot, "lib", "articles");
const collectionsDirectory = path.join(articlesDirectory, "collections");
const projectsDirectory = path.join(projectRoot, "lib", "projects");
const articleDirectoryPattern = /^(\d{4}-\d{2}-\d{2})-(\d+)-(.+)$/;
const projectDirectoryPattern = /^(\d+)-(.+)$/;

async function readContentDirectories(directory, pattern) {
  const entries = await readdir(directory, { withFileTypes: true });
  const contentEntries = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const match = entry.name.match(pattern);
    if (!match) continue;

    const entryDirectory = path.join(directory, entry.name);
    // 编辑器或尚未开始填写的内容可能只创建了空目录。
    if ((await readdir(entryDirectory)).length === 0) continue;

    const contentPath = path.join(entryDirectory, "content.tsx");
    const manifestPath = path.join(entryDirectory, "manifest.ts");
    await Promise.all([access(contentPath), access(manifestPath)]);

    contentEntries.push({
      directoryName: entry.name,
      match,
    });
  }

  return contentEntries;
}

const articleEntries = await readContentDirectories(
  articlesDirectory,
  articleDirectoryPattern,
);
const projectEntries = await readContentDirectories(
  projectsDirectory,
  projectDirectoryPattern,
);
const collectionEntries = [];
for (const entry of await readdir(collectionsDirectory, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === "_template") continue;
  const entryDirectory = path.join(collectionsDirectory, entry.name);
  if ((await readdir(entryDirectory)).length === 0) continue;
  await access(path.join(entryDirectory, "manifest.ts"));
  collectionEntries.push(entry);
}

articleEntries.sort((left, right) =>
  left.directoryName.localeCompare(right.directoryName),
);
projectEntries.sort(
  (left, right) => Number(left.match[1]) - Number(right.match[1]),
);
collectionEntries.sort((left, right) => left.name.localeCompare(right.name));

const articleImports = articleEntries
  .map(
    (entry, index) =>
      `import Content${index} from "@/lib/articles/${entry.directoryName}/content";\nimport { manifest as manifest${index} } from "@/lib/articles/${entry.directoryName}/manifest";`,
  )
  .join("\n");
const articleItems = articleEntries
  .map(
    (entry, index) => {
      const fallbackSlug = `${entry.match[1].replaceAll("-", "")}-${Number(entry.match[2])}`;
      const fallbackTitle = entry.match[3];

      return `  { ...manifest${index}, title: manifest${index}.title?.trim() || ${JSON.stringify(fallbackTitle)}, slug: manifest${index}.slug ?? ${JSON.stringify(fallbackSlug)}, date: "${entry.match[1]}", sequence: ${Number(entry.match[2])}, Content: Content${index} },`;
    },
  )
  .join("\n");
const articleSource = `// 此文件由 scripts/generate-content-registry.mjs 生成，请勿手动编辑。
${articleImports}
import { defineArticleCatalog } from "./article";

export const articleCatalog = defineArticleCatalog([
${articleItems}
] as const);
`;

const collectionImports = collectionEntries
  .map(
    (entry, index) =>
      `import { manifest as manifest${index} } from "@/lib/articles/collections/${entry.name}/manifest";`,
  )
  .join("\n");
const collectionItems = collectionEntries
  .map(
    (entry, index) =>
      `  { ...manifest${index}, slug: ${JSON.stringify(entry.name)} },`,
  )
  .join("\n");
const collectionSource = `// 此文件由 scripts/generate-content-registry.mjs 生成，请勿手动编辑。
${collectionImports}
import { defineArticleCollectionCatalog } from "./collection";

export const articleCollectionCatalog = defineArticleCollectionCatalog([
${collectionItems}
] as const);
`;

const projectImports = projectEntries
  .map(
    (entry, index) =>
      `import Content${index} from "@/lib/projects/${entry.directoryName}/content";\nimport { manifest as manifest${index} } from "@/lib/projects/${entry.directoryName}/manifest";`,
  )
  .join("\n");
const projectItems = projectEntries
  .map(
    (entry, index) => {
      const fallbackTitle = entry.match[2];

      return `  { ...manifest${index}, title: manifest${index}.title?.trim() || ${JSON.stringify(fallbackTitle)}, slug: manifest${index}.slug ?? ${JSON.stringify(String(Number(entry.match[1])))}, order: ${Number(entry.match[1])}, Content: Content${index} },`;
    },
  )
  .join("\n");
const projectSource = `// 此文件由 scripts/generate-content-registry.mjs 生成，请勿手动编辑。
${projectImports}
import { defineProjectCatalog } from "./project";

export const projectCatalog = defineProjectCatalog([
${projectItems}
] as const);
`;

await Promise.all([
  writeFile(
    path.join(articlesDirectory, "generated-catalog.ts"),
    articleSource,
    "utf8",
  ),
  writeFile(
    path.join(articlesDirectory, "generated-collections.ts"),
    collectionSource,
    "utf8",
  ),
  writeFile(
    path.join(projectsDirectory, "generated-catalog.ts"),
    projectSource,
    "utf8",
  ),
]);

console.log(
  `已自动注册 ${articleEntries.length} 篇文章、${collectionEntries.length} 个合集和 ${projectEntries.length} 个项目。`,
);
