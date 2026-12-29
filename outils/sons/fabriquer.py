"""Fabrique les bruitages du jeu à partir de vrais enregistrements libres.

Usage (Blender sert seulement de Python avec décodeur audio) :
  blender --background --factory-startup --python outils/sons/fabriquer.py -- <cache> public/sons

Sources et licences : voir CREDITS.md. Chaque son du jeu superpose plusieurs prises réelles
(bois, pierre, métal, orchestre), calées sur leur attaque, puis normalisées.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import aud
import numpy as np

CACHE, SORTIE = [os.path.abspath(p) for p in sys.argv[sys.argv.index("--") + 1:][:2]]
FE = 44100
LAV = "https://raw.githubusercontent.com/Robj1925/free-sfx-library/HEAD/sounds/lavender-cc0-sounds/"
VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/HEAD/"
RACINES = {
    "K": LAV + "kenney_impactsounds/Audio/", "J": LAV + "kenney_rpgaudio/Audio/",
    "S": LAV + "sci-fi-sounds/Audio/", "R": LAV + "75-cc0-breaking-falling-hit-sfx/bfh1_",
    "W": LAV + "100-CC0-wood-metal-SFX/", "G": LAV + "80-CC0-RPG-SFX/", "B": LAV + "25-CC0-bang-sfx/",
    "C": LAV + "100-CC0-SFX/", "D": LAV + "100-cc0-sfx-2/sfx100v2_", "O": LAV + "Micro Pack - Organic Wooshes/",
    "A": LAV + "80-CC0-creature-SFX/", "E": LAV + "../redeclipse-ambience/", "Z": LAV + "kenney_casinoaudio/Audio/",
    "V": VSCO + "VSCO 1 Percussion/", "Y": VSCO, "M": VSCO + "Miscellania Raw/Misc 2/",
    "H": "https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0118468.s00",
}


def L(src, g=1.0, at=0.0, p=1.0, d=None, fo=0.06, fi=0.0, lp=None, hp=None, deb=0.0, inv=False):
    """Une couche : source, gain, départ, hauteur, durée, fondus, filtres, début dans la prise, à l'envers."""
    return dict(src=src, g=g, at=at, p=p, d=d, fo=fo, fi=fi, lp=lp, hp=hp, deb=deb, inv=inv)


TIMB = "Y:Percussion/Timpani/Timpani"
HARPE = "Y:Strings/Harp/KSHarp_"
GR = "V:drums/bass/"
CYMB = "V:varMetal/Cymbals/"
DIV = "V:varMetal/various/"

NOMS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MIDI = lambda n: NOMS.index(n[:-1]) + 12 * int(n[-1])
JEUX = {
    "trompette": ("Y:Brass/Trumpet/stac/Sum_SHTrumpet_stac_%s_v3_rr1.wav", "A#3 A2 A4 C3 C5 D#3 D4 F2 F3 F4 G3"),
    "trompette_t": ("Y:Brass/Trumpet/sus/Sum_SHTrumpet_sus_%s_v3_rr1.wav", "A#3 A2 A4 C3 C5 D#3 D4 F2 F4 G3"),
    "cor": ("Y:Brass/F Horn/stac/MOHorn_stac_%s_v3_rr1.wav", "A#1 A2 C3 D2 D4 F2 F4"),
    "cor_t": ("Y:Brass/F Horn/sus/MOHorn_sus_%s_v3_1.wav", "A#1 A2 C3 C1 D2 F2 G1"),
    "trombone": ("Y:Brass/Tenor Trombone/stac/tenortbn_stac_%s_v3_rr1.wav", "A#0 A#1 A#2 D3 F1 F2"),
    "harpe": (HARPE + "%s_mf.wav", "A2 A4 A6 B1 B3 B5 B6 C3 C5 D2 D4 D6 E3 E5 F2 F4 F6 G3 G5"),
    "violons": ("Y:Strings/Violin Section/Trem/VlnEns_Trem_%s_v2.wav", "A2 A3 B2 B4 C4 D3 D5 E4 G2 G4"),
    "celli": ("Y:Strings/Cello Section/spic/spic_%s_v2_RR1.wav", "A2 B1 B3 C1 C3 D2 D4 E1 E3 F2"),
}


