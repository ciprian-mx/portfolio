"""Turn the raw captures in tools/.shots/ into the web images used by the postcards.

    python tools/optimize-shots.py

For every <slug> it writes to public/sites/:
    <slug>.webp        desktop view, 1120x700  (postcard front + lightbox)
    <slug>-long.webp   the top of the full page, 640 wide  (scrolls on hover)
    <slug>-m.webp      phone view, 390x844
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "tools" / ".shots"
OUT = ROOT / "public" / "sites"
OUT.mkdir(parents=True, exist_ok=True)


def save(img: Image.Image, path: Path, quality: int) -> None:
    img.save(path, "WEBP", quality=quality, method=6)
    print(f"  {path.relative_to(ROOT)}  {img.size[0]}x{img.size[1]}  {path.stat().st_size // 1024} KB")


for desktop in sorted(RAW.glob("*.png")):
    name = desktop.stem
    if name.endswith("-long") or name.endswith("-m"):
        continue
    print(name)
    img = Image.open(desktop).convert("RGB")
    # a few sites leave a sliver of white at the right edge in headless mode
    img = img.crop((0, 0, min(img.width, 1424), img.height)).resize((1120, 700), Image.LANCZOS)
    save(img, OUT / f"{name}.webp", 80)

    long_path = RAW / f"{name}-long.png"
    if long_path.exists():
        img = Image.open(long_path).convert("RGB")
        img = img.crop((0, 0, min(img.width, 1424), img.height))
        w = 640
        h = round(img.height * w / img.width)
        save(img.resize((w, h), Image.LANCZOS), OUT / f"{name}-long.webp", 68)

    m_path = RAW / f"{name}-m.png"
    if m_path.exists():
        img = Image.open(m_path).convert("RGB").resize((390, 844), Image.LANCZOS)
        save(img, OUT / f"{name}-m.webp", 78)
