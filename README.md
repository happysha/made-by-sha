# Made by Sha · 沙出品

把日常工作中的好方法，变成人人可用的 AI 技能。

## 01　空海一页纸 · KŪKAI Onepager

把一段项目进展或一组评审建议整理为一张适合发群的高清 PNG 和一页 A4 PDF。模板在本机排版，不调用 AI 绘图服务。用 AI 提炼内容仍会消耗模型用量。

| 项目简报 | 逐项评审 |
| --- | --- |
| [![项目简报](examples/brief.png)](examples/brief.pdf) | [![逐项评审](examples/review.png)](examples/review.pdf) |
| [简报输入](examples/brief.json) · [PDF](examples/brief.pdf) | [评审输入](examples/review.json) · [PDF](examples/review.pdf) |

上面两份材料均为虚构的读书会示例。模板可在输入中更换品牌、日期、标题、列名和来源链接。

### 在 Codex 中使用

将 [kukai-onepager](skills/kukai-onepager) 整个文件夹放进个人技能目录，例如 `~/.codex/skills/`。如果已存在同名技能，先核对差异。打开新对话后可以这样使用。

> 用 $kukai-onepager 把上面的讨论形成一页纸，保留每条建议、判断依据和下一步。

> 用 $kukai-onepager 把这些进展做成一页周报，突出本周结果和待确认事项。

### 直接用本地脚本

在 macOS 上测试过。需要 Node.js、Playwright、Chrome 或 Chromium、中文字体，以及 Poppler 提供的 `pdfinfo` 和 `pdftoppm`。可选的 Python 3 和 pypdf 用于改善部分中文字体下复制文字的效果。已有 Codex 本地依赖时可直接试跑。其他环境可先安装缺少的依赖，例如在本仓库目录用 `npm install --no-save playwright` 后运行 `npx playwright install chromium`。可通过环境变量 `KUKAI_CHROME` 指定浏览器可执行文件。

```sh
node skills/kukai-onepager/scripts/render.cjs examples/brief.json output/brief
node skills/kukai-onepager/scripts/render.cjs examples/review.json output/review
```

把示例 JSON 换成自己的内容。输出前缀不含扩展名。脚本拒绝覆盖已有结果，重新生成时请换一个文件名。内容过多时先压缩文字，程序会保留全部条目，无法在一页内排下时会提示调整。

[查看完整字段说明](skills/kukai-onepager/SKILL.md)
