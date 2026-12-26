import sys, json, gzip, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.cluster.vq import kmeans2
from skimage import color, restoration, morphology, measure, segmentation
from skimage.morphology import convex_hull_image

# usage: python3 tools/trace.py <refs-dir> <subject> ; writes assets/art/<subject>.js
# Polygons are in source pixels, measured by hand on a gridded preview.
S = {
    'bulbul': dict(
        src='bulbul-wellcome/V0022216-2000.jpg', credit='Ixos haemorrhous, W. E. Hitchcock 1858, Wellcome Collection V0022216, public domain', paper=(76, 6, 11.5), seed=(1700, 633), face=1,
        poly=[(1250, 340), (1330, 420), (1400, 700), (1540, 830), (1420, 880), (1260, 1150), (1180, 1300), (1008, 1345), (1008, 1400), (1012, 1480), (1000, 1490),
              (900, 1470), (990, 2160), (960, 2300), (480, 2290), (520, 1600), (510, 1250), (560, 1150), (780, 760), (1100, 560), (1200, 330)],
        band=[(430, 1230), (1200, 1290), (1200, 1470), (430, 1390)],
        foot=(940, 1370), K=8, N=5),
    'sunbird': dict(
        src='sunbird-keulemans/sunbird-1880.jpg', credit='Cinnyris asiaticus (purple sunbird, male), J. G. Keulemans 1880, A monograph of the Nectariniidae, public domain', paper=(99, 0, 2), seed=(60, 60), face=-1,
        poly=[(410, 900), (580, 900), (670, 960), (740, 970), (910, 1010), (1130, 1090), (1340, 1150), (1490, 1200), (1550, 1240), (1550, 1280), (1440, 1320), (1340, 1340),
              (1250, 1380), (1130, 1440), (1080, 1450), (1070, 1540), (1030, 1600), (1040, 1650), (970, 1650), (970, 1560), (1020, 1480), (950, 1450), (910, 1500),
              (830, 1540), (800, 1460), (720, 1430), (650, 1370), (610, 1250), (600, 1100), (600, 1020), (520, 1000), (410, 960)],
        gate=lambda L, A, B, X, Y: L < 62, foot=(1010, 1600), K=8, N=5, q=[8, 16, 28, 44]),
    'sparrow': dict(
        src='sparrow-keulemans/sparrow-1876.jpg', credit='Passer domesticus (house sparrow, male), J. G. Keulemans 1876, Onze vogels in huis en tuin, public domain', paper=(96, 0, 7), seed=(60, 60), face=-1,
        poly=[[(396, 596), (409, 577), (438, 543), (477, 518), (492, 499), (526, 479), (603, 474), (671, 487), (730, 520), (773, 569), (817, 584), (905, 598), (1011, 615), (1157, 645), (1196, 652), (1254, 643), (1351, 627), (1449, 606), (1526, 590), (1643, 602), (1740, 615), (1740, 659), (1643, 676), (1546, 703), (1483, 730), (1468, 788), (1410, 802), (1313, 827), (1279, 837), (1259, 849), (1217, 876), (1159, 907), (1120, 936), (1099, 946), (1060, 967), (982, 987), (905, 996), (827, 994), (749, 977), (671, 949), (613, 910), (565, 870), (535, 821), (524, 781), (516, 754), (504, 708), (495, 654), (477, 625), (456, 608), (419, 608)],
              [(545, 1030), (850, 985), (870, 1050), (730, 1090), (700, 1140), (630, 1145), (540, 1112)],
              [(1120, 945), (1130, 1100), (1010, 1140), (975, 1215), (940, 1215), (935, 1160), (840, 1165), (840, 1130), (990, 1085), (1060, 1020), (1090, 945)]],
        gate=lambda L, A, B, X, Y: np.where(Y > 1000, L < 42, L < 56),
        free=[[(516, 604), (701, 562), (759, 601), (759, 688), (807, 751), (822, 795), (885, 844), (1011, 868), (1157, 851), (1259, 837), (1288, 821), (1259, 858), (1225, 880), (1167, 913), (1128, 941), (1104, 957), (1060, 977), (982, 997), (905, 1006), (827, 1004), (749, 987), (671, 958), (613, 919), (560, 878), (528, 824), (516, 785), (506, 751), (501, 645)]], foot=(850, 1085), K=9, N=5),
    'hibiscus': dict(
        src='hibiscus-curtis/hibiscus-curtis-1792.png', credit='Hibiscus rosa-sinensis, plate 158, W. Curtis, The Botanical Magazine vol. 5, 1792, public domain', paper=(89, 0, 27), seed=(1700, 2000), thr=18,
        poly=[(40, 160), (1740, 160), (1740, 2900), (40, 2900)], foot=(100, 1940), K=7, N=4, sc=.3, q=[14, 36, 60], open=1),
    'cat': dict(
        src='cat-commons/cat-orange-basket.jpg', credit='Orange Cat in Basket (ginger tabby curled on a blanket), photo by Franxes, Wikimedia Commons, public domain', paper=(61, 26, 12), seed=(10, 10), face=-1, sc=1,
        poly=[(60, 115), (230, 55), (270, 60), (280, 110), (350, 105), (450, 105), (570, 160), (630, 280), (625, 345), (540, 370), (450, 395), (330, 400), (250, 415),
              (160, 415), (150, 380), (110, 350), (85, 290), (85, 235), (55, 135)],
        gate=lambda L, A, B, X, Y: (B > 24) | ((A < 14) & (L > 55)),
        free=[[(75, 117), (88, 119), (150, 144), (197, 126), (213, 116), (238, 76), (256, 68), (274, 79), (278, 150), (287, 200), (282, 300), (180, 332), (140, 307), (124, 272), (102, 240), (98, 200), (96, 175), (79, 130)]], head=(203, 209), foot=(340, 375), K=8, N=5),
    'myna': dict(
        src='myna-buffon/myna-buffon-1920.jpg', credit='Acridotheres tristis (common myna, "Merle des Philippines"), plate in Buffon, Iconographia Zoologica, Special Collections University of Amsterdam, public domain', paper=(83.5, 0, 6.5), seed=(1300, 700), face=-1,
        poly=[[(254, 540), (330, 520), (450, 510), (560, 500), (640, 520), (700, 640), (820, 816), (980, 928), (1012, 940), (1040, 950), (1140, 1040), (1300, 1152), (1428, 1208), (1532, 1248),
               (1540, 1272), (1596, 1504), (1588, 1552), (1532, 1584), (1460, 1544), (1364, 1456), (1284, 1376), (1220, 1352), (1140, 1352), (1044, 1352), (948, 1346), (884, 1338), (820, 1282),
               (772, 1234), (708, 1186), (660, 1154), (580, 1090), (524, 994), (492, 898), (468, 818), (452, 754), (428, 690), (388, 642), (340, 642), (276, 594), (260, 560)],
              [(852, 1312), (882, 1316), (840, 1420), (800, 1475), (840, 1495), (865, 1520), (855, 1525), (790, 1505), (760, 1520), (740, 1560), (725, 1600), (700, 1640), (715, 1650), (680, 1650), (660, 1630), (650, 1570), (635, 1550), (630, 1530), (650, 1510), (690, 1495), (730, 1480), (800, 1390)],
              [(920, 1352), (958, 1350), (900, 1500), (870, 1580), (930, 1580), (948, 1580), (950, 1600), (880, 1615), (840, 1640), (845, 1700), (850, 1760), (830, 1765), (800, 1760), (790, 1730), (760, 1700), (735, 1700), (730, 1680), (745, 1660), (790, 1640), (810, 1610), (850, 1540)]],
        gate=lambda L, A, B, X, Y: (B < 13) | (B > 28) | (A > 8),
        free=[[(250, 540), (450, 535), (600, 590), (630, 700), (560, 745), (480, 730), (440, 655), (330, 645), (250, 578)],
              [(852, 1312), (882, 1316), (840, 1420), (800, 1475), (840, 1495), (865, 1520), (855, 1525), (790, 1505), (760, 1520), (740, 1560), (725, 1600), (700, 1640), (715, 1650), (680, 1650), (660, 1630), (650, 1570), (635, 1550), (630, 1530), (650, 1510), (690, 1495), (730, 1480), (800, 1390)],
              [(920, 1352), (958, 1350), (900, 1500), (870, 1580), (930, 1580), (948, 1580), (950, 1600), (880, 1615), (840, 1640), (845, 1700), (850, 1760), (830, 1765), (800, 1760), (790, 1730), (760, 1700), (735, 1700), (730, 1680), (745, 1660), (790, 1640), (810, 1610), (850, 1540)]],
        foot=(760, 1620), K=8, N=5),
    'robin': dict(
        src='robin-gwillim/robin-gwillim-1920.jpg', credit='Copsychus saularis (oriental magpie-robin, male), Elizabeth Gwillim c.1801, McGill University Blacker-Wood Library, public domain', paper=(100, 0, 0), seed=(60, 60), thr=6, face=1, sc=1,
        poly=[[(932, 338), (764, 345), (673, 386), (591, 468), (509, 541), (436, 614), (364, 705), (309, 745), (245, 777), (182, 832), (118, 905), (82, 959), (77, 1005), (109, 1023), (182, 995), (255, 959), (300, 923), (355, 886), (418, 841), (455, 832), (509, 850), (564, 855), (573, 832), (600, 805), (636, 777), (682, 745), (723, 718), (759, 682), (809, 655), (814, 595), (814, 432), (818, 409), (835, 392), (900, 388), (934, 372)],
              [(480, 790), (430, 796), (380, 830), (330, 885), (280, 950), (240, 1010), (230, 1050), (260, 1050), (300, 1010), (340, 960), (390, 905), (440, 850), (480, 815)],
              [(455, 815), (500, 820), (540, 850), (580, 880), (640, 900), (700, 910), (740, 925), (775, 945), (775, 960), (745, 988), (690, 990), (640, 985), (600, 975), (555, 962), (535, 965), (470, 950), (450, 930), (430, 880)],
              [(749, 665), (719, 709), (676, 742), (632, 769), (599, 796), (566, 824), (555, 848), (534, 840), (506, 805), (468, 791), (430, 797), (397, 824)]],
        gate=lambda L, A, B, X, Y: L < 50, free=[[(790, 362), (938, 362), (938, 400), (880, 410), (800, 445)], [(750, 568), (730, 610), (690, 645), (620, 672), (540, 685), (460, 700), (400, 720), (360, 732), (350, 740), (400, 745), (470, 730), (550, 715), (630, 700), (700, 685), (740, 655), (758, 600)], [(749, 665), (719, 709), (676, 742), (632, 769), (599, 796), (566, 824), (555, 848), (534, 840), (506, 805), (468, 791), (430, 797), (397, 824)], [(480, 790), (430, 796), (380, 830), (330, 885), (280, 950), (240, 1010), (230, 1050), (260, 1050), (300, 1010), (340, 960), (390, 905), (440, 850), (480, 815)]], solid=[[(750, 568), (730, 610), (690, 645), (620, 672), (540, 685), (460, 700), (400, 720), (360, 732), (350, 740), (400, 745), (470, 730), (550, 715), (630, 700), (700, 685), (740, 655), (758, 600)], [(749, 665), (719, 709), (676, 742), (632, 769), (599, 796), (566, 824), (555, 848), (534, 840), (506, 805), (468, 791), (430, 797), (397, 824)], [(480, 790), (430, 796), (380, 830), (330, 885), (280, 950), (240, 1010), (230, 1050), (260, 1050), (300, 1010), (340, 960), (390, 905), (440, 850), (480, 815)]],
        foot=(590, 930), K=7, N=5),
    'parakeet': dict(
        src='parakeet-keulemans/parakeet-1876.jpg', credit='Palaeornis torquatus (rose-ringed parakeet), J. G. Keulemans 1876, Onze vogels in huis en tuin, public domain', paper=(97, 0, 3.7), seed=(60, 60), face=-1,
        poly=[(170, 450), (260, 395), (480, 385), (700, 470), (900, 560), (1150, 720), (1350, 950), (1500, 1200), (1640, 1500), (1620, 1900), (1640, 2330),
              (1540, 2350), (1450, 2000), (1330, 1700), (1170, 1450), (1020, 1400), (1010, 1430), (680, 1430), (580, 1390), (560, 1260), (640, 1180), (560, 1050),
              (380, 880), (200, 640), (150, 530)],
        gate=lambda L, A, B, X, Y: (A < -16) & (B > 14),
        free=[[(150, 380), (700, 380), (720, 760), (520, 780), (230, 720), (150, 560)], [(620, 1270), (660, 1215), (740, 1195), (790, 1195), (800, 1230), (770, 1265), (760, 1330), (745, 1390), (715, 1395), (700, 1310), (640, 1285)], [(890, 1230), (960, 1225), (1000, 1250), (960, 1265), (900, 1262)]], foot=(780, 1290), K=8, N=5),
}
R, name = sys.argv[1], sys.argv[2]
c = S[name]; sc = c.get('sc', .5); H = 400
im = Image.open(f"{R}/{c['src']}").convert('RGB')
im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
lab = color.rgb2lab(np.asarray(im) / 255.)
L, A = lab[..., 0], lab[..., 1]

