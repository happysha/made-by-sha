#!/usr/bin/env python3
"""Rectify one photographed slide using four supplied pixel-edge coordinates."""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps


def projection(points, size, bounds):
    """Map output edges to a convex source quad (TL, TR, BR, BL)."""
    w, h = size
    if min(w, h) < 2 or w * h > 40_000_000:
        raise ValueError("请选择有效的课件尺寸，单张不超过 4000 万像素")
    if not all(0 <= x <= bounds[0] and 0 <= y <= bounds[1] for x, y in points):
        raise ValueError(f"四角越界，请核对转正后尺寸 {bounds}")
    for i in range(4):
        x, y = points[i]
        a, b = points[(i + 1) % 4]
        c, d = points[(i + 2) % 4]
        if (a-x)*(d-b) <= (b-y)*(c-a):
            raise ValueError("四角须构成凸四边形，按左上、右上、右下、左下排列")
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = points
    ax, ay = x1-x2, y1-y2
    bx, by = x3-x2, y3-y2
    dx, dy = x0-x1+x2-x3, y0-y1+y2-y3
    det = ax*by - bx*ay
    g = (dx*by - bx*dy) / det
    k = (ax*dy - dx*ay) / det
    return ((x1*(1+g)-x0)/w, (x3*(1+k)-x0)/h, x0,
            (y1*(1+g)-y0)/w, (y3*(1+k)-y0)/h, y0, g/w, k/h)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--corners", type=int, required=True, nargs=8,
                        help="转正后的像素坐标，左上、右上、右下、左下")
    parser.add_argument("--size", type=int, required=True, nargs=2, metavar=("WIDTH", "HEIGHT"))
    parser.add_argument("--sharpen", action="store_true", help="轻度锐化")
    args = parser.parse_args()
    fmt = {".jpg": "JPEG", ".jpeg": "JPEG", ".png": "PNG"}.get(args.output.suffix.lower())
    if not fmt:
        parser.error("输出文件需为 PNG 或 JPEG")
    try:
        if args.output.exists() or args.output.is_symlink():
            raise FileExistsError("目标文件已存在，请另选路径")
        points = list(zip(args.corners[::2], args.corners[1::2]))
        size = tuple(args.size)
        with Image.open(args.source) as src:
            im = ImageOps.exif_transpose(src).convert("RGB")
        coeffs = projection(points, size, im.size)
        result = im.transform(size, Image.Transform.PERSPECTIVE, coeffs,
                              resample=Image.Resampling.BICUBIC)
        if args.sharpen:
            result = result.filter(ImageFilter.UnsharpMask(radius=1.4, percent=80, threshold=4))
        result.info.clear()
        data = BytesIO()
        result.save(data, format=fmt, **({"quality": 95, "subsampling": 0} if fmt == "JPEG" else {}))
        args.output.parent.mkdir(exist_ok=True, parents=True)
        with args.output.open("xb") as stream:
            stream.write(data.getbuffer())
    except (OSError, ValueError, Image.DecompressionBombError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
