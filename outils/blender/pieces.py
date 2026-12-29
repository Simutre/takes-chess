"""Modélise les six pièces Staunton et leurs fragments, puis exporte un .glb par pièce.

Usage :
  blender --background --factory-startup --python outils/blender/pieces.py -- public/modeles

Unité : 1 = une case. Dans Blender, Z est la hauteur et le cavalier regarde vers +X.
Chaque .glb contient un noeud "piece" et des noeuds "f_00", "f_01"... (fragments, origine
au centre de chacun). Matériau 0 "corps" = surface, matériau 1 "coeur" = tranche interne.
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

SORTIE = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
SEG = 56          # segments de révolution, pièce visible
SEG_FRAG = 28     # segments, pièces à fracturer
TAU = math.tau

# ---------------------------------------------------------------- profils


def profil(cmds, fin=1.0):
    """Transforme des commandes (M, L, C, A, S) en liste de points (rayon, hauteur)."""
    pts = []
    for c in cmds:
        k, a = c[0], c[1:]
        if k in "ML":
            pts.append((a[0], a[1]))
        elif k == "C":  # bézier cubique
            p0, p1, p2, p3 = pts[-1], a[0:2], a[2:4], a[4:6]
            n = max(4, int(12 * fin))
            for i in range(1, n + 1):
                t = i / n
                u = 1 - t
                pts.append(tuple(
                    u**3 * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t**3 * p3[j]
                    for j in (0, 1)))
        elif k == "A":  # bourrelet : corde vers (r, z) et flèche s vers l'extérieur
            (r0, z0), (r1, z1, s) = pts[-1], a
            n = max(3, int(7 * fin))
            dr, dz = r1 - r0, z1 - z0
            lg = math.hypot(dr, dz)
            nr, nz = dz / lg, -dr / lg
            for i in range(1, n + 1):
                t = i / n
                b = s * math.sin(math.pi * t) ** 0.75 if i < n else 0
                pts.append((r0 + dr * t + nr * b, z0 + dz * t + nz * b))
        elif k == "S":  # sphère depuis le rayon courant jusqu'au pôle
            cz, rad = a
            t0 = math.asin(min(1, pts[-1][0] / rad))
            n = max(6, int(16 * fin))
            for i in range(0, n + 1):
                t = (math.pi - t0) * (1 - i / n)
                pts.append((max(0, rad * math.sin(t)), cz + rad * math.cos(t)))
    propre = [pts[0]]
    for p in pts[1:]:
        if math.dist(p, propre[-1]) > 1e-4:
            propre.append(p)
    return propre


def socle(r):
    return [("M", 0, 0), ("L", r - .012, 0), ("L", r, .012), ("A", r, .085, .012),
            ("L", r - .028, .098), ("A", r - .062, .150, .026), ("L", r - .085, .156)]


PROFILS = {
    "pion": lambda: socle(.262) + [
        ("L", .168, .172), ("C", .118, .22, .092, .33, .083, .455),
        ("L", .148, .470), ("A", .148, .506, .014), ("L", .088, .522),
        ("S", .655, .148)],
    "tour": lambda: socle(.300) + [
        ("L", .212, .172), ("C", .182, .27, .168, .44, .165, .60),
        ("L", .205, .618), ("A", .205, .655, .014), ("L", .186, .668),
        ("C", .200, .69, .236, .70, .240, .745), ("L", .240, .825), ("L", 0, .825)],
    "fou": lambda: socle(.282) + [
        ("L", .188, .172), ("C", .125, .25, .092, .42, .083, .60),
        ("L", .160, .616), ("A", .160, .648, .013), ("L", .112, .660),
        ("A", .112, .690, .011), ("L", .080, .704),
        ("C", .150, .75, .182, .82, .150, .905), ("C", .125, .97, .075, 1.02, .030, 1.065),
        ("S", 1.105, .046)],
    "dame": lambda: socle(.322) + [
        ("L", .226, .172), ("C", .150, .28, .108, .52, .096, .84),
        ("L", .180, .858), ("A", .180, .894, .014), ("L", .134, .908),
        ("A", .134, .940, .012), ("L", .098, .954),
        ("C", .115, 1.04, .150, 1.13, .200, 1.190), ("L", .206, 1.212), ("L", .168, 1.222),
        ("C", .150, 1.275, .090, 1.305, .034, 1.315), ("S", 1.350, .044)],
    "roi": lambda: socle(.336) + [
        ("L", .240, .172), ("C", .165, .29, .122, .54, .110, .88),
        ("L", .198, .900), ("A", .198, .938, .015), ("L", .150, .952),
        ("A", .150, .986, .013), ("L", .112, 1.00),
        ("C", .125, 1.09, .150, 1.17, .198, 1.235), ("L", .204, 1.262), ("L", .180, 1.274),
        ("C", .150, 1.320, .080, 1.345, .040, 1.352), ("A", .034, 1.385, .010), ("L", 0, 1.39)],
    "cavalier": lambda: socle(.305) + [
        ("L", .235, .164), ("A", .228, .196, .010), ("L", 0, .200)],
}

# ---------------------------------------------------------------- maillages


def objet(nom, verts, faces, lisse=38):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(MAT_CORPS)
    me.materials.append(MAT_COEUR)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(lisse))
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def revolution(pts, seg):
    verts, faces, anneaux = [], [], []
    for r, z in pts:
        if r < 1e-5:
            anneaux.append([len(verts)] * seg)
            verts.append((0, 0, z))
        else:
            anneaux.append(list(range(len(verts), len(verts) + seg)))
            verts += [(r * math.cos(TAU * i / seg), r * math.sin(TAU * i / seg), z) for i in range(seg)]
    for a, b in zip(anneaux, anneaux[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            f = []
            for v in (a[i], a[j], b[j], b[i]):
                if v not in f:
                    f.append(v)
            if len(f) > 2:
                faces.append(f)
    return verts, faces


def coin(pts, a0, a1, n):
    """Part de gâteau fermée : pts = profil extérieur, plein jusqu'à l'axe."""
    pts = [(0, pts[0][1])] + list(pts) + [(0, pts[-1][1])]
    verts, faces = [], []
    m = len(pts)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        verts += [(r * math.cos(a), r * math.sin(a), z) for r, z in pts]
    for i in range(n):
        for k in range(m - 1):
            faces.append((i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1))
    faces.append(tuple(range(m)))
    faces.append(tuple(n * m + k for k in reversed(range(m))))
    return verts, faces


def bloc_annulaire(r0, r1, z0, z1, a0, a1, n=5):
    verts, faces = [], []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        verts += [(r * math.cos(a), r * math.sin(a), z)
                  for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]
    for i in range(n):
        for k in range(4):
            j = (k + 1) % 4
            faces.append((i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + j, i * 4 + j))
    faces += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
    return verts, faces


def boule(c, r, u=12, v=8):
    pts = [(r * math.sin(math.pi * i / v), -r * math.cos(math.pi * i / v)) for i in range(v + 1)]
    pts[0] = (0, -r)
    pts[-1] = (0, r)
    verts, faces = revolution(pts, u)
    return [(x + c[0], y + c[1], z + c[2]) for x, y, z in verts], faces


def fusion(*parts):
    verts, faces = [], []
    for v, f in parts:
        n = len(verts)
        verts += list(v)
        faces += [tuple(i + n for i in g) for g in f]
    return verts, faces


# ---------------------------------------------------------------- tête du cavalier

SILHOUETTE = [
    (.205, .17), (.215, .25), (.200, .34), (.150, .43), (.092, .505), (.062, .570),
    (.088, .617), (.150, .604), (.212, .566), (.268, .548), (.305, .580), (.318, .640),
    (.300, .705), (.250, .775), (.192, .855), (.150, .930), (.140, 1.0), (.118, 1.095),
    (.062, 1.020), (.0, 1.000), (-.085, .960), (-.160, .880), (-.212, .765), (-.238, .630),
    (-.240, .490), (-.228, .360), (-.222, .25), (-.215, .17)]


def catmull(pts, n=8, vifs=(17,)):
    out = []
    m = len(pts)
    for i in range(m):
        p0, p1, p2, p3 = (np.array(pts[(i + k) % m]) for k in (-1, 0, 1, 2))
        if i in vifs:
            p0 = p1
        if (i + 1) % m in vifs:
            p3 = p2
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                             + (3 * p1 - p0 - 3 * p2 + p3) * t**3))
    return np.array(out)


def distance_signee(X, Z, poly):
    """Positive à l'intérieur du polygone."""
    d = np.full(X.shape, 1e9)
    dedans = np.zeros(X.shape, bool)
    for a, b in zip(poly, np.roll(poly, -1, axis=0)):
        ab = b - a
        t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / (ab @ ab + 1e-12), 0, 1)
        d = np.minimum(d, np.hypot(X - a[0] - t * ab[0], Z - a[1] - t * ab[1]))
        if abs(ab[1]) > 1e-12:
            c = ((a[1] > Z) != (b[1] > Z)) & (X < ab[0] * (Z - a[1]) / ab[1] + a[0])
            dedans ^= c
    return np.where(dedans, d, -d)


