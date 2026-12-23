// 此文件由 scripts/generate-content-registry.mjs 生成，请勿手动编辑。
import Content0 from "@/lib/projects/10-Personal Website/content";
import { manifest as manifest0 } from "@/lib/projects/10-Personal Website/manifest";
import Content1 from "@/lib/projects/20-Pixel Studio/content";
import { manifest as manifest1 } from "@/lib/projects/20-Pixel Studio/manifest";
import Content2 from "@/lib/projects/30-Note Space/content";
import { manifest as manifest2 } from "@/lib/projects/30-Note Space/manifest";
import Content3 from "@/lib/projects/40-Color Palette/content";
import { manifest as manifest3 } from "@/lib/projects/40-Color Palette/manifest";
import Content4 from "@/lib/projects/50-Cloud Drive/content";
import { manifest as manifest4 } from "@/lib/projects/50-Cloud Drive/manifest";
import Content5 from "@/lib/projects/60-Code Canvas/content";
import { manifest as manifest5 } from "@/lib/projects/60-Code Canvas/manifest";
import { defineProjectCatalog } from "./project";

export const projectCatalog = defineProjectCatalog([
  { ...manifest0, title: manifest0.title?.trim() || "Personal Website", slug: manifest0.slug ?? "10", order: 10, Content: Content0 },
  { ...manifest1, title: manifest1.title?.trim() || "Pixel Studio", slug: manifest1.slug ?? "20", order: 20, Content: Content1 },
  { ...manifest2, title: manifest2.title?.trim() || "Note Space", slug: manifest2.slug ?? "30", order: 30, Content: Content2 },
  { ...manifest3, title: manifest3.title?.trim() || "Color Palette", slug: manifest3.slug ?? "40", order: 40, Content: Content3 },
  { ...manifest4, title: manifest4.title?.trim() || "Cloud Drive", slug: manifest4.slug ?? "50", order: 50, Content: Content4 },
  { ...manifest5, title: manifest5.title?.trim() || "Code Canvas", slug: manifest5.slug ?? "60", order: 60, Content: Content5 },
] as const);
