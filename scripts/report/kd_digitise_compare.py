"""Read Kinsey & Dumas (2008) force histories from the vector paths of the paper's PDF (Figs. 9 and 12) and compare
them with our averaged OpenFOAM cycles.

    python3 kd_digitise_compare.py <K&D preprint PDF> <AE471_data/08_phase5_cases> <out dir>

Writes kinsey_dumas_2008_digitised_curves.csv, openfoam_averaged_cycles_80c.csv, kd_curve_comparison.csv and the
figures fig15_kd_compare_caseI.png, fig16_kd_compare_caseII.png. Needs pdfplumber, numpy, pandas, matplotlib.
The page numbers and plot rectangles are those of the AIAA J. preprint (21 pages)."""
import os, re, sys
import numpy as np, pandas as pd, pdfplumber
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from cycle_stats import phase_bins

PDF, RUNS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
pl = pdfplumber.open(PDF)
p10, p13 = pl.pages[9], pl.pages[12]           # Fig. 9 and Fig. 12
NUM = re.compile(r"^-?\d+\.\d+$")


def style(o):
    d = o.get("dash"); d = tuple(d[0]) if d else ()
    return d, tuple(round(v, 2) for v in (o.get("stroking_color") or ()))


def xmap(p, rect):
    """x axis from the tick labels under the plot"""
    x0, top, x1, bot = rect
    xs = [(float(w["text"]), (w["x0"] + w["x1"]) / 2) for w in p.extract_words() if NUM.match(w["text"])
          and bot - 2 <= w["top"] < bot + 15 and x0 - 4 <= (w["x0"] + w["x1"]) / 2 <= x1 + 8]
    return np.polyfit([v[1] for v in xs], [v[0] for v in xs], 1)


def ymap(p, rect):
    """y axis from the major tick marks on the left frame, matched to the nearest label"""
    x0, top, x1, bot = rect
    labs = [(float(w["text"]), (w["top"] + w["bottom"]) / 2) for w in p.extract_words() if NUM.match(w["text"])
            and w["x1"] <= x0 + 2 and w["x0"] > x0 - 30 and top - 8 <= (w["top"] + w["bottom"]) / 2 <= bot + 8]
    ticks = sorted({round(l["top"], 2) for l in p.lines if abs(l["top"] - l["bottom"]) < 0.05 and x0 - 1 <= l["x0"] <= x0 + 1.5
                    and 1.5 < l["x1"] - l["x0"] < 8 and top - 2 <= l["top"] <= bot + 2})
    pairs = [(v, min(ticks, key=lambda q: abs(q - yc))) for v, yc in labs]
    pairs = [(v, t) for (v, t), (_, yc) in zip(pairs, labs) if abs(t - yc) < 4]
    return np.polyfit([t for _, t in pairs], [v for v, _ in pairs], 1)


def collect(p, rect, sel, kind):
    x0, top, x1, bot = rect
    P = [pt for o in (p.curves if kind == "curve" else p.lines)
         if o["x0"] >= x0 - 1 and o["x1"] <= x1 + 1 and o["top"] >= top - 1 and o["bottom"] <= bot + 1 and sel(o) for pt in o["pts"]]
    P = np.array(P, float)
    x, y = np.polyval(xmap(p, rect), P[:, 0]), np.polyval(ymap(p, rect), P[:, 1])
    o = np.argsort(x, kind="stable"); x, y = x[o], y[o]
    k = np.r_[True, np.diff(x) > 1e-6]
    return x[k], y[k]


BLACK = (0.0, 0.0, 0.0, 1.0)
RECT9 = {"CX": (133, 76, 295, 178), "CY": (327, 76, 489, 179), "CM": (133, 205, 295, 308)}
RECT12 = {"I": (228, 261, 394, 418), "II": (227, 465, 394, 628)}
COL12 = {"CP": BLACK, "CY": (0.89, 0.77, 0.0, 0.0), "CPth": (0.94, 0.0, 1.0, 0.0), "Vy": (0.15, 0.93, 0.95, 0.04)}
KD = {}
for q, r in RECT9.items():          # 72k cells: dashed; 253k cells: solid
    for lab, dash in (("72k", (4.325,)), ("253k", ())):
        KD[("I", q, lab)] = collect(p10, r, lambda o, d=dash: style(o) == (d, BLACK) and len(o["pts"]) >= 50, "curve")