def surface_nets(F, origine, pas):
    """Isosurface F = 0 (F < 0 à l'intérieur)."""
    S = F < 0
    nx, ny, nz = F.shape
    somme = np.zeros((nx - 1, ny - 1, nz - 1, 3))
    compte = np.zeros((nx - 1, ny - 1, nz - 1))
    sommets = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]

    def bloc(A, c):
        return A[c[0]:nx - 1 + c[0], c[1]:ny - 1 + c[1], c[2]:nz - 1 + c[2]]

    for a in sommets:
        for ax in range(3):
            if a[ax]:
                continue
            b = tuple(a[i] + (i == ax) for i in range(3))
            fa, fb = bloc(F, a), bloc(F, b)
            x = bloc(S, a) != bloc(S, b)
            t = np.where(x, fa / np.where(x, fa - fb, 1), 0)
            for i in range(3):
                somme[..., i] += np.where(x, a[i] + (t if i == ax else 0), 0)
            compte += x
    actif = compte > 0
    idx = -np.ones(actif.shape, int)
    idx[actif] = np.arange(actif.sum())
    cell = np.argwhere(actif)
    verts = (cell + somme[actif] / compte[actif][:, None]) * pas + np.array(origine)
    faces = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        s0 = np.take(S, range(F.shape[ax] - 1), axis=ax)
        s1 = np.take(S, range(1, F.shape[ax]), axis=ax)
        for e in np.argwhere(s0 != s1):
            if e[u] < 1 or e[v] < 1 or e[u] >= F.shape[u] - 1 or e[v] >= F.shape[v] - 1:
                continue
            q = []
            for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                c = e.copy()
                c[u] -= du
                c[v] -= dv
                q.append(int(idx[tuple(c)]))
            faces.append(tuple(q))
    return verts, faces