def poly(pts):
    if isinstance(pts[0][0], (list, tuple)): return np.any([poly(q) for q in pts], 0)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * sc, y * sc) for x, y in pts], fill=1); return np.asarray(m) > 0
Y, X = np.mgrid[:im.height, :im.width] / sc

d = np.sqrt(((ndi.gaussian_filter(lab, (2, 2, 0)) - np.array(c['paper'])) ** 2).sum(-1))
sx, sy = (round(v * sc) for v in c['seed'])
paper = (d < c.get('thr', 12)) if c.get('open') else segmentation.flood((d < c.get('thr', 12)).astype(np.uint8), (sy, sx), tolerance=0)
band = poly(c['band']) if 'band' in c else None
branch = band & (L > 8) & (L < 45) & ~((A > 28) & (A > lab[..., 2])) if band is not None else np.zeros_like(paper)
m = (~paper | (poly(c['solid']) if 'solid' in c else False)) & poly(c['poly']) & ~branch
if 'gate' in c:
    m &= c['gate'](L, A, lab[..., 2], X, Y) | np.any([poly(f) for f in c.get('free', [])] or [np.zeros_like(m)], 0)
m = ndi.binary_opening(m, iterations=2)
lb, n = ndi.label(m); sz = ndi.sum(m, lb, range(1, n + 1))
m = np.isin(lb, [i + 1 for i in np.argsort(sz)[::-1][:3] if sz[i] > 1500])
if band is not None:
    rows = np.nonzero(band.any(1))[0]; win = np.zeros_like(m); win[max(rows[0] - 40, 0):rows[-1] + 40] = True
    full = ndi.binary_fill_holes(m | (band & convex_hull_image(m & win)))
