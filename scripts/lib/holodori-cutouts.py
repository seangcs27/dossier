"""Join the two models' masks per card, inside hand-set polygons (full-size 1820x1024 coordinates).

Second pass (9 December 2026): the swimsuit card's arms are rebuilt. The raised forearm is one
solid traced shape (the colour rule that found 'skin' cut its lit left strip away and left a
stepped edge), the hand and cuff come from isnet-anime with a low threshold (the old high one
dropped the webbing between the fingers), and the building by her wrist is removed whole (its
right edge stood outside the old slab).

Third pass (9 December 2026, at the foot of this file): the toy gun and both arms of the swimsuit
card once more, read from the second pass's output.
"""
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter

src, out, dest = pathlib.Path('src5'), pathlib.Path('out5'), pathlib.Path('fix5')
dest.mkdir(exist_ok=True)

def alpha(stem, model):
    return Image.open(out / f'{stem}-{model}.png').getchannel('A')

def poly(size, pts):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon(pts, fill=255); return m

def lut(m, lo, hi):  # alpha under lo -> 0, over hi -> 255, linear between: drops haze
    return m.point(lambda a: 0 if a <= lo else 255 if a >= hi else round((a - lo) * 255 / (hi - lo)))

def largest(size, m, floor=100, grow=6):
    """The blob holding the mask's middle at or over `floor`, grown back over its soft edge."""
    binimg = m.point(lambda v: 255 if v >= floor else 0)
    ys, xs = np.nonzero(np.asarray(binimg))
    seed = (int(np.median(xs)), int(np.median(ys)))
    ImageDraw.floodfill(binimg, seed, 128)
    keep = binimg.point(lambda v: 255 if v == 128 else 0)
    keep = keep.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return ImageChops.multiply(m, keep)

def save(stem, a):
    img = Image.open(src / f'{stem}.webp').convert('RGBA'); img.putalpha(a)
    img.save(dest / f'{stem}.png'); print('wrote', stem)

def source(stem):  # the full-size art as R, G, B planes, for the rules that read a colour
    rgb = np.asarray(Image.open(src / f'{stem}.webp').convert('RGB')).astype(np.int16)
    return rgb[..., 0], rgb[..., 1], rgb[..., 2]

# 0052 Library Inquisitor: BiRefNet lost her chest, collar and the book. Take isnet-anime's mask
# inside the torso-and-book shape (book's top edge, right edge, then down her arm), which keeps
# the pew and shelves behind the book out.
s = '04013-5-uniq-0052-00'
b, i = alpha(s, 'birefnet-general-lite'), alpha(s, 'isnet-anime')
torso = poly(b.size, [(380, 470), (560, 455), (700, 408), (962, 496), (992, 748), (880, 800), (800, 880), (380, 900)])
a = ImageChops.lighter(lut(b, 40, 200), ImageChops.multiply(lut(i, 60, 200), torso))
# Her thighs, the stockings between her legs and the skirt under her arm are solid in the art;
# both models left holes there.
a = ImageChops.lighter(a, poly(b.size, [(700, 720), (1200, 690), (1300, 725), (1300, 880), (1250, 950), (1100, 1024), (700, 1024)]))
save(s, a)

