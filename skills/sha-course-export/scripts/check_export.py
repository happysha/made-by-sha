#!/usr/bin/env python3
"""Read-only structure checks for a five-part course export. Requires Pillow and pypdf."""
import argparse
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

try:
    from PIL import Image
    from pypdf import PdfReader
except ImportError as exc:
    raise SystemExit("需要 Pillow 和 pypdf，请选用已安装这两项的 Python 环境。") from exc


def require(ok, message):
    if not ok:
        raise ValueError(message)


def local_file(root, path):
    require(path.is_file() and root in path.resolve().parents, f"文件缺失或越界 {path.name}")
    require(path.stat().st_size > 0, f"空文件 {path.name}")
    return path


def picture(path, kind=""):
    with Image.open(path) as im:
        w, h = im.size
        if kind:
            require(im.format == "PNG", "需要实际的 PNG 图像")
        if kind in ("04", "05"):
            require((w, h) == (2480, 3508), f"A4 图尺寸不符 {w}×{h}")
            dpi = im.info.get("dpi")
            require(dpi and all(abs(v - 300) <= 2 for v in dpi), "请核对 300 dpi 元数据")
        if kind == "03":
            require(h > w, "全景长图应为连续竖图")
        im.verify()
    return f"{w}×{h}"


def pdf_pages(path, poster=False):
    with path.open("rb") as f:
        pdf = PdfReader(f)
        n = len(pdf.pages)
        require(n > 0, "空 PDF")
        if poster:
            require(n == 1, "A4 打印版应为单页")
            page = pdf.pages[0]
            dims = [float(page.mediabox.width), float(page.mediabox.height)]
            if page.rotation % 180:
                dims.reverse()
            require(abs(dims[0]-595.28) < 2 and abs(dims[1]-841.89) < 2, "不是 A4 竖版")
        else:
            require(any((p.extract_text() or "").strip() for p in pdf.pages), "PDF 缺可检索文字")
        return n


def documents(root, files):
    with ZipFile(files[".docx"]) as z:
        doc = ET.fromstring(z.read("word/document.xml"))
        require(any((n.text or "").strip() for n in doc.iter() if n.tag.endswith("}t")), "Word 缺正文")
        drawings = len(doc.findall(".//{*}blip"))
    text = files[".md"].read_text(encoding="utf-8-sig")
    require(re.search(r"(?m)^#\s+\S", text), "Markdown 缺主标题")
    body = re.sub(r"(?ms)^\x60{3}.*?^\x60{3}[ \t]*$", "", text)
    links = re.findall(r"!\[[^\]\n]*\]\((?:<([^>\n]+)>|([^\s)\n]+))(?:\s+\"[^\"]*\")?\)", body)
    require(len(links) == body.count("!["), "请核对 Markdown 图片语法")
    for wrapped, raw in links:
        url = urlsplit(wrapped or raw)
        target = Path(unquote(url.path))
        require(not (url.scheme or url.netloc or target.is_absolute() or ".." in target.parts),
                "图片必须在 Export 中使用相对路径")
        picture(local_file(root, root / target))
    require(len(links) == drawings, f"图数不一致，Word {drawings}，Markdown {len(links)}")
    return f"PDF {pdf_pages(files['.pdf'])} 页，配图 {drawings} 张"


def check(root):
    require(root.is_dir(), "请选择实际的 Export 目录")
    entries = [p for p in root.iterdir() if not p.name.startswith((".", "~$"))]
    failures = 0
    for num, label in enumerate(("课堂图文笔记", "后续执行方案", "课程全景长图",
                                 "课程总结图-A4", "执行方案全景图-A4"), 1):
        key = f"{num:02d}"
        try:
            group = [p for p in entries if p.name.startswith(key+" ")]
            expected = {".docx", ".pdf", ".md"} if num < 3 else {".png"}
            require(len(group) == len(expected) and {p.suffix for p in group} == expected,
                    "缺格式或存在多个同序号候选，请核对，不要直接删除")
            require(len({p.stem for p in group}) == 1 and group[0].stem.endswith(label),
                    "基名或尾缀不一致")
            files = {p.suffix: local_file(root, p) for p in group}
            if num < 3:
                result = documents(root, files)
            else:
                result = picture(files[".png"], key)
                if num >= 4:
                    pdf_pages(local_file(root, root / "打印版" / (group[0].stem + ".pdf")), True)
                    result += "，单页打印版"
            print(key, label, result)
        except Exception as exc:
            print(key, "待核", str(exc), file=sys.stderr)
            failures += 1
    print("仅检查结构，仍需逐页核对内容、来源和版面。")
    return int(failures > 0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    sys.exit(check(parser.parse_args().directory.expanduser().resolve()))