else:
    full = m if c.get('open') else ndi.binary_fill_holes(m)
full = ndi.binary_opening(full, iterations=2)
hole = full & ~m
iy, ix = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
near = ndi.gaussian_filter(lab[iy, ix], (5, 5, 0))
lab = np.where(hole[..., None], near, lab)
m = full
nrm = np.array([100, 128, 128.])
lab = restoration.denoise_tv_chambolle(lab / nrm, weight=.04, channel_axis=-1) * nrm

cent, _ = kmeans2(lab[m][::5], c['K'], minit='++', seed=1)
lv = ((lab[..., None, :] - cent) ** 2).sum(-1).argmin(-1)
lv = np.stack([ndi.gaussian_filter(((lv == k) & m).astype(float), 1.6) for k in range(c['K'])]).argmax(0)

def merge(lv, K, speck):
    for k in range(K):
        mk = (lv == k) & m; small = mk & ~morphology.remove_small_objects(mk, max_size=speck)
        l2, n2 = ndi.label(small)
        for i in range(1, n2 + 1):
            ring = ndi.binary_dilation(l2 == i, iterations=2) & ~small & m
            if ring.any(): lv[l2 == i] = np.bincount(lv[ring]).argmax()
    return lv
lv = merge(lv, c['K'], 60)
T = lab[..., 0]
q = c.get('q', [10, 24, 40, 58])[:c['N'] - 1]
tv = sum((ndi.gaussian_filter((T > t).astype(float), 1.4) > .5).astype(int) for t in q)
tv = merge(np.where(m, tv, 0), c['N'], 30)

