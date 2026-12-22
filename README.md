# Made by Sha · 沙出品

把日常工作中的好方法，变成人人可用的 AI 技能。

[浏览沙出品网站](https://happysha.github.io/made-by-sha/) · [一页纸简报](https://happysha.github.io/made-by-sha/onepager/) · [课程终稿五件套](https://happysha.github.io/made-by-sha/course-export/)

## 01　一页纸简报

把项目进展、评审意见或版本更新整理成一张高清 PNG 和一页 A4 PDF。可附独立的微信配文。排版在本机完成，无需调用绘图服务。使用 AI 整理材料仍会消耗模型用量。

| 项目简报 | 逐项评审 | 版本复盘 |
| --- | --- | --- |
| [![项目简报](examples/brief.png)](examples/brief.pdf) | [![逐项评审](examples/review.png)](examples/review.pdf) | [![版本复盘](examples/release.png)](examples/release.pdf) |
| [简报输入](examples/brief.json) · [PDF](examples/brief.pdf) | [评审输入](examples/review.json) · [PDF](examples/review.pdf) | [复盘输入](examples/release.json) · [PDF](examples/release.pdf) · [配文](examples/release-微信配文.txt) |

三个示例都使用虚构的读书会材料。复盘版会计算新旧版本的耗时差和相对变化，展示各模块的实际影响与验证步骤。默认不带标志、署名、二维码或预设业务网址。公开分享前请自行核对输入中的敏感信息。

### 在 Codex 中使用

将 [sha-onepager](skills/sha-onepager) 整个文件夹放进个人技能目录，例如 `~/.codex/skills/`。如果已存在同名技能，先核对差异。打开新对话后可以这样使用。

> 用 $sha-onepager 把上面的讨论形成一页纸，保留每条建议、判断依据和下一步。

> 用 $sha-onepager 把这些进展做成一页周报，突出本周结果和待确认事项。

> 用 $sha-onepager 做一页版本复盘，列出各模块变化、同口径耗时对比和复审流程，另附一段适合发群的配文。

### 直接用本地脚本

在 macOS 上测试过。需要 Node.js、Playwright、Chrome 或 Chromium、中文字体，以及 Poppler 提供的 `pdfinfo` 和 `pdftoppm`。可选的 Python 3 和 pypdf 用于改善部分中文字体下复制文字的效果。已有 Codex 本地依赖时可直接试跑。其他环境可先安装缺少的依赖，例如在本仓库目录用 `npm install --no-save playwright` 后运行 `npx playwright install chromium`。可通过环境变量 `SHA_ONEPAGER_CHROME` 指定浏览器可执行文件。

```sh
node skills/sha-onepager/scripts/render.cjs examples/brief.json output/brief
node skills/sha-onepager/scripts/render.cjs examples/review.json output/review
node skills/sha-onepager/scripts/render.cjs examples/release.json output/release
```

把示例 JSON 换成自己的内容。输出前缀不含扩展名。脚本拒绝覆盖已有结果，重新生成时请换一个文件名。内容过多时先压缩文字，程序会保留全部条目，无法在一页内排下时会提示调整。

[查看完整字段说明](skills/sha-onepager/SKILL.md)

## 02　课程终稿五件套 · Sha Course Export

把课件、课堂录音或转写整理成一篇第一人称图文长文，再把后续应用单独写成执行方案。课程目录的 `Export/` 里有五类成果。

| 内容 | 格式 |
| --- | --- |
| 课堂图文笔记、后续执行方案 | 各一份 Word、PDF 和 Markdown |
| 课程全景长图 | 连续竖版 PNG |
| 课程总结图、执行方案全景图 | 各一张 A4 竖版 PNG，另附单页打印 PDF |

把 [sha-course-export](skills/sha-course-export) 整个文件夹放入个人技能目录，例如 `~/.codex/skills/`。新开对话，附上材料或指定可访问的课程文件夹。

> 用 $sha-course-export 整理这门课的五项终稿，执行方案结合我们读书会的每周共读安排。

> 用 $sha-course-export 只更新执行方案和对应的 A4 图，保留其他文件。

技能提供跨对话可复用的整理规则和[版式规范](skills/sha-course-export/references/layout.md)。文档与图片由 AI 结合当前环境的工具制作。默认保留原件、模板和 SOP，清理旧版需单独授权。

安装 Pillow 和 pypdf 后，可用 Python 3.9 或更高版本运行只读结构检查。内容覆盖、讲解对应和版面仍需核实。

```sh
python3 skills/sha-course-export/scripts/check_export.py "/path/to/course/Export"
```

## 网站维护

GitHub Pages 从 `main` 的 `/docs` 发布。修改技能后，在仓库根目录运行 `python3 tools/package_skills.py` 重建两个独立下载包，将变更的 ZIP 和技能文件一起提交。若技能文件有增减，先审阅打包清单。网页只使用公开示例或虚构内容。