for q, col in COL12.items():        # Fig. 12a is drawn as short segments, Fig. 12b as polylines
    KD[("I", q, "fig12")] = collect(p13, RECT12["I"], lambda o, c=col: style(o)[1] == c and abs(o.get("linewidth", 0) - 0.55) < 0.05
                                    and np.hypot(o["x1"] - o["x0"], o["bottom"] - o["top"]) < 4, "line")
    KD[("II", q, "fig12")] = collect(p13, RECT12["II"], lambda o, c=col: style(o)[1] == c and abs(o.get("linewidth", 0) - 0.56) < 0.03, "curve")
for c, f in (("I", 0.14), ("II", 0.18)):
    print(f"check Case {c}: heave-velocity amplitude {np.abs(KD[(c, 'Vy', 'fig12')][1]).max():.3f} (exact {2 * np.pi * f:.3f})")
x, y = KD[("I", "CX", "253k")]
print("check 253k: mean CX %.3f (Table 2: 2.019), peak CY %.3f (1.942), peak CM %.3f (0.664)"
      % (np.trapezoid(y, x) / (x[-1] - x[0]), np.abs(KD[("I", "CY", "253k")][1]).max(), np.abs(KD[("I", "CM", "253k")][1]).max()))
rows = []
for (c, q, src), (x, y) in KD.items():
    rows += [dict(case=c, coefficient=q, source="Fig. 9" if src != "fig12" else "Fig. 12" + ("a" if c == "I" else "b"),
                  cells=253000 if src == "253k" else 72000, t_over_T=round(a, 5), value=round(b, 5)) for a, b in zip(x, y)]
pd.DataFrame(rows).to_csv(os.path.join(OUT, "kinsey_dumas_2008_digitised_curves.csv"), index=False)

# our averaged cycles (200 phase bins over the settled cycles)
CASES = {"I": (0.14, range(8, 14)), "II": (0.18, range(8, 16)), "III": (0.06, range(4, 8))}
NB = 200; ph = (np.arange(NB) + 0.5) / NB
OURS, out = {}, []
for c, (f, cyc) in CASES.items():
    T, om = 1 / f, 2 * np.pi * f
    for mesh in ("medium", "fine"):
        D = pd.read_csv(os.path.join(RUNS, f"case{c}_{mesh}", "coefficients_time_history.csv"))
        D["Vy"] = -om * np.sin(om * D.t); D["CPh"] = D.CY * D.Vy; D["CPth"] = D.CP - D.CPh
        OURS[(c, mesh)] = {q: np.mean([phase_bins(D.t.values, D[q].values, T, k, NB) for k in cyc], axis=0)
                           for q in ("CX", "CY", "CM", "CP", "CPth", "CPh", "Vy")}
        out += [dict(case=c, mesh=mesh, t_over_T=round(ph[i], 4), **{q: round(float(v[i]), 5) for q, v in OURS[(c, mesh)].items()}) for i in range(NB)]
pd.DataFrame(out).to_csv(os.path.join(OUT, "openfoam_averaged_cycles_80c.csv"), index=False)


def on_grid(x, y):
    return np.interp(ph, np.r_[x - 1, x, x + 1], np.r_[y, y, y])