def N(jeu, note, g=1.0, at=0.0, d=None, fo=0.12, **k):
    """Une note jouée par l'échantillon le plus proche."""
    motif, dispo = JEUX[jeu]
    proche = min(dispo.split(), key=lambda n: abs(MIDI(n) - MIDI(note)))
    c = L(motif % proche, g, at, 2 ** ((MIDI(note) - MIDI(proche)) / 12), d, fo, **k)
    return c


def accord(jeu, notes, g=1.0, at=0.0, **k):
    return [N(jeu, n, g, at, **k) for n in notes.split()]


def arpege(jeu, notes, g, pas, at=0.0, **k):
    return [N(jeu, n, g, at + i * pas, **k) for i, n in enumerate(notes.split())]


# nom -> (niveau, [variantes]) ; une variante est une liste de couches
SONS = {
    # --- jeu courant
    "pose": (.5, [[L(f"K:impactWood_light_00{i}.ogg", 1, p=.86), L(f"Z:chipLay{i + 1}.ogg", .35, p=.8)] for i in range(3)]),
    "prise": (.72, [[L(f"K:impactWood_heavy_00{i}.ogg", 1), L(f"K:impactPlank_medium_00{i}.ogg", .6, .012), L("K:impactSoft_heavy_000.ogg", .5)] for i in range(3)]),
    "echec": (.6, [[*accord("celli", "D3 A3", .9), L(TIMB + "3_Hit_v3_rr1_Sum.wav", .7, d=.9, fo=.5), *accord("violons", "D4", .22, d=.7, fo=.4, fi=.05)]]),
    "fin": (.85, [[*accord("cor", "C3 G2 E3", .5), *accord("trompette", "G3", .6), *accord("trompette", "C4", .6, .2), *accord("trompette", "E4", .6, .4),
                  *accord("trompette_t", "G4 C4", .6, .6, d=1.5, fo=.8), *accord("cor_t", "C3 G2", .6, .6, d=1.5, fo=.8),
                  L(TIMB + "2_Hit_v4_rr1_Sum.wav", .8, .6, d=1.8, fo=1), L(CYMB + "clash/crash_hit_mp_loose.wav", .35, .6, d=2, fo=1.4)]]),
    "promotion": (.6, [[*arpege("harpe", "C4 E4 G4 C5 E5 G5", .7, .055, d=1.2, fo=.7), L(DIV + "bell_tree_scrape1.wav", .3, .1, d=1.3, fo=.8), *accord("cor_t", "C3 G2", .3, .28, d=.9, fo=.5, fi=.06)]]),
    # --- mouvement
    "souffle": (.42, [[L(f"O:Swish {i}.wav", 1, p=.8)] for i in (1, 2, 4, 5)]),
    "elan": (.55, [[L(f"O:Twirl {i}.wav", .9, p=.72, d=.8, fo=.4), L(f"O:Swish {i + 2}.wav", .6, p=.55)] for i in (1, 2)]),
    "pas": (.4, [[L(f"K:footstep_wood_00{i}.ogg", 1, p=.9)] for i in range(4)]),
    "sabot": (.55, [[L(f"K:footstep_wood_00{i}.ogg", 1, p=1.12), L(f"R:wood_hit_0{i % 3 + 1}.ogg", .55, p=1.25)] for i in range(4)]),
    "glissade": (.5, [[L("G:item_stone_01.ogg", 1, d=.6, fo=.25), L("K:footstep_snow_001.ogg", .5, p=.7)], [L("G:item_stone_03.ogg", 1, d=.6, fo=.25), L("K:footstep_snow_002.ogg", .5, p=.7)]]),
    "hennissement": (.62, [[L("H:1", 1, d=1.5, fo=.5, hp=220)], [L("H:2", 1, d=1.6, fo=.5, hp=220)], [L("H:3", 1, d=1.6, fo=.5, hp=220)]]),
    # --- chocs
    "bois": (.55, [[L(f"K:impactWood_medium_00{i}.ogg", 1)] for i in range(4)]),
    "impact": (.95, [[L(f"K:impactWood_heavy_00{i}.ogg", .8, p=.8), L(f"K:impactPunch_heavy_00{i}.ogg", .8, p=.75), L(GR + "bdrum_muted_ff_1.wav", 1, d=.8, fo=.5)] for i in range(4)]),
    "choc": (.8, [[L(f"K:impactMetal_heavy_00{i}.ogg", .7), L(f"K:impactBell_heavy_00{i}.ogg", .5, p=1.2), L(f"K:impactPunch_medium_00{i}.ogg", .6)] for i in range(4)]),
    "coup": (.7, [[L(f"K:impactPunch_medium_00{i}.ogg", 1), L(f"K:impactPlank_medium_00{i}.ogg", .7)] for i in range(4)]),
    "pichenette": (.5, [[L("K:impactWood_light_001.ogg", 1, p=1.5), L("K:impactGlass_light_000.ogg", .35, p=1.3)]]),
    "tambour": (.85, [[L(TIMB + f"{i}_Hit_v3_rr1_Sum.wav", 1, d=1.5, fo=1)] for i in (2, 3)]),
    "pouf": (.55, [[L(f"K:impactSoft_heavy_00{i}.ogg", 1, p=.8), L("K:footstep_snow_000.ogg", .5, p=.6), L(f"J:cloth{i + 1}.ogg", .5)] for i in range(3)]),
    # --- destruction
    "fissure": (.75, [[L(f"R:rock_breaking_0{i}.ogg", 1), L(f"R:wood_breaking_0{i}.ogg", .6)] for i in (1, 2, 3)]),
    "eboulement": (.85, [[L("R:rock_falling_01.ogg", 1), L("G:stones_03.ogg", .9, .1), L("R:rock_falling_09.ogg", .8, .32), L("G:stones_02.ogg", .6, .5), L(GR + "bdrum_roll_short_1.wav", .7, d=1.3, fo=.8)],
                         [L("R:rock_falling_03.ogg", 1), L("G:stones_01.ogg", .9, .12), L("R:rock_falling_08.ogg", .8, .3), L("G:stones_04.ogg", .7, .55), L(GR + "bdrum_roll_short_2.wav", .7, d=1.3, fo=.8)]]),
    "explosion": (1.0, [[L(f"B:cannon_0{a}.ogg", .9), L(f"B:bang_0{b}.ogg", .8), L(f"R:rock_breaking_0{a}.ogg", .7, .01), L(f"R:rock_falling_0{c}.ogg", .45, .22), L("S:lowFrequency_explosion_000.ogg", .45, lp=900), L(GR + f"bdrum_fff_{a}.wav", 1, d=1.8, fo=1.2)] for a, b, c in ((1, 1, 1), (2, 2, 3), (1, 3, 8))]),
    "verre": (.6, [[L(f"R:glass_breaking_0{i}.ogg", 1), L(f"R:glass_falling_0{i}.ogg", .5, .15)] for i in (1, 3)]),
    "brique": (.6, [[L("K:impactMining_000.ogg", .8, p=.85), L("G:item_stone_02.ogg", .9)], [L("K:impactMining_002.ogg", .8, p=.85), L("G:item_stone_04.ogg", .9)]]),
    "canon": (1.0, [[L("B:cannon_03.ogg", 1), L("B:cannon_01.ogg", .6, p=.8), L(GR + "bdrum_fff_1.wav", .9, d=1.5, fo=1)]]),
    "tonnerre": (1.0, [[L("D:thunder_01.ogg", 1, d=2.3, fo=1.3), L(f"B:bang_0{b}.ogg", 1, p=.8), L(f"W:wood_cracking_0{b}.ogg", .6, p=.7), L(GR + f"bdrum_roll_short_{r}.wav", .8, .12, d=1.6, fo=1.2), L(GR + "bdrum_fff_2.wav", .7, d=1.6, fo=1)] for b, r in ((3, 1), (1, 2))]),
    "grondement": (.7, [[L(GR + "bdrum_roll1.wav", 1, d=1.8, fi=.15, fo=.7), L("G:stones_02.ogg", .4, .1, p=.6), L("G:item_stone_03.ogg", .5, .3, p=.55)]]),
    "roulement": (.7, [[L(f"G:item_stone_0{a}.ogg", .9, p=.6), L(f"D:stones_0{b}.ogg", .5, .12, p=.7, lp=3500), L(f"G:item_stone_0{b}.ogg", .9, .35, p=.6), L(GR + f"bdrum_roll_short_{r}.wav", .8, d=1.2, fi=.1, fo=.5), L(f"G:stones_0{a}.ogg", .4, .2)] for a, b, r in ((1, 3, 2), (3, 1, 1), (4, 2, 2))]),
    # --- mécanismes
    "chaine": (.62, [[L("G:chain_01.ogg", 1, lp=5200), L("G:chain_03.ogg", .8, .18, lp=5200)], [L("G:chain_02.ogg", 1, lp=5200), L("G:chain_03.ogg", .8, .1, p=1.1, lp=5200)]]),
    "grincement": (.6, [[L("J:creak1.ogg", 1, p=.75), L("W:wood_squeak_01.ogg", .5, .2, p=.7)], [L("J:creak2.ogg", 1, p=.75), L("W:wood_cracking_02.ogg", .45, .18, p=.8)], [L("J:creak3.ogg", 1, p=.72), L("W:wood_squeak_02.ogg", .5, .12, p=.7)]]),
    "porte": (.9, [[L("J:doorClose_4.ogg", .9, p=.7), L("W:metal_slam_01.ogg", .6, p=.8), L("W:wood_slam_02.ogg", .8, p=.8), L(GR + "bdrum_muted_fff_1.wav", .8, d=.9, fo=.5)]]),
    "ressort": (.5, [[L(DIV + "flexatone_fast.wav", .6, d=.9, fo=.4), L("W:metal_spring_01.ogg", .7)]]),
    "bouchon": (.6, [[L("C:plop_01.ogg", 1), L("K:impactWood_light_002.ogg", .5)], [L("C:plop_02.ogg", 1), L("K:impactWood_light_000.ogg", .5)]]),
    "avale": (.75, [[L(f"C:plop_0{i}.ogg", .8, .16, p=.5), L("K:impactSoft_heavy_002.ogg", 1, p=.6), L(f"J:doorClose_{i}.ogg", .6, .02, p=.65, lp=2500), L(GR + "bdrum_muted_ff_1.wav", .8, .18, d=.7, fo=.4)] for i in (1, 2)]),
    # --- lames et sceptre
    "lame": (.6, [[L("G:blade_01.ogg", 1), L("O:Slash.wav", .8)], [L("G:blade_02.ogg", 1), L("O:Classic Swish 2.wav", .8)]]),
    "sceptre": (.95, [[L("K:impactMetal_heavy_001.ogg", .6, p=.8), L("K:impactWood_heavy_002.ogg", .8, p=.75), L("K:impactBell_heavy_002.ogg", .6, p=.7), L(TIMB + "1_Hit_v3_rr1_Sum.wav", 1, d=1.7, fo=1.2)]]),
    "boomerang": (.5, [[L(f"O:Twirl Smol {i}.wav", .9, k * .13, p=.9 + k * .03) for k, i in enumerate((1, 2, 3, 4, 5, 6))]]),
    # --- magie
    "aura": (.6, [[*accord("violons", "D3 A3", .5, d=1.3, fi=.35, fo=.5), L(DIV + "bell_tree_scrape2.wav", .35, .1, d=1.3, fo=.6), L(CYMB + "susp/susp_hit_softmall_roll2_cresc.wav", .5, d=1.2, fo=.3)]]),
    "magie": (.6, [[L(DIV + f"bell_tree_scrape{b}.wav", .55, d=1.3, fo=.8), *arpege("harpe", h, .7, .055, d=1.0, fo=.7), L(f"M:glock_glisses/glock_fx_up_pentatonic_med_0{g}.wav", .28, .04, d=.9, fo=.5)] for b, h, g in ((1, "D4 F#4 A4 D5 F#5", 1), (3, "E4 G4 B4 E5 G5", 2))]),
    "rayon": (.62, [[*accord("violons", v, .5, d=.8, fi=.03, fo=.25), L(f"V:varMetal/triangle/{k}_roll.wav", .3, d=.7, fo=.25), L(CYMB + "susp/susp_hit_softmall_roll2_cresc.wav", .45, d=.75, fo=.2, deb=.3), L("G:spell_fire_03.ogg", .35, d=.7, fo=.25, lp=4000)] for v, k in (("D4 A4", "1/triangle1"), ("E4 B4", "3/triangle3"))]),
    "hypnose": (.55, [[L(DIV + "flexatone_long.wav", .5, d=1.6, fi=.1, fo=.7, p=.7), *arpege("harpe", "C5 F#4 C5 F#4 C5 F#4", .5, .2, d=.7, fo=.5), *accord("violons", "C4 F#4", .25, d=1.5, fi=.3, fo=.6)]]),
    "electrique": (.62, [[L(f"R:glass_breaking_0{i}.ogg", .35, p=1.5, d=.25, fo=.15), L(f"W:wood_cracking_0{i}.ogg", .8, p=1.5), L(f"B:bang_0{i}.ogg", .5, p=1.5, d=.5, fo=.35), L("D:thunder_01.ogg", .6, .02, p=1.9, d=.6, fo=.45), L("G:spell_fire_07.ogg", .4, p=1.2)] for i in (1, 3)]),
    "vent": (.75, [[L("E:eerie_wind.ogg", 1, d=1.9, fi=.35, fo=.7, p=1.5), L("G:spell_fire_05.ogg", .5, .2, p=.6, d=1.4, fi=.2, fo=.6), *[L(f"O:Twirl {i}.wav", .5, .15 + k * .3, p=.65 + .08 * k, d=.8, fo=.3) for k, i in enumerate((1, 2, 3, 4))]]]),
    "evapore": (.5, [[L("G:spell_fire_01.ogg", .6, p=1.3, fi=.05), *arpege("harpe", "G4 B4 D5 F#5 A5", .5, .07, d=.9, fo=.7), L(DIV + "bell_tree_scrape3.wav", .4, .1, d=1.3, fo=.9)]]),
    "carillon": (.5, [[*arpege("harpe", h, .7, .06, d=1.3, fo=1), L(f"Y:Percussion/Glock/glock_medium_{g}.wav", .28, .06 * len(h.split()), d=1.4, fo=1)] for h, g in (("G4 C5 E5 G5 C6", "C6"), ("C5 G5 E5 C6", "G5"), ("E5 G5 C6", "C7"), ("C4 G4 E5 G5", "G6"))]),
    "montee": (.7, [[L(CYMB + "susp/susp_hit_softmall_roll2_cresc.wav", 1, d=1.1, fo=.08), L("Y:Percussion/Timpani/Rolls/Timpani3_Roll_v3_rr1_Sum.wav", .7, d=1.1, fi=.6, fo=.08), *accord("violons", v, .3, d=1.1, fi=.7, fo=.08)] for v in ("D3 A3", "E3 B3")]),
    # --- royal
    "fanfare": (.85, [[*arpege("trompette", "G3 G3 G3", .55, .1), *arpege("cor", "C3 C3 C3", .5, .1),
                      *accord("trompette_t", "C4 E4", .6, .32, d=.95, fo=.5), *accord("cor_t", "G2 C3", .6, .32, d=.95, fo=.5),
                      L(TIMB + "2_Hit_v4_rr1_Sum.wav", .8, .32, d=1.2, fo=.8), L(CYMB + "clash/crash_hit_mp_loose.wav", .3, .32, d=1.3, fo=1)]]),
    "royal": (.7, [[*accord("trombone", "C2 G2", .8), *accord("cor", "C3 D#3", .7), L(TIMB + "2_Hit_v3_rr1_Sum.wav", .8, d=1.1, fo=.8)]]),
    "drame": (.7, [[*accord("violons", "C3 D#3 F#3", .5, d=1.0, fi=.12, fo=.4), *accord("celli", "C2 C3", .8)]]),
    "soupir": (.6, [[L("A:breath.ogg", 1, p=.85, d=1.0, fo=.4)]]),
    "gong": (.8, [[L("V:varMetal/Gong/gong_hit_ff.wav", 1, d=2.2, fo=1.7)]]),
}

