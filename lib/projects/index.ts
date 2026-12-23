import { projectCatalog } from "./generated-catalog";
import type { Project } from "./project";
import {
  isContentAccessible,
  isContentVisible,
} from "@/lib/content-status";

export { defineProject, defineProjectCatalog } from "./project";
export type {
  Project,
  ProjectFields,
  ProjectLink,
  ProjectManifest,
  ProjectManifestInput,
} from "./project";

const accessibleProjects: Project[] = [...projectCatalog]
  .filter((project) => isContentAccessible(project.status))
  .sort((left, right) => left.order - right.order);

export const projectsList = accessibleProjects.filter((project) =>
  isContentVisible(project.status),
);

export const projects = accessibleProjects.reduce<Record<string, Project>>(
  (projectsBySlug, project) => {
    projectsBySlug[project.slug] = project;
    return projectsBySlug;
  },
  {},
);
