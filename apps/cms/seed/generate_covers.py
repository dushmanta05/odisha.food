#!/usr/bin/env python3
"""Generate illustrative cover cards for seed foods (not photographs)."""

from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
FOODS = json.loads((ROOT / "data" / "foods.json").read_text(encoding="utf-8"))
OUT = ROOT / "media" / "foods"

LATIN_SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
LATIN_SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
ODIA_SANS = "/usr/share/fonts/truetype/noto/NotoSansOriya-Bold.ttf"

CREAM = (246, 235, 214)
CATEGORY_COLORS = {
    "sweet": (124, 45, 45),
    "snack": (166, 82, 43),
    "main": (63, 90, 69),
    "rice": (154, 106, 30),
    "dal": (138, 75, 36),
    "festive": (47, 74, 109),
    "tribal": (74, 84, 48),
}
WIDTH, HEIGHT = 1200, 800


def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.RAQM)


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, max_width: int):
    lines = []
    current = ""
    for word in text.split():
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=fnt) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def fit_title(draw: ImageDraw.ImageDraw, text: str, max_width: int, start: int, minimum: int):
    for size in range(start, minimum - 1, -2):
        fnt = font(LATIN_SERIF, size)
        lines = wrap_lines(draw, text, fnt, max_width)
        if len(lines) <= 2 and all(draw.textlength(line, font=fnt) <= max_width for line in lines):
            return fnt, lines
    fnt = font(LATIN_SERIF, minimum)
    return fnt, wrap_lines(draw, text, fnt, max_width)[:2]


def draw_wheel(draw: ImageDraw.ImageDraw, cx: int, cy: int, tint, line) -> None:
    for radius, width in ((238, 6), (196, 3), (120, 4), (40, 5)):
        draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=line, width=width)
    for i in range(24):
        angle = i * (math.pi / 12)
        inner = 120 if i % 2 == 0 else 196
        outer = 238
        x1, y1 = cx + math.cos(angle) * inner, cy + math.sin(angle) * inner
        x2, y2 = cx + math.cos(angle) * outer, cy + math.sin(angle) * outer
        draw.line((x1, y1, x2, y2), fill=line, width=4 if i % 2 == 0 else 2)
    for i in range(12):
        angle = i * (math.pi / 6) + math.pi / 12
        x1, y1 = cx + math.cos(angle) * 40, cy + math.sin(angle) * 40
        x2, y2 = cx + math.cos(angle) * 120, cy + math.sin(angle) * 120
        draw.line((x1, y1, x2, y2), fill=line, width=2)
    draw.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=tint)


def draw_cover(food: dict) -> None:
    bg = CATEGORY_COLORS.get(food["category"], (90, 58, 42))
    tint = mix(bg, CREAM, 0.16)
    line = mix(bg, CREAM, 0.42)
    image = Image.new("RGB", (WIDTH, HEIGHT), bg)
    draw = ImageDraw.Draw(image)

    draw.polygon([(0, 0), (330, 0), (0, 230)], fill=tint)
    draw.polygon([(WIDTH, HEIGHT), (WIDTH - 340, HEIGHT), (WIDTH, HEIGHT - 230)], fill=tint)

    for x in range(64, WIDTH - 64, 36):
        draw.polygon([(x, 48), (x + 12, 60), (x, 72), (x - 12, 60)], outline=line)
        draw.polygon([(x, HEIGHT - 72), (x + 12, HEIGHT - 60), (x, HEIGHT - 48), (x - 12, HEIGHT - 60)], outline=line)
    draw.line((64, 88, WIDTH - 64, 88), fill=line, width=2)
    draw.line((64, HEIGHT - 88, WIDTH - 64, HEIGHT - 88), fill=line, width=2)

    draw_wheel(draw, 935, 400, tint, line)

    left = 92
    text_width = 600
    draw.text((left, 150), "ODISHA FOOD  /  HERITAGE ATLAS", font=font(LATIN_SANS, 20), fill=line)
    draw.text((left, 190), food["category"].upper(), font=font(LATIN_SANS, 24), fill=CREAM)

    title_font, lines = fit_title(draw, food["name"], text_width, 84, 52)
    line_height = title_font.size + 10
    y = 300 if len(lines) == 1 else 268
    for title_line in lines:
        draw.text((left, y), title_line, font=title_font, fill=CREAM)
        y += line_height

    odia_font = font(ODIA_SANS, 62)
    y += 18
    draw.text((left, y), food["name_odia"], font=odia_font, fill=CREAM)

    draw.text(
        (left, HEIGHT - 150),
        "ILLUSTRATIVE COVER",
        font=font(LATIN_SANS, 18),
        fill=line,
    )
    draw.line((left, HEIGHT - 118, left + 120, HEIGHT - 118), fill=line, width=3)

    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / food["cover"]
    image.save(target, format="PNG", optimize=True)


def main() -> None:
    for food in FOODS:
        draw_cover(food)
    print(f"generated {len(FOODS)} covers in {OUT}")


if __name__ == "__main__":
    main()
