import type { Metadata } from "next";
import { PixelSeparator } from "@/components/pixel-separator";
import { ProjectCard } from "@/components/project-card";
import { CardReveal } from "@/components/card-reveal";

import { projectsList } from "@/lib/projects";

const pageTitle = "项目存档";
const pageDescription = "完成的项目、进行中的原型，以及值得留下的创作实验。";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
};

export default function ProjectsPage() {
  return (
    <div className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        {/* 页面标题与栏目说明 */}
        <div className="text-center mb-16">
          <p className="mb-3 font-mono text-sm font-bold tracking-[0.24em] text-primary">
            PROJECT ARCHIVE
          </p>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{pageTitle}</h1>
          <p className="mx-auto max-w-2xl text-xl text-muted-foreground">
            {pageDescription}
          </p>
        </div>
        
        <PixelSeparator />
        
        {/* 项目卡片列表 */}
        <div className="mx-auto mt-12 grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projectsList.map((project, index) => (
            <CardReveal key={project.slug} index={index}>
              <ProjectCard
                title={project.title}
                description={project.description}
                slug={project.slug}
                imageUrl={project.imageUrl}
                imageAlt={project.imageAlt}
                tags={project.tags}
                compact
              />
            </CardReveal>
          ))}
        </div>
      </section>
    </div>
  );
}