def tete_cavalier():
    pas = .0085
    xs, ys, zs = np.arange(-.30, .38, pas), np.arange(-.22, .22 + pas, pas), np.arange(.13, 1.15, pas)
    X, Z = np.meshgrid(xs, zs, indexing="ij")
    poly = catmull(SILHOUETTE)
    d = distance_signee(X, Z, poly)

    ep = np.interp(Z, [.15, .35, .55, .70, .85, .95, 1.1], [.180, .150, .122, .112, .100, .085, .060])
    museau = np.clip((X - .10) / .20, 0, 1) * np.clip((Z - .5) / .06, 0, 1)
    ep = ep * (1 - .36 * museau)
    ep += .036 * np.exp(-(((X - .105) / .075) ** 2 + ((Z - .690) / .085) ** 2))   # joue
    ep += .012 * np.exp(-(((X - .268) / .040) ** 2 + ((Z - .640) / .045) ** 2))   # naseau
    ep += .014 * np.exp(-(((X - .165) / .050) ** 2 + ((Z - .845) / .026) ** 2))   # arcade
    # crinière : une bande striée le long du dos
    ang = np.arctan2(Z - .55, X - .06)
    dos = (np.where(ang < 0, ang + TAU, ang) > 1.75) & (Z > .27) & ((X < -.06) | (Z > .90))
    bande = np.clip(1 - np.abs(d - .035) / .055, 0, 1) * dos
    stries = .5 + .5 * np.sin(np.where(ang < 0, ang + TAU, ang) * 26 + d * 30)
    ep += bande * (.026 - .034 * stries)
    # bouche
    bx, bz = np.array([.325, .598]), np.array([.205, .628])
    ab = bz - bx
    t = np.clip(((X - bx[0]) * ab[0] + (Z - bx[1]) * ab[1]) / (ab @ ab), 0, 1)
    ep -= .022 * np.exp(-(np.hypot(X - bx[0] - t * ab[0], Z - bx[1] - t * ab[1]) / .010) ** 2)

    r = .115
    bord = 1 - np.minimum(d / r, 1)
    Y = ys[None, :, None]
    F = (np.abs(Y) / ep[:, None, :]) ** 2 + (bord[:, None, :]) ** 2 - 1
    X3, Z3 = X[:, None, :], Z[:, None, :]
    # oeil en relief, naseau creusé, oreilles séparées
    for (cx, cz, cy, rad, signe) in ((.160, .802, .100, .025, -1), (.288, .660, .088, .017, 1)):
        s = (np.sqrt((X3 - cx) ** 2 + (Z3 - cz) ** 2 + (np.abs(Y) - cy) ** 2) - rad) / .06
        F = np.minimum(F, s) if signe < 0 else np.maximum(F, -s)
    oreille = np.where(Z3 > .985, (.020 + (Z3 - .985) * .12 - np.abs(Y)) / .05, -9)
    F = np.maximum(F, oreille)
    F = np.maximum(F, (.175 - Z3) / .05)
    return surface_nets(F, (xs[0], ys[0], zs[0]), pas)


