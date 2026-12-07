"""
Kay's outline, traced from the portrait's points (public/kay/kay-10000.bin), for the figure
standing against the light in the kreative hero. Usage: python3 outline.py [preview.svg]
Prints one SVG path (shoulders 200 wide, arms out to -44 and 244) for src/lib/kayOutline.ts.

The figure is one solid span on every row (afro, face, neck, shoulders), so its edges are the
outermost points of each row, smoothed. The photo crops the shoulders, so below their widest
they carry on down and out.
"""
import os, sys
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
raw = open(f"{here}/../../public/kay/kay-10000.bin", "rb").read()
n, x0, x1, y0, y1 = np.frombuffer(raw[:20], "<f4")
w = np.frombuffer(raw[32:], "<u4")
x = x0 + (w & 2047) / 2047 * (x1 - x0)
y = y0 + ((w >> 11) & 2047) / 2047 * (y1 - y0)

rows = np.linspace(y0, y1, 150)
step = rows[1] - rows[0]
L, R, Y = [], [], []
for r in rows:
    m = np.abs(y - r) < step * 1.1
    if m.sum() < 4:
        continue
    v = np.sort(x[m])
    L.append(v[:2].mean() if len(v) > 8 else v[0])
    R.append(v[-2:].mean() if len(v) > 8 else v[-1])
    Y.append(r)
L, R, Y = map(np.array, (L, R, Y))


def smooth(v, k=7):
    pad = np.pad(v, k // 2, mode="edge")
    med = np.array([np.median(pad[i : i + k]) for i in range(len(v))])
    g = np.exp(-np.linspace(-1.6, 1.6, k) ** 2)
    return np.convolve(np.pad(med, k // 2, mode="edge"), g / g.sum(), mode="valid")


L, R = smooth(L), smooth(R)
wide = int(np.argmax(R - L))
L, R, Y = L[: wide + 1], R[: wide + 1], Y[: wide + 1]
s = 200 / (R[-1] - L[-1])
ox, oy = L[-1], y0
pt = lambda a, b: ((a - ox) * s, (b - oy) * s)
left = [pt(a, b) for a, b in zip(L, Y)][::4]
right = [pt(a, b) for a, b in zip(R, Y)][::4]
h = max(left[-1][1], right[-1][1])
left = [q for q in left if q[1] < h - 8]
right = [q for q in right if q[1] < h - 8]
# the rest of the shoulders, rounding over into the arms
arm = [(8, 2), (22, 16), (33, 40), (40, 76), (44, 130)]
left += [(0 - dx, h + dy) for dx, dy in arm]
right += [(200 + dx, h + dy) for dx, dy in arm]
end = h + 130
pts = left[::-1] + [((left[0][0] + right[0][0]) / 2, -1.5)] + right

# a smooth curve through the points (Catmull-Rom, as cubic Beziers)
d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
for i in range(len(pts) - 1):
    a, b, c, e = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
    c1 = (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)
    c2 = (c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)
    d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {c[0]:.1f} {c[1]:.1f}"
d += "z"
print(d)
print(f"viewBox -44 -3 288 {end + 3:.0f}, {len(d)} bytes", file=sys.stderr)
if len(sys.argv) > 1:
    dots = "".join(f'<circle cx="{(a-ox)*s:.1f}" cy="{(b-oy)*s:.1f}" r=".5" fill="#6fd3ff"/>' for a, b in zip(x[::2], y[::2]))
    open(sys.argv[1], "w").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -20 620 {end+20:.0f}" width="1240"><rect x="-50" y="-20" width="620" height="500" fill="#c9622f"/>'
        f'<path d="{d}" fill="#1a0c07" stroke="#ffdca8"/>{dots}<g transform="translate(310 0)"><path d="{d}" fill="#1a0c07" stroke="#ffdca8"/></g></svg>'
    )