yy, xx = np.nonzero(m); top, bot = yy.min(), yy.max(); k = H / (bot - top)
fx, fy = c['foot'][0] * sc, c['foot'][1] * sc
def path(cn):
    cn = measure.approximate_polygon(cn, .9 / k)
    if len(cn) < 4: return None
    p = np.round(np.c_[(cn[:, 1] - fx) * k, (cn[:, 0] - fy) * k]).astype(int); kk = [p[0]]
    for v in p[1:]:
        if (v != kk[-1]).any(): kk.append(v)
    p = np.array(kk)
    if len(p) < 3: return None
    return 'M%d %d' % tuple(p[0]) + ''.join('l%d %d' % tuple(b - a) for a, b in zip(p[:-1], p[1:])) + 'z'
def trace(mask, minlen=8):
    out = []
    for cn in measure.find_contours(np.pad(ndi.gaussian_filter(mask.astype(float), 1), 2), .5):
        if len(cn) > minlen:
            pth = path(cn - 2)
            if pth: out.append(pth)
    return out
hexc = lambda v: '#%02x%02x%02x' % tuple(np.clip(np.round(color.lab2rgb(v[None, None, :])[0, 0] * 255), 0, 255).astype(int))
area = [((lv == j) & m).sum() for j in range(c['K'])]
layers = [[hexc(lab[(lv == j) & m].mean(0)), trace((lv == j) & m)] for j in np.argsort(area)[::-1] if area[j]]
res = dict(h=H, w=int(round((xx.max() - xx.min()) * k)), x0=int(round((xx.min() - fx) * k)), y0=int(round((top - fy) * k)),
           base=hexc(lab[m].mean(0)), tone=[hexc(np.array([T[(tv == j) & m].mean() if ((tv == j) & m).any() else 50, 4, 9])) for j in range(c['N'])], sil=trace(m, 30), cl=layers, lv=[trace(tv >= j) for j in range(1, c['N'])])
if 'face' in c: res['face'] = c['face']
if 'head' in c: res['head'] = [int(round((c['head'][0] * sc - fx) * k)), int(round((c['head'][1] * sc - fy) * k))]
t = json.dumps(res, separators=(',', ':'))
open(f'assets/art/{name}.js', 'w').write('// Traced from %s.\n(window.SceneArt = window.SceneArt || {}).%s = %s;\n' % (c['credit'], name, t))
print('bytes %d gzip %d layers %d' % (len(t), len(gzip.compress(t.encode(), 9)), len(layers)))
pv = np.full(lab.shape, 96.); pv[m] = cent[lv[m]]
crop = (slice(top - 10, bot + 10), slice(xx.min() - 10, xx.max() + 10))
Image.fromarray((np.clip(color.lab2rgb(pv[crop]), 0, 1) * 255).astype(np.uint8)).save(f'/private/tmp/claude-504/s/822272449996/scratchpad/{name}-cl.png')