# ---------------------------------------------------------------- outils objets


def appliquer(ob, nom, type_, **kw):
    m = ob.modifiers.new(nom, type_)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier=m.name)
    ob.select_set(False)


def joindre(obs, nom):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = nom
    ob.select_set(False)
    return ob


def croix():
    """Croix pattée du roi, dans le plan XZ."""
    z0, e = 1.385, .021
    p = [(-.030, 0), (.030, 0), (.017, .050), (.058, .036), (.058, .094), (.017, .080),
         (.032, .135), (-.032, .135), (-.017, .080), (-.058, .094), (-.058, .036), (-.017, .050)]
    n = len(p)
    verts = [(x, -e, z + z0) for x, z in p] + [(x, e, z + z0) for x, z in p]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    ob = objet("croix", verts, faces)
    appliquer(ob, "b", "BEVEL", width=.006, segments=2, limit_method="ANGLE")
    return ob


def construire(type_, seg, fin, nom):
    pts = profil(PROFILS[type_](), fin)
    obs = [objet(nom, *revolution(pts, seg))]
    if type_ == "tour":
        n = 6
        for i in range(n):
            a = TAU * i / n
            b = objet("m", *bloc_annulaire(.158, .240, .818, .925, a + .15, a + TAU / n - .15))
            obs.append(b)
    elif type_ == "fou":
        me = objet("fente", *fusion(([
            (x, y, z) for x in (-.03, .4) for y in (-.4, .4) for z in (-.014, .014)],
            [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])))
        me.matrix_world = Matrix.Translation((.035, 0, .885)) @ Matrix.Rotation(math.radians(-52), 4, "Y")
        bpy.context.view_layer.update()
        appliquer(obs[0], "f", "BOOLEAN", object=me, operation="DIFFERENCE", solver="EXACT")
        bpy.data.objects.remove(me)
        obs[0].data.set_sharp_from_angle(angle=math.radians(38))
    elif type_ == "dame":
        n = 9
        parts = []
        for i in range(n):
            a = TAU * i / n
            parts.append(boule((.188 * math.cos(a), .188 * math.sin(a), 1.232), .034,
                               12 if fin >= 1 else 8, 8 if fin >= 1 else 5))
        obs.append(objet("perles", *fusion(*parts)))
    elif type_ == "roi":
        obs.append(croix())
    elif type_ == "cavalier":
        t = objet("tete", *tete_cavalier(), lisse=180)
        appliquer(t, "l", "SMOOTH", factor=.5, iterations=2)
        appliquer(t, "d", "DECIMATE", ratio=.22 if fin >= 1 else .05)
        t.data.shade_smooth()
        if fin >= 1:
            t.data.set_sharp_from_angle(angle=math.radians(60))
        obs.append(t)
    return joindre(obs, nom)


def recentrer(ob):
    vs = [v.co for v in ob.data.vertices]
    lo = Vector([min(v[i] for v in vs) for i in range(3)])
    hi = Vector([max(v[i] for v in vs) for i in range(3)])
    c = (lo + hi) / 2
    ob.data.transform(Matrix.Translation(-c))
    ob.location = c