# ---------------------------------------------------------------- traitement


def url(src):
    c, reste = src.split(":", 1)
    return RACINES[c] + reste


def chemin(src):
    return os.path.join(CACHE, re.sub(r"[^A-Za-z0-9.#_-]+", "_", src))


def telecharger(src):
    f = chemin(src)
    if os.path.exists(f):
        return None
    base, reste = url(src).split("://", 1)
    hote, p = reste.split("/", 1)
    r = urllib.request.Request(f"{base}://{hote}/{urllib.parse.quote(os.path.normpath(p).replace(os.sep, '/'), safe='/?=&')}", headers={"User-Agent": "chess-game-asset-build/1.0"})
    try:
        data = urllib.request.urlopen(r, timeout=40).read()
    except Exception as e:
        return f"{src} : {e}"
    with open(f, "wb") as h:
        h.write(data)
    return None


MEM = {}


def prise(src):
    """Mono 44,1 kHz, silence de tête retiré, crête à 1."""
    if src not in MEM:
        s = aud.Sound(chemin(src))
        taux = s.specs[0]
        x = np.asarray(s.data(), np.float32)
        x = x.mean(axis=1) if x.ndim > 1 else x
        if taux != FE:
            x = np.interp(np.arange(0, len(x), taux / FE), np.arange(len(x)), x)
        x = x - x.mean()
        x = x / (np.abs(x).max() + 1e-9)
        debut = max(0, int(np.argmax(np.abs(x) > .03)) - 60)
        MEM[src] = x[debut:]
    return MEM[src]


