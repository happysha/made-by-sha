"""Rebuild the two GitHub Pages downloads from their public, tracked files."""
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "docs" / "downloads"
FILES = {
    "sha-onepager": ["SKILL.md", "agents/openai.yaml", "assets/onepager.css",
                      "scripts/normalize.py", "scripts/render.cjs", "scripts/release.cjs"],
    "sha-course-export": ["SKILL.md", "agents/openai.yaml", "references/layout.md",
                          "scripts/check_export.py", "scripts/rectify_slide.py"],
}


def package(name, files):
    folder = ROOT / "skills" / name
    tracked = subprocess.check_output(["git", "ls-files", "-z", "--", "."], cwd=folder)
    if set(tracked.decode().split("\0")[:-1]) != set(files):
        raise ValueError(f"Review the public file list before packaging {name}")
    target = DEST / (name + ".zip")
    tmp = target.with_suffix(".tmp")
    with ZipFile(tmp, "w") as archive:
        for rel in files:
            src = folder / rel
            if src.resolve() != src:
                raise ValueError(f"Refusing symlink {src}")
            entry = ZipInfo(name + "/" + rel)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, src.read_bytes(), compress_type=ZIP_DEFLATED)
    with ZipFile(tmp) as archive:
        for rel in files:
            if archive.read(name + "/" + rel) != (folder / rel).read_bytes():
                raise ValueError(f"Content mismatch in {rel}")
    tmp.replace(target)
    print(target.name, target.stat().st_size, "bytes")


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    for skill, entries in FILES.items():
        package(skill, entries)
