import { PixelHero } from "@/components/pixel-hero";
import { PixelSeparator } from "@/components/pixel-separator";
import { ArticleCard } from "@/components/article-card";
import { ProjectCard } from "@/components/project-card";
import { ToolGrid } from "@/components/tool-grid";
import { CardReveal } from "@/components/card-reveal";
import { ContentContinuationPreview } from "@/components/content-continuation-preview";
import { HomeScrollSnap } from "@/components/home-scroll-snap";

import { articlesList as allArticles } from "@/lib/articles";
import { projectsList as allProjects } from "@/lib/projects";
import { toolsList as allTools } from "@/lib/tools";

const featuredArticles = allArticles.slice(0, 3);
const featuredProjects = allProjects.slice(0, 2);
const remainingArticles = allArticles.slice(featuredArticles.length);
const remainingProjects = allProjects.slice(featuredProjects.length);

export default function Home() {
  return (
    <HomeScrollSnap>

      <PixelHero />

      <PixelSeparator />

      {/* 实用工具 */}
      <section className="home-scroll-snap-section container mx-auto px-4 py-12 md:py-14">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-baseline gap-3">
              <h2 className="text-2xl font-bold md:text-3xl">喵喵工具</h2>
              <span
                className="text-sm leading-6 text-muted-foreground"
                aria-label={`共 ${allTools.length} 个工具`}
              >
                {String(allTools.length).padStart(2, "0")} Tools
              </span>
            </div>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              {/* 无需安装，打开即可使用的网页小工具。 */}
            </p>
          </div>
        </div>

        <ToolGrid tools={allTools} showCardBackgrounds />
      </section>

      <PixelSeparator />

      {/* 项目 */}
      <section className="home-scroll-snap-section container mx-auto px-4 py-12 md:py-14">
        <div className="mb-8 flex items-baseline gap-3">
          <h2 className="text-2xl font-bold md:text-3xl">项目存档</h2>
          <span
            className="text-sm leading-6 text-muted-foreground"
            aria-label={`当前展示 ${featuredProjects.length} 个，共 ${allProjects.length} 个项目`}
          >
            {featuredProjects.length} / {allProjects.length} Projects
          </span>
        </div>
        
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
          {featuredProjects.map((project, index) => (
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

        <ContentContinuationPreview
          href="/projects"
          message={`探索其余 ${remainingProjects.length} 个项目`}
          actionLabel="进入项目存档"
          previewImageUrls={remainingProjects.map((project) => project.imageUrl)}
        />
      </section>
      
      <PixelSeparator />

      {/* 文章 */}
      <section className="home-scroll-snap-section container mx-auto px-4 py-12 md:py-14">
        <div className="mb-8 flex items-baseline gap-3">
          <h2 className="text-2xl font-bold md:text-3xl">最近文章</h2>
          <span
            className="text-sm leading-6 text-muted-foreground"
            aria-label={`当前展示 ${featuredArticles.length} 篇，共 ${allArticles.length} 篇文章`}
          >
            {featuredArticles.length} / {allArticles.length} Articles
          </span>
        </div>
        
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredArticles.map((article, index) => (
            <CardReveal key={article.slug} index={index}>
              <ArticleCard
                title={article.title}
                excerpt={article.excerpt}
                slug={article.slug}
                date={article.date}
                imageUrl={article.imageUrl}
                imageAlt={article.imageAlt}
                cardImageScale={article.cardImageScale}
                tags={article.tags}
                compact
              />
            </CardReveal>
          ))}
        </div>

        <ContentContinuationPreview
          href="/articles"
          message={`阅读另外 ${remainingArticles.length} 篇文章`}
          actionLabel="预览全部文章"
          previewImageUrls={remainingArticles.map((article) => article.imageUrl)}
        />
      </section>

    </HomeScrollSnap>
  );
}