def briques():
    """La tour découpée en rangs de briques décalés, plus ses six merlons."""
    pts = profil(PROFILS["tour"](), .6)[1:-1]
    coupes = [0, .156, .31, .46, .612, .745, .825]

    def r_a(z):
        for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
            if z0 <= z <= z1 and z1 > z0:
                return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
        return pts[-1][0]
    obs = []
    for k, (za, zb) in enumerate(zip(coupes, coupes[1:])):
        bande = [(r_a(za + 1e-6), za)] + [p for p in pts if za + 1e-3 < p[1] < zb - 1e-3] + [(r_a(zb - 1e-6), zb)]
        n = 6
        for i in range(n):
            a0 = TAU * (i + (.5 if k % 2 else 0)) / n
            obs.append(objet("f", *coin(bande, a0, a0 + TAU / n, 5), lisse=30))
    for i in range(6):
        a = TAU * i / 6
        obs.append(objet("f", *bloc_annulaire(.158, .240, .825, .925, a + .15, a + TAU / 6 - .15), lisse=30))
    for ob in obs:  # tranches internes : faces planes tournées vers l'axe ou horizontales internes
        for p in ob.data.polygons:
            ext = max(math.hypot(ob.data.vertices[v].co.x, ob.data.vertices[v].co.y) for v in p.vertices)
            inn = min(math.hypot(ob.data.vertices[v].co.x, ob.data.vertices[v].co.y) for v in p.vertices)
            if inn < 1e-4 and ext > .02 and p.center.z < .82:
                p.material_index = 1
    return obs


def fracturer(ob, n, graine):
    """Fracture de Voronoï par coupes successives."""
    rnd = random.Random(graine)
    vs = [v.co.copy() for v in ob.data.vertices]
    haut = max(v.z for v in vs)
    germes = []
    essais = 0
    while len(germes) < n and essais < 5000:
        essais += 1
        z = haut * ((len(germes) + rnd.random()) / n)
        proche = [v for v in vs if abs(v.z - z) < .06] or vs
        w = rnd.choice(proche)
        p = Vector((w.x * .7, w.y * .7, z))
        if all((p - q).length > .10 for q in germes):
            germes.append(p)
    src = bmesh.new()
    src.from_mesh(ob.data)
    out = []
    for i, g in enumerate(germes):
        bm = src.copy()
        for j, h in enumerate(germes):
            if i == j or not bm.faces:
                continue
            res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                                         plane_co=(g + h) / 2, plane_no=(h - g), clear_outer=True)
            bords = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge) and e.is_valid and e.is_boundary]
            if bords:
                f = bmesh.ops.triangle_fill(bm, edges=bords, use_beauty=True)
                for x in f["geom"]:
                    if isinstance(x, bmesh.types.BMFace):
                        x.material_index = 1
                        x.smooth = False
        if len(bm.faces) > 3:
            me = bpy.data.meshes.new("f")
            me.materials.append(MAT_CORPS)
            me.materials.append(MAT_COEUR)
            bm.normal_update()
            bm.to_mesh(me)
            me.set_sharp_from_angle(angle=math.radians(38))
            o = bpy.data.objects.new("f", me)
            bpy.context.scene.collection.objects.link(o)
            out.append(o)
        bm.free()
    src.free()
    return out


# ---------------------------------------------------------------- programme

os.makedirs(SORTIE, exist_ok=True)
FRAGMENTS = {"pion": 11, "cavalier": 18, "fou": 16, "dame": 24, "roi": 22}
for rang, type_ in enumerate(PROFILS):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT_CORPS = bpy.data.materials.new("corps")
    MAT_COEUR = bpy.data.materials.new("coeur")
    piece = construire(type_, SEG, 1, "piece")
    if type_ == "tour":
        frags = briques()
    else:
        brut = construire(type_, SEG_FRAG, .5, "brut")
        frags = fracturer(brut, FRAGMENTS[type_], 7 + rang)
        bpy.data.objects.remove(brut)
    for i, f in enumerate(frags):
        recentrer(f)
        f.name = f.data.name = f"f_{i:02d}"
    bpy.ops.object.select_all(action="SELECT")
    chemin = os.path.join(SORTIE, f"{type_}.glb")
    bpy.ops.export_scene.gltf(filepath=chemin, export_format="GLB", use_selection=True,
                              export_yup=True, export_texcoords=False, export_animations=False)
    tris = sum(len(p.vertices) - 2 for p in piece.data.polygons)
    print(f"PIECE {type_}: {tris} triangles, {len(frags)} fragments, {os.path.getsize(chemin) // 1024} Ko")