REF = {("I", q): ("72k" if q in RECT9 else "fig12") for q in ("CX", "CY", "CM", "CP", "CPth")}
REF.update({("II", q): "fig12" for q in ("CY", "CP", "CPth")})
rows = []
for (c, q), src in REF.items():
    r = on_grid(*KD[(c, q, src)])
    for mesh in ("medium", "fine"):
        o = OURS[(c, mesh)][q]; d = o - r
        cc = [np.corrcoef(np.roll(o, s), r)[0, 1] for s in range(-20, 21)]
        rows.append(dict(case=c, coeff=q, mesh=mesh, ref="K&D 72k" if src == "72k" else "K&D Fig.12",
                         mean_ours=o.mean(), mean_ref=r.mean(), max_ours=o.max(), max_ref=r.max(), min_ours=o.min(), min_ref=r.min(),
                         rms_diff=np.sqrt(np.mean(d**2)), nrmse_pct=100 * np.sqrt(np.mean(d**2)) / (r.max() - r.min()),
                         corr=np.corrcoef(o, r)[0, 1], best_shift_pct=100 * (int(np.argmax(cc)) - 20) / NB))
pd.DataFrame(rows).round(4).to_csv(os.path.join(OUT, "kd_curve_comparison.csv"), index=False)

# figures (plain matplotlib)
plt.rcParams.update({"font.size": 8, "axes.labelsize": 9, "xtick.labelsize": 7, "ytick.labelsize": 7, "legend.frameon": False,
                     "axes.spines.top": False, "axes.spines.right": False, "savefig.dpi": 400, "savefig.bbox": "tight"})
LAB = {"CX": "drag coefficient $C_X$", "CY": "lift coefficient $C_Y$", "CM": "pivot moment $C_M$",
       "CP": "power coefficient $C_P$", "CPth": "pitch power $C_{P\\theta}$"}


def draw(ax, case, q, show253=False):
    if show253:
        ax.plot(*KD[(case, q, "253k")], color="0.6", lw=2.2, alpha=0.55, label="Kinsey & Dumas, 253k cells")
    ax.plot(*KD[(case, q, REF[(case, q)])], color="0.1", lw=1.1, ls=(0, (4, 2)), label="Kinsey & Dumas, 72k cells")
    ax.plot(ph, OURS[(case, "medium")][q], color="#8fb4dd", lw=1.0, label="OpenFOAM, medium (33k)")
    ax.plot(ph, OURS[(case, "fine")][q], color="#1f5fa8", lw=1.4, label="OpenFOAM, fine (65k)")
    ax.axhline(0, color="0.75", lw=0.5, zorder=0)
    ax.set_xlim(0, 1); ax.set_xticks([0, 0.25, 0.5, 0.75, 1]); ax.set_xticklabels(["0", "0.25", "0.5", "0.75", "1"])
    ax.set_ylabel(LAB[q]); ax.margins(y=0.06)


fig, axs = plt.subplots(2, 3, figsize=(6.5, 4.0))
for ax, q, L in zip(axs.flat, ("CX", "CY", "CM", "CP", "CPth"), "abcde"):
    draw(ax, "I", q, show253=q in RECT9); ax.text(-0.3, 1.02, L, transform=ax.transAxes, fontweight="bold", fontsize=10)
axs[1, 2].axis("off"); axs[1, 2].legend(*axs[0, 0].get_legend_handles_labels(), loc="center left", fontsize=8)
for ax in axs[1, :2]:
    ax.set_xlabel("t / T")
fig.tight_layout(w_pad=1.2, h_pad=1.0); fig.savefig(os.path.join(OUT, "fig15_kd_compare_caseI.png")); plt.close(fig)
fig, axs = plt.subplots(1, 3, figsize=(6.5, 2.3))
for ax, q, L in zip(axs, ("CY", "CP", "CPth"), "abc"):
    draw(ax, "II", q); ax.set_xlabel("t / T"); ax.text(-0.3, 1.02, L, transform=ax.transAxes, fontweight="bold", fontsize=10)
fig.legend(*axs[0].get_legend_handles_labels(), loc="lower center", ncol=3, fontsize=8, bbox_to_anchor=(0.5, -0.02))
fig.tight_layout(rect=(0, 0.1, 1, 1), w_pad=1.2); fig.savefig(os.path.join(OUT, "fig16_kd_compare_caseII.png")); plt.close(fig)
print("written to", OUT)
