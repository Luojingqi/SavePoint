import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PixelSeparator } from "@/components/pixel-separator";
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentBody } from "@/components/content-body";
import { ContentMarkerNavigation } from "@/components/content-marker-navigation";
import { ProgressiveImage } from "@/components/progressive-image";
import { projects } from "@/lib/projects";

// 构建时为每个项目生成对应的静态路由。
export function generateStaticParams() {
  return Object.keys(projects).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects[slug];

  return {
    title: project?.title ?? "项目不存在",
    description: project?.description,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // 根据地址中的 slug 查找项目数据。
  const project = projects[slug];

  if (!project) {
    notFound();
  }

  return (
    <div className="content-page-grid pixel-grid relative isolate overflow-visible">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[38rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_0%,black_58%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_0%,black_58%,transparent_100%)] md:h-[44rem]"
      >
        <ProgressiveImage
          src={project.imageUrl}
          alt=""
          fill
          className="scale-105 object-cover object-center blur-[8px]"
          containerClassName="absolute -inset-4"
          sizes="100vw"
          priority
        />
        <div className="absolute inset-0 bg-background/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/35 to-background/70" />
      </div>

      <article className="container relative z-10 mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {/* 返回列表 */}
          <Button asChild variant="outline" className="pixel-button mb-8">
            <Link href="/projects" className="flex items-center"><ArrowLeftIcon className="mr-2 h-5 w-5" />返回项目列表</Link>
          </Button>

          {/* 项目标题与技术标签 */}
          <h1 className="text-3xl md:text-4xl font-bold mb-6">{project.title}</h1>
          <div className="flex flex-wrap gap-2 mb-8">
            {project.tags.map((tag) => <span key={tag} className="bg-secondary text-secondary-foreground px-3 py-1 text-sm font-medium border border-accent/40 shadow-[0_0_12px_hsl(var(--shadow-highlight-color)/0.08)]">{tag}</span>)}
          </div>

          <PixelSeparator />
          {/* TSX 项目介绍组件 */}
          <div className="mt-8">
            <ContentMarkerNavigation>
              <ContentBody>
                <project.Content />
              </ContentBody>
            </ContentMarkerNavigation>
          </div>

          {project.links.length > 0 && (
            <>
              <PixelSeparator />
              {/* 项目演示、源码或文档地址 */}
              <div className="mt-8 flex justify-center">
                <div className="inline-grid grid-cols-1 gap-4 sm:grid-flow-col sm:grid-cols-none sm:auto-cols-fr">
                  {project.links.map((projectLink) => {
                    const isExternal = /^https?:\/\//i.test(projectLink.url);
                    const LinkIcon = projectLink.icon;

                    return (
                      <Button
                        key={`${projectLink.label}-${projectLink.url}`}
                        asChild
                        className="pixel-button w-full py-6 text-lg"
                      >
                        <Link
                          href={projectLink.url}
                          target={isExternal ? "_blank" : undefined}
                          rel={isExternal ? "noopener noreferrer" : undefined}
                          className="flex items-center"
                        >
                          {LinkIcon && <LinkIcon className="mr-2 h-5 w-5" />}
                          {projectLink.label}
                          {isExternal && <ExternalLinkIcon className="ml-2 h-5 w-5" />}
                        </Link>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
