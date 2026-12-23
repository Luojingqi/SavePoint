# SavePoint

一个可以自己布置的像素风个人网站。在这里写下冒险日志、展示作品，也可以把常用的小工具放进背包。

![alt text](image.png)
![alt text](image-1.png)  
![alt text](image-2.png)
拥有春夏秋冬四个季节以及亮暗主体的主页像素首屏，点击太阳/月亮切换季节，默认跟随系统时间。

## 工具页  
![alt text](image-3.png)  
  
## 项目存档页
![alt text](image-4.png)

## 文章页  
![alt text](image-5.png)
  
## 随时写一篇博客并公开  
![alt text](image-6.png)  

## 本地运行

使用 Node.js 20.9 或更高版本，在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 http://localhost:3000 。首页、文章合集、项目和工具均有示例。

## 换成自己的内容

1. 修改 `lib/site-config.ts` 中的站名、作者、简介、域名、邮箱和 GitHub 地址。
2. 替换 `public/site-icon.png` 和 `public/images/about.webp`。图标引用位于 `components/about-section.tsx`。
3. 新增文章等：从下表对应目录复制示例 `_template`，按照如下规则重命名文件夹，填写内部 `manifest.ts`文件，把需要展示的内容设为 `ContentStatus.Enabled`。

| 内容 | 目录 | 新目录示例 |
| --- | --- | --- |
| 文章 | lib/articles | 2026-03-01-0-春日散步 |
| 合集 | lib/articles/collections | field-notes |
| 项目 | lib/projects | 70-Weather |
| 工具 | lib/tools/modules | 50-text-counter |

文章和项目在 `content.mdx` 编写正文，封面放在同一目录。工具在 `content.tsx` 导出工作区组件。删除示例文章时同步更新或移除 `collections/start`。隐藏内容仍可通过链接访问，切勿把私人资料提交到公开仓库。

运行 `npm run generate` 更新目录。开发和构建命令会自动执行这一步，无需手改 generated 文件。

## 静态部署

执行 `npm run build` 后，将 `out/` 的内容发布到站点根目录。静态服务需支持将无扩展名的请求映射到对应的 .html 文件。

## 许可

项目采用 [MIT 许可](LICENSE)。随附的 Fusion Pixel 字体遵循[字体许可](public/fonts/fusion-pixel/OFL.txt)。
