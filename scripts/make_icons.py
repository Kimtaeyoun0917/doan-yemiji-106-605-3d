#!/usr/bin/env python3
"""도안 예미지 106동 605호 3D 집 모델 PWA 아이콘 생성.

아이콘: 짙은 남색 배경 위에 아이소메트릭 3D 평면(원목 마루 + 흰 벽 + 작은 가구)과 '605' 번호판.
- icons/icon-192.png, icons/icon-512.png            : purpose any
- icons/icon-maskable-192.png, -512.png             : purpose maskable (안전 영역 안쪽에 배치)

실행: python3 scripts/make_icons.py   (저장소 루트 기준)
"""
import os
from PIL import Image, ImageDraw

BG_TOP = (34, 52, 72)      # #223448
BG_BOTTOM = (11, 17, 25)   # #0b1119
WOOD = (214, 158, 92)      # #d69e5c
WOOD_D = (168, 118, 64)
WOOD_DD = (122, 84, 44)
WALL_L = (243, 238, 228)   # 밝은 벽
WALL_R = (208, 200, 186)   # 그늘진 벽
AMBER = (255, 196, 104)

SS = 4  # supersampling


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    w, h = size
    strip = Image.new("RGB", (1, h))
    px = strip.load()
    for y in range(h):
        px[0, y] = lerp(top, bottom, y / max(1, h - 1))
    return strip.resize((w, h), Image.BILINEAR).convert("RGBA")