def filtre(x, lp, hp):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / FE)
    if lp:
        X /= np.sqrt(1 + (f / lp) ** 4)
    if hp:
        X *= (f / hp) ** 2 / np.sqrt(1 + (f / hp) ** 4)
    return np.fft.irfft(X, len(x))


def couche(c):
    x = prise(c["src"])
    x = x[int(c["deb"] * FE):]
    if c["d"]:
        x = x[:int(c["d"] * c["p"] * FE) + 1]
    if c["p"] != 1:
        x = np.interp(np.arange(0, len(x) - 1, c["p"]), np.arange(len(x)), x)
    x = np.array(x, np.float64)
    if c["lp"] or c["hp"]:
        x = filtre(x, c["lp"], c["hp"])
    if c["inv"]:
        x = x[::-1].copy()
    for n, bout in ((int(c["fi"] * FE), 0), (int(c["fo"] * FE), 1)):
        n = min(n, len(x))
        if n > 1:
            r = np.linspace(0, 1, n) ** 1.5
            if bout:
                x[-n:] *= r[::-1]
            else:
                x[:n] *= r
    return x * c["g"], int(c["at"] * FE)


def sonie(x):
    """Niveau moyen des 150 ms les plus fortes : plus proche de l'oreille que la crête."""
    n = min(len(x), int(.15 * FE))
    e = np.convolve(x ** 2, np.ones(n) / n, "valid")
    return float(np.sqrt(e.max()))


