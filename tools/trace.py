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
        src='bulbul-wellcome/V0022216-2000.jpg', credit='Ixos haemorrhous, W. E. Hitchcock 1858, Wellcome Collection V0022216, public domain', paper=(76, 6, 11.5), seed=(1700, 633),
        poly=[(1250, 340), (1330, 420), (1400, 700), (1540, 830), (1420, 880), (1260, 1150), (1180, 1300), (1180, 1470), (1000, 1490),
              (900, 1470), (990, 2160), (960, 2300), (480, 2290), (520, 1600), (510, 1250), (560, 1150), (780, 760), (1100, 560), (1200, 330)],
        band=[(430, 1230), (1200, 1290), (1200, 1470), (430, 1390)],
        foot=(940, 1370), K=8, N=5),
}
R, name = sys.argv[1], sys.argv[2]
c = S[name]; sc = .5; H = 400
im = Image.open(f"{R}/{c['src']}").convert('RGB')
im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
lab = color.rgb2lab(np.asarray(im) / 255.)
L, A = lab[..., 0], lab[..., 1]

def poly(pts):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * sc, y * sc) for x, y in pts], fill=1); return np.asarray(m) > 0

d = np.sqrt(((ndi.gaussian_filter(lab, (2, 2, 0)) - np.array(c['paper'])) ** 2).sum(-1))
sx, sy = (round(v * sc) for v in c['seed'])
paper = segmentation.flood((d < 12).astype(np.uint8), (sy, sx), tolerance=0)
band = poly(c['band'])
branch = band & (L > 8) & (L < 45) & ~((A > 28) & (A > lab[..., 2]))
m = ~paper & poly(c['poly']) & ~branch
m = ndi.binary_opening(m, iterations=2)
lb, n = ndi.label(m); sz = ndi.sum(m, lb, range(1, n + 1))
m = np.isin(lb, [i + 1 for i in np.argsort(sz)[::-1][:3] if sz[i] > 1500])
rows = np.nonzero(band.any(1))[0]; win = np.zeros_like(m); win[max(rows[0] - 40, 0):rows[-1] + 40] = True
full = ndi.binary_fill_holes(m | (band & convex_hull_image(m & win)))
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
q = [10, 24, 40, 58][:c['N'] - 1]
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
t = json.dumps(res, separators=(',', ':'))
open(f'assets/art/{name}.js', 'w').write('// Traced from %s.\n(window.SceneArt = window.SceneArt || {}).%s = %s;\n' % (c['credit'], name, t))
print('bytes %d gzip %d layers %d' % (len(t), len(gzip.compress(t.encode(), 9)), len(layers)))
pv = np.full(lab.shape, 96.); pv[m] = cent[lv[m]]
crop = (slice(top - 10, bot + 10), slice(xx.min() - 10, xx.max() + 10))
Image.fromarray((np.clip(color.lab2rgb(pv[crop]), 0, 1) * 255).astype(np.uint8)).save(f'/private/tmp/claude-504/s/822272449996/scratchpad/{name}-cl.png')