def draw_icon(size, scale=1.0):
    s = size * SS
    img = gradient((s, s), BG_TOP, BG_BOTTOM)
    d = ImageDraw.Draw(img, "RGBA")

    k = scale
    cx = s / 2
    cy = s / 2

    def X(v):
        return cx + (v - 0.5) * s * k

    def Y(v):
        return cy + (v - 0.5) * s * k

    def P(pts, **kw):
        d.polygon([(X(x), Y(y)) for x, y in pts], **kw)

    def L(pts, **kw):
        d.line([(X(x), Y(y)) for x, y in pts], **kw)

    # 등각 좌표: 바닥은 u(→오른쪽 아래), v(→왼쪽 아래), h(→위)
    BX, BY = 0.50, 0.300
    UX, UY = 0.365, 0.210
    VX, VY = -0.365, 0.210
    HZ = 0.36

    def pt(u, v, h=0.0):
        return (BX + UX * u + VX * v, BY + UY * u + VY * v - HZ * h)

    def poly(uvh_list, **kw):
        P([pt(*q) for q in uvh_list], **kw)

    WH = 0.72          # 벽 높이 (h 단위)
    T = 0.16           # 바닥 슬래브 두께

    # 슬래브 옆면 (왼쪽: v=1 면, 오른쪽: u=1 면)
    poly([(0, 1, 0), (1, 1, 0), (1, 1, -T), (0, 1, -T)], fill=WOOD_DD + (255,))
    poly([(1, 0, 0), (1, 1, 0), (1, 1, -T), (1, 0, -T)], fill=WOOD_D + (255,))
    # 바닥
    poly([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], fill=WOOD + (255,))
    # 마루 결 (u 방향 줄무늬)
    for i in range(1, 8):
        v = i / 8.0
        L([pt(0.02, v, 0), pt(0.98, v, 0)], fill=(150, 100, 50, 80), width=max(1, int(0.0035 * s * k)))
    # 바닥 테두리
    L([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(0, 1, 0), pt(0, 0, 0)],
      fill=WOOD_DD + (255,), width=max(2, int(0.009 * s * k)))

    # 뒤쪽 두 벽: 왼벽(v축, u=0), 오른벽(u축, v=0)
    poly([(0, 0, 0), (0, 1, 0), (0, 1, WH), (0, 0, WH)], fill=WALL_L + (255,))
    poly([(0, 0, 0), (1, 0, 0), (1, 0, WH), (0, 0, WH)], fill=WALL_R + (255,))
    # 벽 상단
    L([pt(0, 1, WH), pt(0, 0, WH), pt(1, 0, WH)], fill=(255, 252, 246, 255),
      width=max(3, int(0.016 * s * k)), joint="curve")

    # 창문 (뒤 벽면에 파란 유리)
    poly([(0.015, 0.18, 0.26), (0.015, 0.44, 0.26), (0.015, 0.44, 0.60), (0.015, 0.18, 0.60)],
         fill=(150, 205, 232, 255))
    poly([(0.18, 0.015, 0.26), (0.44, 0.015, 0.26), (0.44, 0.015, 0.60), (0.18, 0.015, 0.60)],
         fill=(150, 205, 232, 255))

    # 등각 박스: 보이는 면(왼쪽 v=v1, 오른쪽 u=u1, 윗면)
    def box(u0, u1, v0, v1, h0, h1, top, left, right):
        poly([(u0, v1, h0), (u1, v1, h0), (u1, v1, h1), (u0, v1, h1)], fill=left + (255,))
        poly([(u1, v0, h0), (u1, v1, h0), (u1, v1, h1), (u1, v0, h1)], fill=right + (255,))
        poly([(u0, v0, h1), (u1, v0, h1), (u1, v1, h1), (u0, v1, h1)], fill=top + (255,))

    # 식탁 (오른쪽 위 구역)
    box(0.56, 0.80, 0.10, 0.30, 0.0, 0.20, (196, 150, 98), (150, 110, 66), (124, 90, 52))
    # 침대 (왼쪽 방): 프레임 + 매트리스 + 블루 이불
    box(0.10, 0.42, 0.42, 0.86, 0.0, 0.10, (250, 250, 248), (206, 212, 220), (172, 180, 192))
    box(0.10, 0.42, 0.66, 0.86, 0.10, 0.145, (124, 160, 196), (96, 128, 162), (78, 106, 138))
    box(0.13, 0.39, 0.46, 0.58, 0.145, 0.175, (255, 255, 255), (226, 230, 235), (204, 210, 219))
    # 소파 (거실, 아래쪽)
    box(0.52, 0.86, 0.56, 0.76, 0.0, 0.06, (128, 146, 168), (98, 114, 134), (78, 92, 112))
    box(0.52, 0.86, 0.56, 0.63, 0.06, 0.20, (128, 146, 168), (98, 114, 134), (78, 92, 112))

    # '605' 번호판 (하단 중앙)
    plate_w, plate_h = 0.28, 0.115
    px0, py0 = 0.5 - plate_w / 2, 0.895 - plate_h / 2
    d.rounded_rectangle([X(px0), Y(py0), X(px0 + plate_w), Y(py0 + plate_h)],
                        radius=0.03 * s * k, fill=(20, 28, 40, 240))
    d.rounded_rectangle([X(px0), Y(py0), X(px0 + plate_w), Y(py0 + plate_h)],
                        radius=0.03 * s * k, outline=AMBER + (255,), width=max(2, int(0.009 * s * k)))
    try:
        from PIL import ImageFont
        fsize = max(8, int(0.078 * s * k))
        font = None
        for fp in [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]:
            if os.path.exists(fp):
                font = ImageFont.truetype(fp, fsize)
                break
        if font is not None:
            d.text((X(0.5), Y(0.895)), "605", font=font, fill=AMBER + (255,), anchor="mm")
    except Exception:
        pass

    return img.resize((size, size), Image.LANCZOS).convert("RGB")


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, "icons")
    os.makedirs(out, exist_ok=True)
    specs = [
        ("icon-192.png", 192, 1.0),
        ("icon-512.png", 512, 1.0),
        ("icon-maskable-192.png", 192, 0.78),
        ("icon-maskable-512.png", 512, 0.78),
    ]
    for name, size, scale in specs:
        im = draw_icon(size, scale)
        im.save(os.path.join(out, name), "PNG", optimize=True)
        print("wrote", name, im.size)


if __name__ == "__main__":
    main()