os.makedirs(CACHE, exist_ok=True)
os.makedirs(SORTIE, exist_ok=True)
toutes = sorted({c["src"] for _, vs in SONS.values() for v in vs for c in v})
with ThreadPoolExecutor(8) as ex:
    erreurs = [e for e in ex.map(telecharger, toutes) if e]
for e in erreurs:
    print("MANQUE", e)
if erreurs:
    sys.exit(1)

index = {}
total = 0
for nom, (niveau, variantes) in SONS.items():
    index[nom] = len(variantes)
    for i, v in enumerate(variantes):
        cs = [couche(c) for c in v]
        x = np.zeros(max(len(a) + b for a, b in cs))
        for a, b in cs:
            x[b:b + len(a)] += a
        # queue inaudible retirée
        fort = np.nonzero(np.abs(x) > .004 * np.abs(x).max())[0]
        x = x[:fort[-1] + 1]
        x[-400:] *= np.linspace(1, 0, len(x[-400:]))
        x *= .24 * niveau / sonie(x)
        x = np.tanh(x * 1.0) if np.abs(x).max() > .95 else x  # limiteur doux
        f = os.path.join(SORTIE, f"{nom}-{i}.mp3")
        if os.path.exists(f):
            os.remove(f)
        aud.Sound.buffer(x.astype(np.float32).reshape(-1, 1), FE).write(
            f, FE, 1, aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, 96000, 4096)
        total += os.path.getsize(f)
        X = np.abs(np.fft.rfft(x)) ** 2
        centre = (np.fft.rfftfreq(len(x), 1 / FE) * X).sum() / X.sum()
        tpic = np.abs(x).argmax() / FE
        print(f"SON {nom}-{i}: {len(x) / FE:.2f}s crete {np.abs(x).max():.2f} pic@{tpic:.2f}s centre {centre:.0f}Hz")
with open(os.path.join(SORTIE, "index.json"), "w") as h:
    json.dump(index, h)
print(f"TOTAL {total // 1024} Ko, {len(toutes)} prises")