# 0083 Archived Night Pool: BiRefNet's body (clean) plus the water gun. The gun's tanks are taken
# by colour (saturated green, blue and orange against the night sky's navy), not by a traced
# outline: a straight-chord trace clipped the green tank's left side and bit into the blue one,
# and let the sky's pink light in at the edges. The grip and pump are solid and plain, so the
# traced outline still stands for them.
s = '04013-5-uniq-0083-00'
b, i = alpha(s, 'birefnet-general-lite'), alpha(s, 'isnet-anime')
# The gun traced by hand on a 2x grid and taken whole (it is solid); a 1px blur softens its edge.
gun = poly(b.size, [(1206, 16), (1250, 21), (1251, 64), (1272, 64), (1291, 71), (1286, 98), (1289, 106), (1322, 116), (1331, 131), (1305, 200), (1299, 212), (1260, 227), (1220, 235), (1205, 239), (1202, 270), (1195, 302), (1150, 345), (1070, 350), (1036, 348), (1032, 300), (1026, 264), (1047, 260), (1070, 250), (1090, 232), (1107, 207), (1130, 145), (1165, 97), (1200, 40)]).filter(ImageFilter.GaussianBlur(1))
# The hand on the grip, the frilly cuff and the band: isnet-anime has them whole, and its low
# alphas there are the sky's light seen through the frill, so the threshold is low (the old 175
# cut the webbing between the fingers).
handarea = poly(b.size, [(1070, 238), (1275, 238), (1284, 330), (1284, 470), (1250, 508), (1120, 508), (1085, 470), (1068, 380)])
hand = ImageChops.multiply(lut(i, 100, 180), handarea)
# The raised forearm, wrist to elbow: isnet-anime reads its edge exactly here (the glow beside
# it is zero, the arm 254), so its alpha is taken inside a corridor that keeps the lit building,
# the pool float below and the gun above out. The threshold drops the sky's haze; the eroded
# core is set solid so the shadowed inner crease does not show the page through.
corridor = poly(b.size, [(1128, 452), (1226, 452), (1218, 492), (1208, 525), (1199, 558), (1190, 585), (1181, 608), (1172, 632), (1162, 656), (1150, 679), (1140, 694), (1128, 700), (1108, 700), (1035, 688), (1015, 650), (1020, 610), (1040, 580), (1065, 552), (1090, 522), (1108, 498), (1120, 475)]).filter(ImageFilter.GaussianBlur(1.5))
fore = ImageChops.multiply(lut(i, 60, 150), corridor)
# The shadowed inner side of the arm (isnet 100-150, warm skin) is set solid: left soft, it let
# the page through as a pale band. The cool haze beside it (R-B a few points) is not skin.
R, G, B = source(s)
warm = Image.fromarray((((R - B > 30) & (R > 150) & (np.asarray(i) >= 100)) * 255).astype('uint8'))
fore = ImageChops.lighter(fore, ImageChops.multiply(warm, corridor)).filter(ImageFilter.GaussianBlur(0.6))
core = fore.point(lambda v: 255 if v >= 128 else 0).filter(ImageFilter.MinFilter(13))
fore = ImageChops.lighter(fore, core)
# The tanks by colour, within 20px of the trace (which keeps the rest of the sky out of it), the
# specks opened away and the dark grooves and outlines closed in.
R, G, B = source(s)
col = ((G > R + 40) & (G > B + 15)) | ((B > R + 90) & (G > R + 50) & (G > 110))
near = np.asarray(gun.filter(ImageFilter.MaxFilter(41))) > 127
tanks = Image.fromarray(((near & col) * 255).astype('uint8'))
tanks = tanks.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
tanks = tanks.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
tanks = tanks.filter(ImageFilter.GaussianBlur(1))
# The trace stands for the rest: the nozzle (a dark orange no colour rule told from the glow
# round it) and everything below the tanks, where it was drawn to the gun's own lines.
rest = ImageChops.subtract(ImageChops.subtract(gun, poly(b.size, [(1110, 0), (1240, 0), (1240, 222), (1110, 222)])), poly(b.size, [(1240, 0), (1820, 0), (1820, 226), (1240, 226)]))
a = ImageChops.lighter(ImageChops.lighter(lut(b, 40, 200), ImageChops.lighter(tanks, rest)), ImageChops.lighter(hand, fore))
# The top of the lit building, standing in the gap behind her wrist: BiRefNet kept it whole. It
# is erased where it is nothing of hers: the laces crossing it are near black and neutral, and
# her hand under it is warm skin below y 650. Everything else in the shape is the tower, its
# red-lit rim (a warm highlight above that line) included. The shape stops at the tower's own
# right edge, where the costume's lit rim begins.
chunk = poly(b.size, [(582, 555), (712, 555), (712, 670), (690, 670), (690, 692), (582, 692)])
R, G, B = source(s)
yy = np.arange(b.size[1])[:, None]
dark = (np.maximum(np.maximum(R, G), B) < 78) & (B - R < 25)
warm = (R - B > 25) & (R > 140) & (yy >= 650)
keep = Image.fromarray((((np.asarray(chunk) > 0) & (dark | warm)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))
arr = np.asarray(a).copy()
arr[(np.asarray(chunk) > 0) & (np.asarray(keep) == 0)] = 0
a = Image.fromarray(arr)
save(s, a)

# 0123 Lured by Candlelight: BiRefNet left a gap where the white fur trim of her coat runs down
# between the coat and the skirt; isnet-anime has it there.
s = '04013-5-uniq-0123-00'
b, i = alpha(s, 'birefnet-general-lite'), alpha(s, 'isnet-anime')
# The trim is solid there, so it is taken whole: isnet-anime's own alpha left it half see-through.
fur = poly(b.size, [(420, 712), (440, 692), (460, 690), (480, 672), (550, 675), (578, 700), (602, 760), (612, 1024), (470, 1024)])
a = ImageChops.lighter(lut(b, 40, 200), fur)
save(s, a)

# 04013-4-cmmn-0000-00 Unmasked Performance: a close-up, so the cut is her head, shoulders,
# raised sleeve and hand. BiRefNet's mask is clean; its glow and the flecks floating round her
# are not her, so a high threshold takes the glow off and only the blob her bust is in is kept.
# The card crops her head at its top edge: the last 90px are faded out, so the cut sits on the
# page as a soft edge rather than a straight one.
s = '04013-4-cmmn-0000-00'
b = alpha(s, 'birefnet-general-lite')
a = largest(b.size, lut(b, 100, 210), grow=4)
A = np.asarray(a).astype(float)
A *= np.clip(np.arange(A.shape[0])[:, None] / 90, 0, 1)
a = Image.fromarray(A.astype('uint8'))
save(s, a)


# ==================================================================================================
# Third pass on the swimsuit card (0083), 9 December 2026: the toy gun and the arms again.
#
# What the second pass still had wrong, each found by laying the cut-out over the art at a zoom:
# - The gun's orange cap was missing, the clip's left end was a staircase, and night sky stood in
#   the trigger guard, between the grip and her fingers and under the grip, with the fireworks'
#   sparks round the toy. Neither model reads the toy cleanly (BiRefNet drops it; isnet is soft
#   over its blue, which is near the sky's, and keeps the sparks and the slate sky), so near the
#   gun what is kept is what has the toy's or her own colours, closed and filled.
# - Her left wrist had a rectangular bite out of it, where erasing the lit building whole took the
#   strip of arm beside it, and isnet, which has that arm, keeps the building's windows faintly.
#   There the background is found as what is neither her skin nor a lace and joins the open sky,
#   and taken out of isnet's alpha.
# - Where the upper arm meets the forearm, below the cup, both models are wrong (BiRefNet drops the
#   upper arm there, isnet cuts a wedge out of it): the skin is taken by the art's own colours
#   inside its outline, read off the art.
# Run after the second pass, from the same folder; it reads that pass's output from fix5/.
# ==================================================================================================
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter
from scipy import ndimage

src, out, prev, dest = pathlib.Path('src5'), pathlib.Path('out5'), pathlib.Path('fix5'), pathlib.Path('fix9')
dest.mkdir(exist_ok=True)
s = '04013-5-uniq-0083-00'

def lut(m, lo, hi):
    return m.point(lambda a: 0 if a <= lo else 255 if a >= hi else round((a - lo) * 255 / (hi - lo)))

def poly(size, pts):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon(pts, fill=255); return m

def rect(size, x0, y0, x1, y1):
    return poly(size, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

a0 = Image.open(prev / f'{s}.png').convert('RGBA').getchannel('A')
i = Image.open(out / f'{s}-isnet-anime.png').getchannel('A')
size = a0.size
rgb = np.asarray(Image.open(src / f'{s}.webp').convert('RGB')).astype(int)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
sky = (B > R + 40) & (B > G + 45)          # the gap's purple-blue night sky

# --- the gun and the hand on it -------------------------------------------------------------------
gun = poly(size, [(1206, 16), (1250, 21), (1251, 64), (1272, 64), (1291, 71), (1286, 98), (1289, 106), (1322, 116), (1331, 131), (1305, 200), (1299, 212), (1260, 227), (1220, 235), (1205, 239), (1202, 270), (1195, 302), (1150, 345), (1070, 350), (1036, 348), (1032, 300), (1026, 264), (1047, 260), (1070, 250), (1090, 232), (1107, 207), (1130, 145), (1165, 97), (1200, 40)])
hand = poly(size, [(1070, 238), (1275, 238), (1284, 330), (1284, 470), (1250, 508), (1120, 508), (1085, 470), (1068, 380)])
zone = ImageChops.lighter(ImageChops.lighter(gun.filter(ImageFilter.MaxFilter(45)), hand.filter(ImageFilter.MaxFilter(13))), rect(size, 984, 232, 1112, 302))
zone = ImageChops.multiply(zone, rect(size, 984, 0, 1346, 452))
box = rect(size, 984, 232, 1052, 302)       # the clip's left end
# Neither model reads the toy cleanly (isnet's alpha is soft over the blue, which is near the
# sky's, and it keeps the fireworks round it and the slate sky seen through the trigger guard), so
# near the gun what is kept is what has the toy's or her own colours: its green, its saturated
# blue, its orange, her skin, the dark lines next to those, and the trigger's grey ring; then
# closed, the holes inside filled, and only the pieces that belong to the gun or the hand kept.
# The frilled cuff and the band below the hand keep the second pass's alpha.
mx, mn = rgb.max(axis=2), rgb.min(axis=2)
green = (G > R + 40) & (G > B + 15)
blue = (B > R + 110) & (G > R + 45) & (B > 170)
orange = (R > B + 60) & (R > 150)
skin = (R > B + 20) & (R > G + 15) & (R > 140) & (np.asarray(hand.filter(ImageFilter.MaxFilter(15))) > 127)  # (the pink glow by the cap is not her)
K = green | blue | orange | skin
K |= ((mx < 90) | ((R > B) & (mx < 140))) & ndimage.binary_dilation(K, iterations=3)   # dark lines, and the hand's brown outline
yy, xx = np.mgrid[0:size[1], 0:size[0]]
K |= (xx - 1145) ** 2 + (yy - 236) ** 2 <= 19 ** 2          # the trigger's ring
# Not the toy: the swimsuit's ruffle and the nozzle's lower end in the corner under the clip, which
# isnet reads cleanly (ruffle and orange 251-254, the sky and loose strands 10-26); the hair below
# the grip and the wrist's frill, which keep the second pass's alpha.
corner = rect(size, 984, 304, 1100, 452)
below = ImageChops.lighter(rect(size, 1100, 360, 1160, 452), rect(size, 1150, 392, 1346, 452))
frill = np.asarray(below) > 127
z = (np.asarray(zone) > 127) & ~frill
solid = ndimage.binary_closing(K & z, iterations=2) & z
solid = ndimage.binary_fill_holes(solid)
# What is not hers or the toy's in the gap between the grip and her fingers and inside the trigger
# guard: the slate sky and the light streak, taken out after the holes are filled.
gap = np.asarray(poly(size, [(1185, 222), (1270, 222), (1270, 360), (1236, 360), (1168, 300), (1168, 256), (1185, 256)])) > 127
solid &= ~(gap & ~ndimage.binary_closing(K, iterations=1))
solid = ndimage.binary_opening(solid, iterations=2)   # the fireworks' thin sparks that touch the toy
# The clip's left end, a hook: its blue, shaded and lit (green over red, where the sky's green is
# under it), bridged across the hair strands that cross it and joined to the clip, then the sky
# seen through its hole taken out again.
clipbox = np.asarray(rect(size, 984, 240, 1056, 304)) > 127
loose = (B > R + 60) & (G > R + 30)
hook = ndimage.binary_closing(loose & clipbox, iterations=4) & clipbox
hook = ndimage.binary_fill_holes(hook | (solid & clipbox)) & clipbox
hook &= ~ndimage.binary_opening(sky & (G < R + 10), iterations=1)
hook = ndimage.binary_opening(hook, iterations=1)
solid |= hook
lab, n = ndimage.label(solid)
anchor = (np.asarray(gun) > 127) | (np.asarray(hand) > 127)
clip = np.asarray(box) > 127                       # the clip's left end, cut in pieces by her hair
keep = [k for k in range(1, n + 1) if (anchor & (lab == k)).sum() > 200 or (clip & (lab == k)).sum() > 30]
solid = np.isin(lab, keep)
# Blurred with what stands outside the zone, so no seam is softened in where the zone ends.
z0 = np.asarray(a0) > 127
solidimg = Image.fromarray(((solid | (z0 & ~z)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
zimg = Image.fromarray((z * 255).astype('uint8'))
a = ImageChops.lighter(ImageChops.multiply(a0, ImageChops.invert(zimg)), ImageChops.multiply(solidimg, zimg))
# In the corner isnet's alpha, with the toy's own along its top edge, where the clip meets the nozzle.
seam = ImageChops.multiply(solidimg, rect(size, 1030, 296, 1100, 314))
a = ImageChops.lighter(ImageChops.multiply(a, ImageChops.invert(corner)), ImageChops.lighter(ImageChops.multiply(lut(i, 80, 200), corner), seam))
# Left of the corner the second pass cut her hair lock and the ruffle's top off straight at x 984;
# isnet has both, and the second pass's loose strands are kept beside them.
a = ImageChops.lighter(a, ImageChops.multiply(lut(i, 80, 200), rect(size, 930, 276, 984, 452)))


# --- the left wrist: the lit building behind the laces is out, the arm beside it whole ----------
wrist = rect(size, 568, 545, 716, 688)
# isnet has the arm here, and keeps the building's lit windows at a low alpha, a faint grid on the
# page. The building's shaded face is too dark and dim for any rule of its own, so the background is
# what is neither her skin (a grey pink in the shade of the laces) nor a lace (a neutral near-black)
# and joins the open sky; it is taken out of isnet's alpha.
W = np.asarray(wrist) > 127
hersc = ((R - B > 5) & (R > 120)) | ((mx < 90) & (B - R < 25))
nothers = ndimage.binary_opening(~hersc & W, iterations=1)
bl, bn = ndimage.label(nothers)
seeds = {bl[620, 650], bl[560, 700], bl[600, 690]} - {0}
bldg = ndimage.binary_fill_holes(np.isin(bl, list(seeds)))
bldg = ndimage.binary_dilation(bldg, iterations=1)
bldg |= np.asarray(poly(size, [(595, 600), (616, 600), (616, 648), (601, 648), (597, 632)])) > 127   # windows of its shaded face, cut off against the arm
notb = Image.fromarray(((~bldg) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))
a = ImageChops.lighter(ImageChops.multiply(a, ImageChops.invert(wrist)), ImageChops.multiply(ImageChops.darker(lut(i, 60, 200), notb), wrist))
# and the top of the hand under them, where the old erase left a straight edge
handtop = rect(size, 600, 688, 716, 702)
a = ImageChops.lighter(a, ImageChops.multiply(lut(i, 60, 200), handtop))

# --- the upper arm's top where it meets the forearm: the skin by the art's own colours ----------
# The shape is the skin's outline read off the art (trace11b.py), a few pixels out into the sky.
# Its foot follows the arm's lower outline down to where isnet has the arm again.
arm = poly(size, [(1034, 572), (1038, 566), (1044, 561), (1050, 557), (1056, 553), (1062, 549), (1068, 544), (1082, 541), (1092, 543), (1102, 556), (1114, 572), (1116, 582), (1112, 640), (1091, 652), (1078, 638), (1066, 622), (1056, 611), (1046, 603), (1036, 599)]).filter(ImageFilter.GaussianBlur(0.8))
notsky = Image.fromarray(((~sky) * 255).astype('uint8'))
a = ImageChops.lighter(a, ImageChops.multiply(arm, notsky))
# Under the forearm BiRefNet's glow stood out past the outline as a pink haze; isnet stops at the line.
under = rect(size, 1025, 598, 1140, 705)
a = ImageChops.lighter(ImageChops.multiply(a, ImageChops.invert(under)), ImageChops.multiply(ImageChops.darker(a, ImageChops.lighter(lut(i, 60, 150), arm)), under))

# --- specks: nothing of hers is under 40px, and the stars between the laces are -------------------
arr = np.asarray(a).copy()
lab, n = ndimage.label(arr > 40)
sizes = ndimage.sum(np.ones_like(arr), lab, index=np.arange(1, n + 1))
small = np.isin(lab, np.nonzero(sizes < 40)[0] + 1)
arr[small] = 0
# and pinholes: nothing see-through in her or the toy is under 20px (the clip's hole is about 60)
holes = ndimage.binary_fill_holes(arr > 128) & ~(arr > 128)
hl, hn = ndimage.label(holes)
hsz = ndimage.sum(np.ones_like(arr), hl, index=np.arange(1, hn + 1))
arr[np.isin(hl, np.nonzero(hsz < 20)[0] + 1)] = 255

# --- what the light theme's sky showed (10 December 2026) ----------------------------------------
# The violet night sky between her loose strands and beside the hair lock by the clip was kept
# opaque, taken for strands. The sky is far bluer than the hair (blue over red by 55 and over green
# by 50; her darkest strands, by 42 and 44), and it is taken out by that inside the two places only,
# where the toy's blue is not.
# Only where it joins the open background, so the ruffle's shaded lavender, as blue, is left whole.
# The fireworks over the hair's right edge by her head are the same violet, or a light blue-white;
# the glow between the strands is near white.
skyish = (B - R > 55) & (B - G > 50)
glow = (mn > 205) & (B >= R - 5)
for (x0, y0, x1, y1), rule in (((620, 430, 760, 560), skyish | glow), ((930, 230, 986, 340), skyish), ((930, 20, 1010, 130), skyish | ((mn > 140) & (B > R + 25)))):
    box_ = np.zeros(arr.shape, bool); box_[y0:y1, x0:x1] = True
    open_ = (arr == 0) & box_
    gone = ndimage.binary_propagation(open_, mask=(open_ | rule) & box_)
    arr[gone] = 0
# By her head the mask runs a few pixels out over the dark sky, with sparks inside that band where
# nothing open reaches them: each row there is cut from its first spark outwards.
spark = (mn > 140) & (B > R + 25)
for y in range(20, 130):
    hit = np.nonzero(spark[y, 940:1010] & (arr[y, 940:1010] > 0))[0]
    if len(hit):
        arr[y, 940 + hit[0] - 1:1010] = 0
topbox = np.zeros(arr.shape, bool); topbox[20:130, 930:1010] = True
arr[topbox & ~ndimage.binary_opening(arr > 40, iterations=2)] = 0    # and the teeth a row-wise cut leaves
lab, n = ndimage.label(arr > 40)
sizes = ndimage.sum(np.ones_like(arr), lab, index=np.arange(1, n + 1))
arr[np.isin(lab, np.nonzero(sizes < 40)[0] + 1)] = 0
# Her left forearm above the laces: the edge stood 2 to 5px out in the building's wall. Where the
# skin ends was measured every 2 rows from 490 to 638 and fits a quadratic to within 1.7px; the
# 1.6px outline past it is kept, in its own colour (it was mixed with the wall's), with an edge a
# pixel soft, and what is past it is cut (as far as the strands, higher up).
fit = (-4.55642489e-04, 7.13025894e-01, 3.25498960e+02)
forearm = []
for y in range(496, 639):
    e = np.polyval(fit, y)
    xs_ = np.arange(int(e) - 6, min(640, int(e) + 16) if y < 560 else 640)
    arr[y, xs_] = (np.clip(e + 2.2 - xs_, 0, 1) * 255).astype('uint8')   # (set, not capped: the passes before bit into it)
    forearm.append((y, int(round(e)), int(np.ceil(e + 2.2))))
# The card cuts her hair off at its top: a flat line across her head. Its top 24 rows fade into the
# sky, as the ★4's top does.
arr[:24] = (arr[:24].astype(float) * (np.sin(np.linspace(0, 1, 24, endpoint=False) * np.pi / 2) ** 2)[:, None]).astype('uint8')
a = Image.fromarray(arr)

img = Image.open(src / f'{s}.webp').convert('RGBA'); img.putalpha(a)
# An edge pixel's colour is the art's, the night sky mixed in, which shows as a dark violet rim on
# the light theme: each pixel under 250 alpha takes the colour of the nearest one over it, within 3px.
px = np.asarray(img).copy()
solid = px[..., 3] >= 250
dist, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
edge = (~solid) & (px[..., 3] > 0) & (dist <= 3)
px[edge, :3] = px[iy[edge], ix[edge], :3]
for y, xa, xb in forearm:
    px[y, xa:xb, :3] = (107, 70, 72)            # the forearm's outline, as the art draws it below the wall
# The gun hand's outline is a dark purple in the art, which reads as a fringe on the light sky:
# only the boundary pixels in that one box are given a neutral dark outline.
handbox = np.zeros(arr.shape, bool); handbox[280:480, 1100:1260] = True
hedge = ndimage.binary_dilation(arr > 128, iterations=1) & ~ndimage.binary_erosion(arr > 128, iterations=1) & handbox
hr, hg, hb = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
px[hedge & (hb - hr > 25) & (hb - hg > 15) & (arr > 0), :3] = (88, 66, 78)
img = Image.fromarray(px)
img.save(dest / f'{s}.png')
print('wrote', dest / f'{s}.png', 'components', n, 'specks removed', int(small.sum()))

# The Library and Candlelight cards crop her hat flat at their top edge too: the same 24-row fade.
fade = (np.sin(np.linspace(0, 1, 24, endpoint=False) * np.pi / 2) ** 2)[:, None]
for s in ('04013-5-uniq-0052-00', '04013-5-uniq-0123-00'):
    px = np.asarray(Image.open(prev / f'{s}.png').convert('RGBA')).copy()
    px[:24, :, 3] = (px[:24, :, 3].astype(float) * fade).astype('uint8')
    Image.fromarray(px).save(prev / f'{s}.png')
    print('faded', prev / f'{s}.png')


# ==================================================================================================
# Fourth pass on the swimsuit card (0083), 10 December 2026, after the owner's screenshots of the
# gun, the hair beside it, the strands under her arm, a hole in the side lacing and the thigh ribbon.
# The models read those far better run on a close-up crop than on the whole card: first the crops,
# then the pass that joins them over the third pass's output (fix9/) into fix10.png.
# ==================================================================================================
# crops.py: run the two models on local crops of the swimsuit art, so each sees its detail at the
# models' own 1024px input rather than as a corner of the whole card. Saves full-size alpha planes
# (zero outside the crop) to crops/<name>-<model>.png.
import pathlib
from PIL import Image
from rembg import new_session, remove

src = Image.open('src5/04013-5-uniq-0083-00.webp').convert('RGB')
CROPS = {'gun': (940, 0, 1340, 400), 'hairR': (880, 100, 1080, 350), 'pit': (560, 360, 820, 580),
         'ribbon': (920, 860, 1110, 1024)}
out = pathlib.Path('crops'); out.mkdir(exist_ok=True)
for model in ('isnet-anime', 'birefnet-general-lite'):
    sess = new_session(model)
    for name, box in CROPS.items():
        m = remove(src.crop(box), session=sess, only_mask=True)
        full = Image.new('L', src.size, 0); full.paste(m.convert('L'), box[:2])
        full.save(out / f'{name}-{model}.png'); print(name, model)

# Fourth pass on the swimsuit card (0083): the gun, the hair beside it, the strands under her arm and
# the thigh ribbon, from the models run on close-up crops (crops.py), over the third pass's output.
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

s = '04013-5-uniq-0083-00'
prev = np.asarray(Image.open(f'fix9/{s}.png').convert('RGBA')).copy()
rgb = np.asarray(Image.open(f'src5/{s}.webp').convert('RGB')).astype(int)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx, mn = rgb.max(axis=2), rgb.min(axis=2)
H, W = mx.shape
yy, xx = np.mgrid[0:H, 0:W]

def crop(name):
    a = np.asarray(Image.open(f'crops/{name}-birefnet-general-lite.png')).astype(float)
    return np.clip((a - 40) / 160, 0, 1) * 255

def rect(x0, y0, x1, y1):
    m = np.zeros((H, W), bool); m[y0:y1, x0:x1] = True; return m

# --- the gun and the hand on it --------------------------------------------------------------
g = crop('gun')
gz = rect(1000, 0, 1336, 335)          # (blended in over its edge, so the mask runs on past it)
b = (g > 128) & rect(940, 0, 1340, 400)
# light glow and spark streaks round the toy (near white, or a pale blue), but not its trigger ring
ring = (xx - 1145) ** 2 + (yy - 236) ** 2 <= 22 ** 2
white = (mn > 185) & (B > R - 20) & ~ring
b0 = b & ~white
b0 = ndimage.binary_opening(b0, structure=np.ones((3, 3)), iterations=3)   # sparks: a few px wide
lab, n = ndimage.label(b0)
sz = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
b0 = np.isin(lab, np.nonzero(sz > 2000)[0] + 1)
# white highlights enclosed by the toy come back (the sky in its holes is not in the mask at all)
b0 |= ndimage.binary_fill_holes(b0) & b & white
# and the toy's own lit rim along its upper edge, a few px of white against the green
b0 |= b & white & ndimage.binary_dilation(b0, iterations=4)
# The blue tank's top and right edges are straight lines in the art, with the fireworks' streaks
# crossing them: past the right edge nothing is the toy, and above the top edge only the orange
# nozzle is (and the outline round it).
tank_r = xx > 1331 - (yy - 124) * 0.57
tank_t = (yy < 99 + (xx - 1263) * 26 / 70) & (xx > 1262) & (yy > 40)
orange = ndimage.binary_dilation((R > B + 30) & (R > 120), iterations=2)
b0 &= ~(tank_r & (yy > 110) & (yy < 240))
b0 &= ~(tank_t & ~orange)
b0 &= ~(rect(1240, 0, 1290, 40) & ~((R > B + 40) & (R > 120)))   # a spark standing on the cap
b0 = ndimage.binary_opening(b0, iterations=1)
gun = Image.fromarray((b0 * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
gun = np.asarray(gun).astype(float)

# --- the hair to the left of the gun: the two crops agree there ---------------------------------
h = np.maximum(crop('hairR'), crop('gun'))
hz = rect(960, 130, 1060, 340)

# --- the strands under her arm, and the thigh ribbon -------------------------------------------
p, pz = crop('pit'), rect(585, 395, 800, 560)
r, rz = crop('ribbon'), rect(985, 925, 1105, 1024)

a = prev[..., 3].astype(float)
for val, zone in ((h, hz), (gun, gz), (p, pz), (r, rz)):
    z = np.asarray(Image.fromarray((zone * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
    a = a * (1 - z) + val * z
# Left of the toy the gun mask was thinned (which took the loose strands and the clip's hooked end,
# both thin): there the hair crops and the gun crop's own mask, as the model gave it, are taken.
side = rect(985, 130, 1095, 335)
z = np.asarray(Image.fromarray((side * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))).astype(float) / 255
a = np.maximum(a, np.maximum(h, g) * z)
hz |= side
# the clip's hooked end: neither model has it at any size; the third pass took it by its colour
hook = rect(985, 255, 1050, 312)
clipblue = (B > R + 50) & (G > R + 25)
hk = ndimage.binary_fill_holes(ndimage.binary_closing(clipblue & hook, iterations=2)) & clipblue | ndimage.binary_closing(clipblue & hook, iterations=2)
hk &= hook & ~((G < R + 10) & (B > R + 20))      # (the sky in its hole stays out)
hk = np.asarray(Image.fromarray((hk * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))).astype(float)
a[hook] = np.maximum(np.maximum(h, g)[hook], hk[hook])
# the side lacing window: skin and laces, no holes
lw = rect(760, 595, 840, 690)
solid = a > 128
a[ndimage.binary_fill_holes(solid & lw) & lw] = 255
# small holes in the hand on the gun (a nail the sky rules took)
hb = rect(1150, 280, 1310, 420)
holes = ndimage.binary_fill_holes((a > 128) & hb) & ~(a > 128) & hb
hl, hn = ndimage.label(holes)
hs = ndimage.sum(np.ones_like(hl), hl, index=np.arange(1, hn + 1))
a[np.isin(hl, np.nonzero(hs < 300)[0] + 1)] = 255
lw |= hb
a = np.clip(a, 0, 255).astype('uint8')

# colours: the art's in the new zones, then each soft edge takes the nearest solid colour
px = prev.copy()
zones = hz | gz | pz | rz | lw
px[zones, :3] = rgb[zones]
px[..., 3] = a
solid = a >= 250
dist, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
edge = (~solid) & (a > 0) & (dist <= 3) & ndimage.binary_dilation(zones, iterations=4)
px[edge, :3] = px[iy[edge], ix[edge], :3]
Image.fromarray(px).save(f'fix10.png')
print('wrote fix10.png')


# ==================================================================================================
# Fifth pass on the swimsuit card (0083), 11 December 2026, the owner's ask: the gun and the hand
# holding it. A close-up of the hand for the models, then the pass over the fourth's fix10.png.
# ==================================================================================================
# crops2.py: the hand on the gun as a close-up, for both models (as crops.py).
import pathlib
from PIL import Image
from rembg import new_session, remove
src = Image.open('src5/04013-5-uniq-0083-00.webp').convert('RGB')
CROPS = {'hand': (1090, 230, 1330, 470), 'grip': (1040, 180, 1230, 370)}
out = pathlib.Path('crops'); out.mkdir(exist_ok=True)
for model in ('isnet-anime', 'birefnet-general-lite'):
    sess = new_session(model)
    for name, box in CROPS.items():
        m = remove(src.crop(box), session=sess, only_mask=True)
        full = Image.new('L', src.size, 0); full.paste(m.convert('L'), box[:2])
        full.save(out / f'{name}-{model}.png'); print(name, model)

# Fifth pass on the swimsuit card (0083), 11 December 2026: the hand on the gun, from BiRefNet run
# on a close-up of it (crops2.py), over the fourth pass's output. That crop has the hand's lit left
# edge, all four nails and a clean right edge and cuff, but drops a strip of the green grip beside
# her fingers, so wherever the art is the toy's green or blue the fourth pass is kept.
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

s = '04013-5-uniq-0083-00'
prev = np.asarray(Image.open('fix10.png').convert('RGBA')).copy()
rgb = np.asarray(Image.open(f'src5/{s}.webp').convert('RGB')).astype(int)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
H, W = R.shape

hand = np.asarray(Image.open('crops/hand-birefnet-general-lite.png')).astype(float)
hand = np.clip((hand - 40) / 160, 0, 1) * 255
zone = np.zeros((H, W), bool); zone[265:455, 1125:1325] = True
toy = ((G > R + 30) | (B > R + 80)) & (prev[..., 3] > 128)
toy = ndimage.binary_dilation(toy, iterations=1) & (prev[..., 3] > 128)
new = np.where(toy, prev[..., 3].astype(float), hand)
# and the lit tip of her thumb against the grip, which the crop drops and the fourth pass has
thumb = np.zeros((H, W), bool); thumb[295:345, 1140:1172] = True
new[thumb] = np.maximum(new[thumb], prev[..., 3][thumb])

z = np.asarray(Image.fromarray((zone * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
a = prev[..., 3] * (1 - z) + new * z
# The green barrel's left edge: the art lights it lime-yellow, and past that is the sky's white glow,
# which the fourth pass kept a few px of as a sawtooth band. The glow goes; the lime edge stays.
mn = rgb.min(axis=2)
glow = (mn > 175) & (B > R - 25)
rim = np.zeros((H, W), bool); rim[20:235, 1085:1222] = True
cut = rim & glow & ~ndimage.binary_erosion(a > 128, iterations=8)
a[cut] = 0
# under the tank, a firework streak and a dark notch on the bracket's foot
foot = np.zeros((H, W), bool); foot[224:252, 1236:1262] = True
a[foot & ((mn > 140) | ((B > R + 25) & (mn > 100)) | ((R - G > 30) & (mn > 80)))] = 0
lab, n = ndimage.label(a > 40)
sz = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
a[(rim | foot) & np.isin(lab, np.nonzero(sz < 60)[0] + 1)] = 0
soft = np.asarray(Image.fromarray(a.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))).astype(float)
a = np.where(rim | foot, np.minimum(a, soft + 40), a)
# The barrel's lit edge is a straight line in the art from the cap down to its rings: fitted to
# the edge the glow cut left (its leftmost opaque pixel, rows 45 to 138) and drawn anti-aliased.
ys = np.arange(45, 139)
xs = np.array([1100 + np.argmax(a[y, 1100:1216] > 128) for y in ys])
m, c = np.polyfit(ys, xs, 1)
keep = np.abs(xs - (m * ys + c)) < 3
m, c = np.polyfit(ys[keep], xs[keep], 1)
for y in range(40, 141):
    e = m * y + c - 0.5
    x0, x1 = int(e) - 4, int(e) + 4
    a[y, x0:x1] = np.clip(np.arange(x0, x1) - e, 0, 1) * 255
print('barrel edge x = %.3f y + %.1f' % (m, c))
a = np.clip(a, 0, 255).astype('uint8')

px = prev.copy()
px[zone, :3] = rgb[zone]
px[..., 3] = a
solid = a >= 250
dist, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
edge = (~solid) & (a > 0) & (dist <= 3) & ndimage.binary_dilation(zone, iterations=4)
px[edge, :3] = px[iy[edge], ix[edge], :3]
Image.fromarray(px).save('fix11.png')
print('wrote fix11.png')


# ==================================================================================================
# Sixth pass on the swimsuit card (0083), 12 December 2026, the owner's ask: her body's outline. The art
# draws a thin brown contour round her skin, and along about 40% of her skin edge the cut stopped on or
# inside it, so the line came and went. Where her skin meets the cut's edge: the art's own contour within
# 4px outside it is taken in, joined to her; where the art has none there (a lit rim, where the backlight
# covers it) a line of its colour is drawn on the skin's outermost pixel. Skin edges only: hair, costume,
# the gun and the laces keep what the fifth pass gave them. Over the fifth pass's fix11.png.
# ==================================================================================================
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

s = '04013-5-uniq-0083-00'
prev = np.asarray(Image.open('fix11.png').convert('RGBA')).copy()
rgb = np.asarray(Image.open(f'src5/{s}.webp').convert('RGB')).astype(int)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx = rgb.max(axis=2)
a = prev[..., 3].astype(float)
solid = a > 128

skin = (R - B > 25) & (R > 170)
skinzone = ndimage.binary_dilation(skin & ndimage.binary_erosion(solid, iterations=3), iterations=6)
skinzone[:30] = False                                   # the faded top stays as it is
# Her left forearm's inner edge, against a grey building the rule takes for line: the fourth pass
# fitted its outline as a curve, which is carried on down to the laces below instead.
fore = np.zeros(skinzone.shape, bool); fore[470:705, 560:665] = True
skinzone &= ~fore
line = (mx < 175) & (R >= B - 5) & (R >= G)             # the contour: a dark warm brown; the night is blue

# the art's contour just outside the cut, where it touches her
band = ndimage.binary_dilation(solid, iterations=4) & ~solid & skinzone
add = ndimage.binary_propagation(solid, mask=solid | (band & line)) & ~solid
# and its anti-aliased outer pixel, a mix of line and night, half in
rim = ndimage.binary_dilation(add, iterations=1) & band & ~add & (mx < 200)

new = solid | add
ring = new & ~ndimage.binary_erosion(new) & skinzone
bare = ring & skin & ~line                               # skin at the edge with no line under it
inner = ndimage.binary_dilation(bare, iterations=1) & new & ~ring & skin & skinzone

px = prev.copy()
px[add, :3] = rgb[add]
px[rim, :3] = rgb[rim]
lc = np.array([107, 70, 72], float)
px[bare, :3] = (rgb[bare] * 0.15 + lc * 0.85).astype('uint8')
px[inner, :3] = (rgb[inner] * 0.6 + lc * 0.4).astype('uint8')
a[add] = 255
a[rim] = np.maximum(a[rim], 110)
# The fourth pass's curve for the forearm's inner edge (x of the skin's end against y), on from row
# 496 to where the laces cross it; past it only a lace (a neutral near-black) stays. Everything outside
# the skin's end is the contour's colour, so no glow is left along it
fit = (-4.55642489e-04, 7.13025894e-01, 3.25498960e+02)
# (past row 638, where the curve was fitted to, by the skin's end measured every 4 rows; under row
# 656 the laces wrap the wrist and it is left as it was)
for y in range(496, 656):
    e = np.polyval(fit, y) if y < 639 else np.interp(y, [638, 644, 648, 652, 656], [596, 598, 599, 601, 602])
    xs_ = np.arange(int(e) - 1, int(e) + 18)
    cap = np.clip(e + 2.2 - xs_, 0, 1) * 255
    a[y, xs_] = np.minimum(a[y, xs_], cap) if y < 639 else cap
    px[y, xs_[(xs_ > e - 0.5) & (xs_ < e + 3)], :3] = lc.astype('uint8')
px[..., 3] = np.clip(a, 0, 255).astype('uint8')
Image.fromarray(px).save('fix12.png')
print('contour taken in', int(add.sum()), 'rim', int(rim.sum()), 'line drawn', int(bare.sum()))


# ==================================================================================================
# Seventh pass on the swimsuit card (0083), 12 December 2026, the owner's report that her hair's
# edge looked lossy: its outer edge on the left was toothy with the sky in notches, and the top right,
# where the fireworks were cut out row by row, was stepped. BiRefNet run on close-ups of the two
# (crops3.py) has their outer edges clean; inside them the sixth pass's hair is kept (the close-up of
# the left drops the grey hair within), and holes are filled. Over the sixth pass's fix12.png.
# ==================================================================================================
# crops3.py: her head and hair as close-ups, for both models (as crops.py).
import pathlib
from PIL import Image
from rembg import new_session, remove
src = Image.open('src5/04013-5-uniq-0083-00.webp').convert('RGB')
CROPS = {'hairleft': (640, 30, 840, 460), 'hairtop': (900, 0, 1080, 220)}
out = pathlib.Path('crops'); out.mkdir(exist_ok=True)
for model in ('isnet-anime', 'birefnet-general-lite'):
    sess = new_session(model)
    for name, box in CROPS.items():
        m = remove(src.crop(box), session=sess, only_mask=True)
        full = Image.new('L', src.size, 0); full.paste(m.convert('L'), box[:2])
        full.save(out / f'{name}-{model}.png'); print(name, model)

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

s = '04013-5-uniq-0083-00'
prev = np.asarray(Image.open('fix12.png').convert('RGBA')).copy()
rgb = np.asarray(Image.open(f'src5/{s}.webp').convert('RGB')).astype(int)
H, W = rgb.shape[:2]
a0 = prev[..., 3].astype(float)

def crop(name):
    c = np.asarray(Image.open(f'crops/{name}-birefnet-general-lite.png')).astype(float)
    return np.clip((c - 40) / 160, 0, 1) * 255

def rect(x0, y0, x1, y1):
    m = np.zeros((H, W), bool); m[y0:y1, x0:x1] = True; return m

a = a0.copy()
mn = rgb.min(axis=2)
R, B = rgb[..., 0], rgb[..., 2]
for name, zone, depth in (('hairleft', rect(650, 115, 770, 345), 6), ('hairtop', rect(930, 24, 1075, 200), 8)):
    inner = ndimage.binary_erosion(a0 > 128, iterations=depth)
    new = crop(name) > 128
    solid = (inner | new) & zone
    if name == 'hairleft':  # the close-up drops a white lock the sixth pass has: added to it, not in its place
        solid |= (a0 > 128) & zone
    else:                   # the fireworks' sparks seen between and past her dark strands: near white
        solid &= ~((mn > 175) & (B > R - 25))
    solid = ndimage.binary_closing(solid, structure=np.ones((3, 3)), iterations=2) & zone
    solid = ndimage.binary_fill_holes(solid)
    lab, n = ndimage.label(solid)
    sz = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
    solid = np.isin(lab, np.nonzero(sz > 30)[0] + 1)
    solid |= (a0 > 128) & ~zone          # blurred with what stands round the zone, so no seam shows at its edge
    soft = np.asarray(Image.fromarray((solid * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))).astype(float)
    z = np.asarray(Image.fromarray((zone * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
    a = a * (1 - z) + soft * z
a = np.clip(a, 0, 255).astype('uint8')

px = prev.copy()
zones = rect(650, 115, 770, 345) | rect(930, 24, 1075, 200)
px[zones, :3] = rgb[zones]
px[..., 3] = a
solid = a >= 250
dist, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
edge = (~solid) & (a > 0) & (dist <= 3) & ndimage.binary_dilation(zones, iterations=4)
px[edge, :3] = px[iy[edge], ix[edge], :3]
Image.fromarray(px).save('fix13.png')
print('wrote fix13.png')
