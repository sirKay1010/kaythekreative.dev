# Engineering's frame-lands loop with "kreative" in Condiment, as in the kit's two-colour-both-fonts wordmark.
# Built only from the kit's own files: the engineering loop (logo, frame, "kaythe" in Big Shoulders) and the photo
# and film loop's Condiment "k" and "reative", placed where the both-fonts wordmark puts them. Measured outlines
# (getBBox, in Edge) are in outlines.json.
#   python3 scripts/brand/both-fonts.py scripts/brand/outlines.json <kit>/motion public/brand/motion
import json, re, sys
B = json.load(open(sys.argv[1]))
pub, out = sys.argv[2], sys.argv[3]  # the kit's motion folder, and where the new files go
E, P, W = B["frame-lands-motion-engineering"], B["frame-lands-motion-photo-and-film"], B["both"]
r = lambda b: b[0] + b[2]
# both-fonts wordmark -> engineering loop: match "kaythe"
ex0, ex1 = E["k1"][0], r(E["aythe"])
s1 = (ex1 - ex0) / W["kaythe"][2]
s1h = (max(E["k1"][1] + E["k1"][3], E["aythe"][1] + E["aythe"][3]) - E["k1"][1]) / W["kaythe"][3]
t1x, t1y = ex0 - s1 * W["kaythe"][0], E["k1"][1] - s1 * W["kaythe"][1]
tgt = [s1 * W["kreative"][0] + t1x, s1 * W["kreative"][1] + t1y, s1 * W["kreative"][2], s1 * W["kreative"][3]]
# photo and film's Condiment k + reative -> that place
px0, px1 = P["k2"][0], r(P["reative"])
py0 = min(P["k2"][1], P["reative"][1]); py1 = max(P["k2"][1] + P["k2"][3], P["reative"][1] + P["reative"][3])
s2 = tgt[2] / (px1 - px0); s2h = tgt[3] / (py1 - py0)
t2x, t2y = tgt[0] - s2 * px0, tgt[1] - s2 * py0
print(f"s1 {s1:.5f} (height {s1h:.5f})  s2 {s2:.5f} (height {s2h:.5f})  t1 {t1x:.2f},{t1y:.2f}  t2 {t2x:.2f},{t2y:.2f}")
new_rl, new_rr = s2 * P["reative"][0] + t2x, s2 * r(P["reative"]) + t2x
old_rl, old_rr = E["reative"][0], r(E["reative"])
d = new_rr - old_rr  # how much shorter the name ends
gap = old_rl + 128.68 - 377.5  # reative's ink clear of the frame at the K stop, as the kit has it
a10k = round(377.5 + gap - new_rl, 2)
dk = (new_rl + a10k + (new_rr - new_rl)) - (old_rr + 128.68)
vals = {"a10k": a10k, "a14w": round(521.51 + d, 2), "a16f": round(-264.41 - d / 2, 2), "a16k": round(-307.91 - dk / 2, 2), "a16w": round(-243.37 - d / 2, 2)}
half = round((600.06 + dk + 12.77) / 2, 2)
print("name ends", round(d, 2), "K stop", round(dk, 2), vals, "viewBox half", half)
pk = re.search(r'<g class="a6" opacity="1"><path d="([^"]+)"', open(f"{pub}/frame-lands-motion-photo-and-film.svg").read()).group(1)
pr = re.search(r'<g class="a10" transform="translate\(0 0\)"><path d="([^"]+)"', open(f"{pub}/frame-lands-motion-photo-and-film.svg").read()).group(1)
m = f"matrix({s2:.5f} 0 0 {s2:.5f} {t2x:.3f} {t2y:.3f})"
def kf(t, name, pcts, fn):
    blk = re.search(r"@keyframes " + name + r"\{.*?\}\}", t).group(0)
    nb = blk
    for p in pcts:
        nb = re.sub(p.replace(".", r"\.") + r"%\{transform:translate\(([-\d.]+)px,([-\d.]+)px\)\}", lambda mm: f"{p}%{{transform:translate({fn(float(mm.group(1)))}px,{mm.group(2)}px)}}", nb)
    assert nb != blk, name
    return t.replace(blk, nb)
for suf in ["", "-light"]:
    t = open(f"{pub}/frame-lands-motion-engineering{suf}.svg").read()
    t, n1 = re.subn(r'(<g class="a6" opacity="1"><path) d="[^"]+"', lambda mm: f'{mm.group(1)} transform="{m}" d="{pk}"', t)
    t, n2 = re.subn(r'(<g class="a10" transform="translate\(0 0\)"><path) d="[^"]+"', lambda mm: f'{mm.group(1)} transform="{m}" d="{pr}"', t)
    assert n1 == 1 and n2 == 1
    t = kf(t, "a10", ["52.041", "68.367"], lambda x: vals["a10k"])
    t = kf(t, "a14", ["75.510", "91.837"], lambda x: vals["a14w"])
    t = kf(t, "a15", ["75.510", "91.837"], lambda x: vals["a14w"])
    t = kf(t, "a16", ["28.571", "44.898"], lambda x: vals["a16f"])
    t = kf(t, "a16", ["52.041", "68.367"], lambda x: vals["a16k"])
    t = kf(t, "a16", ["75.510", "91.837"], lambda x: vals["a16w"])
    t = re.sub(r'viewBox="-306\.41 -88\.76 612\.83 177\.53" width="612\.83"', f'viewBox="{-half} -88.76 {2*half:.2f} 177.53" width="{2*half:.2f}"', t)
    t = t.replace("<title>kaythekreative:", "<title>kaythekreative, kreative in Condiment:")
    open(f"{out}/frame-lands-motion-engineering-both-fonts{suf}.svg", "w").write(t)
print("written; width", 2 * half)
