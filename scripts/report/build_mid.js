// AE-471 CFD course project: MID-TERM PROGRESS REPORT (milestones 3 and 4) in the SMME lab-report format.
// Builds AE471_MidTerm_Progress_Report.docx from img/, eq/, img_sizes.json, eq_sizes.json in this folder.
// To rebuild: put the figures (docs/report_figures/*.png, docs/phase1/holecut_foil.png, docs/phase2/mesh_rigid_*.png,
// docs/phase3_4/baseline_cycle_loads.png and vorticity_baseline_cycle10.png cropped to x 380-1460, the two logos) in img/,
// run eqs.py (eq/, eq_sizes.json), write img_sizes.json, then: node build_mid.js && python3 fill_toc.py <docx> toc.json
const fs = require("fs");
const path = require("path");
const D = require("docx");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel,
  BorderStyle, ShadingType, TableOfContents, Footer, Header, PageNumber, LevelFormat, TabStopType, NumberFormat, VerticalAlign,
} = D;

const DIR = __dirname;
const IMG = path.join(DIR, "img");
const FONT = "Arial";
const BLUE = "2F5597", CAPCOL = "44546A", LINE = "4472C4";
const TEXTW = 9360; // Letter 12240 - 2 x 1440
const TEXTW_IN = TEXTW / 1440;

// ------------------------------------------------------------ inline markup: **bold**, ~~italic~~, _{sub}, ^{sup}
function runs(s, base = {}) {
  const out = [];
  let i = 0, bold = false, ital = false, buf = "";
  const push = (t, extra = {}) => { if (t) out.push(new TextRun({ text: t, font: base.font || FONT, bold: bold || base.bold, italics: ital || base.italics, size: base.size, color: base.color, ...extra })); };
  while (i < s.length) {
    if (s.startsWith("**", i)) { push(buf); buf = ""; bold = !bold; i += 2; continue; }
    if (s.startsWith("~~", i)) { push(buf); buf = ""; ital = !ital; i += 2; continue; }
    if (s.startsWith("_{", i) || s.startsWith("^{", i)) {
      push(buf); buf = "";
      const j = s.indexOf("}", i);
      push(s.slice(i + 2, j), s[i] === "_" ? { subScript: true } : { superScript: true });
      i = j + 1; continue;
    }
    buf += s[i]; i++;
  }
  push(buf);
  return out;
}
const P = (s, o = {}) => new Paragraph({ children: runs(s, o.run || {}), alignment: o.align || AlignmentType.JUSTIFIED, spacing: { after: 160, line: 360 }, ...o.para });
const TOCL = [];
const plain = (s) => s.replace(/\*\*|~~/g, "").replace(/[_^]\{([^}]*)\}/g, "$1");
const H1 = (s) => (TOCL.push({ lvl: 1, text: s.toUpperCase() }), new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s.toUpperCase(), font: FONT })] }));
const H2 = (s) => (TOCL.push({ lvl: 2, text: s }), new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s, font: FONT })] }));
// front-matter titles: look like Heading 1 but stay out of the table of contents
const FH = (s, brk = true) => new Paragraph({ style: "FrontHead", pageBreakBefore: brk, children: [new TextRun({ text: s.toUpperCase(), font: FONT })] });
const bullet = (s) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: runs(s), alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 360 } });
const numbered = (s, ref = "nums") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(s), alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 360 } });

// ------------------------------------------------------------ figures, tables and captions ("Figure 1 - ...", below the object)
const FIGS = [], TABS = [], EQO = [];
let FIGN = 0, TABN = 0;
const FN = (k) => { const i = FIGS.indexOf(k); if (i < 0) throw new Error("no figure " + k); return i + 1; };
const TN = (k) => { const i = TABS.indexOf(k); if (i < 0) throw new Error("no table " + k); return i + 1; };
const EN = (k) => { const i = EQO.indexOf(k); if (i < 0) throw new Error("no equation " + k); return i + 1; };
function caption(kind, s) {
  const n = kind === "Figure" ? ++FIGN : ++TABN;
  const cr = { bold: true, italics: true, size: 20, color: CAPCOL };
  TOCL.push({ kind, n, text: `${kind} ${n} - ${plain(s)}` });
  return new Paragraph({
    style: "Caption", alignment: AlignmentType.CENTER, keepLines: true, spacing: { before: 60, after: 240, line: 252 },
    children: [new TextRun({ text: `${kind} `, font: FONT, ...cr }), new D.SimpleField(`SEQ ${kind} \\* ARABIC`, String(n)),
               new TextRun({ text: " - ", font: FONT, ...cr }), ...runs(s, cr)],
  });
}
function figure(file, cap, widthIn = 6.0) {
  if (FIGS[FIGN] !== file) throw new Error(`figure order: expected ${FIGS[FIGN]}, got ${file}`);
  const [w, h] = SIZES[file];
  let wpx = Math.round(widthIn * 96), hpx = Math.round(wpx * h / w);
  if (hpx > 8.0 * 96) { hpx = Math.round(8.0 * 96); wpx = Math.round(hpx * w / h); }
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(IMG, file)), transformation: { width: wpx, height: hpx },
                                altText: { title: cap.slice(0, 60), description: cap, name: file } })] }),
    caption("Figure", cap),
  ];
}
function figRow(files, cap, widthIn = TEXTW_IN) {
  if (FIGS[FIGN] !== files[0]) throw new Error(`figure order: expected ${FIGS[FIGN]}, got ${files[0]}`);
  const each = widthIn / files.length - 0.05;
  const kids = [];
  files.forEach((f, i) => {
    const [w, h] = SIZES[f]; const wpx = Math.round(each * 96);
    kids.push(new ImageRun({ type: "png", data: fs.readFileSync(path.join(IMG, f)), transformation: { width: wpx, height: Math.round(wpx * h / w) },
                             altText: { title: f, description: cap, name: f } }));
    if (i < files.length - 1) kids.push(new TextRun({ text: " " }));
  });
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120 }, children: kids }), caption("Figure", cap)];
}
const thin = { style: BorderStyle.SINGLE, size: 4, color: "8EAADB" };
function cell(s, w, o = {}) {
  const fill = o.head ? "D9E2F3" : (o.band ? "F2F6FC" : undefined);
  return new TableCell({
    borders: { top: thin, left: thin, right: thin, bottom: o.head ? { style: BorderStyle.SINGLE, size: 12, color: LINE } : thin },
    width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
    shading: fill ? { fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ alignment: o.align || AlignmentType.LEFT, spacing: { after: 0, line: 240 }, keepNext: true,
                               children: runs(String(s), { bold: o.head || o.bold, size: o.size || 19 }) })],
  });
}
function table(key, cap, head, rows, widths, o = {}) {
  if (TABS[TABN] !== key) throw new Error(`table order: expected ${TABS[TABN]}, got ${key}`);
  const tot = widths.reduce((a, b) => a + b, 0);
  const W = widths.map((w) => Math.round(w / tot * TEXTW));
  W[W.length - 1] += TEXTW - W.reduce((a, b) => a + b, 0);
  const al = o.align || W.map((_, i) => (i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER));
  const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: head.map((h, i) => cell(h, W[i], { head: true, align: al[i], size: o.size })) })];
  rows.forEach((r, ri) => trs.push(new TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, W[i], {
    align: al[i], band: ri % 2 === 1, size: o.size,
    bold: (i === 0 && o.firstBold !== false) || (o.boldRows && o.boldRows.includes(r[0])) })) })));
  return [new Paragraph({ spacing: { before: 60, after: 0 }, keepNext: true, children: [] }),
          new Table({ width: { size: TEXTW, type: WidthType.DXA }, columnWidths: W, rows: trs }), caption("Table", cap)];
}

// ------------------------------------------------------------ equations (images), numbered at the right margin
const EQS = JSON.parse(fs.readFileSync(path.join(DIR, "eq_sizes.json")));
let EQN = 0;
function eq(key) {
  if (EQO[EQN] !== key) throw new Error(`equation order: expected ${EQO[EQN]}, got ${key}`);
  EQN += 1;
  const [w, h] = EQS[key]; const sc = 96 / 300 * 12 / 13;
  return new Paragraph({
    tabStops: [{ type: TabStopType.CENTER, position: Math.round(TEXTW / 2) }, { type: TabStopType.RIGHT, position: TEXTW }],
    spacing: { before: 100, after: 160, line: 240, lineRule: D.LineRuleType.AUTO }, keepLines: true,
    children: [new TextRun({ text: "\t", font: FONT }),
               new ImageRun({ type: "png", data: fs.readFileSync(path.join(DIR, "eq", key + ".png")), transformation: { width: Math.round(w * sc), height: Math.round(h * sc) },
                              altText: { title: "Equation " + EQN, description: "Equation " + EQN, name: key } }),
               new TextRun({ text: `\t(${EQN})`, font: FONT })],
  });
}
const SIZES = JSON.parse(fs.readFileSync(path.join(DIR, "img_sizes.json")));
const OUTNAME = process.argv[2] || "AE471_MidTerm_Progress_Report.docx";

// ------------------------------------------------------------ numbers (corrected, bin-averaged cycle statistics of the
// phase 3-4 runs on the ci-results branch; identical to Tables 7-10 of the final report)
const KD = { eta: 33.7, CX: 2.014, CY: 1.910, CM: 0.646 };                 // Kinsey & Dumas Table 2, Case I
const WL = { eta: 32.2, CX: 2.11, CY: 1.98, CM: 0.67 };                    // WaterLily, FYP, 64 cells per chord
const BASE = { eta: 34.66, sd: 0.03, CX: 2.077, CY: 1.880, CM: 0.630 };    // medium, 20c, T/2000, cycles 5-10
const RESID = { steps: 19999, pfin_max: 1.0e-8, ux2_median: 3.5e-6, drop: 174, cont_max: 6.4e-14, p1_median: 0.016 };
const EINF = 32.95, KSL = 34.1;                                            // domain fit, R >= 20c
const MESH20 = { coarse: 34.28, medium: 34.57, fine: 35.07 };              // limited correction, 20c
const f2 = (v) => Number(v).toFixed(2), f3 = (v) => Number(v).toFixed(3);
const minus = (s) => String(s).replace(/^-/, "−");
const sgn = (a, b) => `${a >= b ? "+" : "−"}${Math.abs(100 * (a - b) / b).toFixed(1)} %`;
const pts = (a, b) => `${a >= b ? "+" : "−"}${Math.abs(a - b).toFixed(2)}`;

FIGS.push("fig01_kinematics.png", "holecut_foil.png", "fig02_method_cost.png", "mesh_rigid_far.png", "fig13_workflow.png",
          "baseline_cycle_loads.png", "vorticity_baseline_cycle10.png", "mid_residuals_baseline.png", "mid_cycle_convergence.png",
          "fig04_time_step.png", "fig05_domain_fit.png", "fig06_mesh_study.png", "fig07_fine_divergence.png");
TABS.push("status", "kd_cases", "bcs", "mesh_levels", "solver", "baseline", "dt", "domain", "mesh", "settings", "difficulties", "unc", "plan", "runs");
EQO.push("eq1", "eq2", "eq5", "eq3", "eq4", "eqer", "eq6");

const C = [];
const add = (...xs) => xs.flat().forEach((x) => C.push(x));
const front = [];
const fadd = (...xs) => xs.flat().forEach((x) => front.push(x));

// ============================================================ front matter
fadd(FH("Summary", false));
fadd(P(`This progress report covers the first half of our AE-471 project (Pathway B): the reproduction, with OpenFOAM, of the power-extraction efficiency of an oscillating NACA 0015 foil computed by Kinsey and Dumas (2008) at Re = 1100. It corresponds to milestones 3 (preliminary set-up) and 4 (preliminary results) of the project brief. The geometry, motion, computational domain, boundary conditions and solver are in place, and every step from mesh generation to post-processing is scripted and runs on GitHub Actions.`));
fadd(P(`An overset mesh was built and tested first, but it needed 26 to 100 hours per flapping cycle on the available four-core machines, so all results use a body-fitted O-grid that moves rigidly with the foil (about 5 minutes per cycle). The baseline Case I run (f* = 0.14, θ_{0} = 76.33°; medium mesh, far field at 20 chords, T/2000) gives an efficiency of ${f2(BASE.eta)} %, against 33.7 % in the paper (${pts(BASE.eta, KD.eta)} points). The verification studies completed so far show that the time step is converged (T/2000 to T/8000 within 0.01 points), that the mesh changes the efficiency by about 0.5 points, and that the distance to the far field matters most: the efficiency falls as η = ${EINF.toFixed(2)} + ${KSL.toFixed(1)}/R, so the 20-chord baseline over-predicts it by about 1.7 points. Two numerical difficulties were found and handled: the overset method's cost, and a divergence of the finer meshes behind the blunt trailing edge, cured with a limited non-orthogonal correction.`));
fadd(P(`The second half of the project will run the final Case I meshes with the far field at 80 chords, add the paper's Cases II and III, compare with the paper's Table 2 values and force histories, and explain the trend physically.`));
fadd(P(`**Keywords:** oscillating foil, flow energy harvesting, OpenFOAM, moving mesh, verification, Kinsey and Dumas.`));

fadd(FH("Table of Contents"));
fadd(new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }));
fadd(FH("List of Figures"));
fadd(new TableOfContents("List of Figures", { hyperlink: true, captionLabel: "Figure" }));
fadd(new Paragraph({ spacing: { after: 360 }, children: [] }));
fadd(FH("List of Tables", false));
fadd(new TableOfContents("List of Tables", { hyperlink: true, captionLabel: "Table" }));
fadd(FH("Nomenclature"));
const NOM = [
  ["c", "Chord length (reference length, c = 1)"], ["C_{X}, C_{Y}, C_{M}", "Drag, lift and pivot-moment coefficients"],
  ["C_{P}, C̄_{P}", "Power coefficient; its cycle mean"], ["Co", "Courant number"], ["d", "Overall height swept by the foil"],
  ["E_{r}", "Relative difference from the reference (%)"], ["f, T", "Flapping frequency; period, T = 1/f"], ["f*", "Reduced frequency fc/U"],
  ["H_{0}", "Heave amplitude (= c)"], ["h(t), θ(t)", "Heave position; pitch angle"], ["R", "Radius of the circular far-field boundary (in chords)"],
  ["Re", "Reynolds number Uc/ν = 1100"], ["U, u, u_{m}", "Free-stream speed (U = 1); fluid velocity; mesh velocity"],
  ["V_{y}, Ω", "Heave velocity; pitch rate"], ["x_{p}", "Pivot position from the leading edge (= c/3)"],
  ["η, η_{∞}", "Power-extraction efficiency C̄_{P}c/d; its value for an infinite domain"], ["θ_{0}", "Pitch amplitude"],
  ["K&D", "Kinsey and Dumas (2008), the reference study"], ["ALE", "Arbitrary Lagrangian–Eulerian"], ["TE", "Trailing edge"],
];
NOM.forEach(([a, b]) => fadd(new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 2160 }], spacing: { after: 40, line: 276 },
  children: [...runs(a, { size: 21 }), new TextRun({ text: "\t", font: FONT, size: 21 }), ...runs(b, { size: 21 })] })));

// ============================================================ 1 Introduction
add(H1("1. Introduction"));
add(H2("1.1 Background"));
add(P(`A foil that heaves and pitches at the same time can extract energy from a stream, in the same way as a wind or tidal turbine but with a rectangular swept area and low tip speeds [2, 3]. Kinsey and Dumas [1] mapped the efficiency of such a foil over frequency and pitch amplitude with two-dimensional laminar simulations at Re = 1100 and showed that efficiencies above 30 % are possible when the foil pitches strongly enough for a leading-edge vortex to form and be shed at the right moment in each stroke. Their study is a standard benchmark for flapping-foil energy harvesting.`));
add(H2("1.2 Motivation"));
add(P(`The study is also the reference case of our final-year project, which places such a foil in the wake of a cylinder. There, the immersed-boundary code WaterLily [4] reproduced Kinsey and Dumas' Case I to within 1.5 points but over-predicted their Case II by about 4 points at every resolution tried. An independent body-fitted solution of the same cases will show whether that gap lies in the case definition or in the code. The proposal named Ansys Fluent; we moved to OpenFOAM with gmsh so that every case can be scripted, kept under version control and run on free GitHub Actions machines.`));
add(H2("1.3 Research Question"));
add(P(`~~Can a body-fitted OpenFOAM model reproduce the efficiency, force histories and efficiency trend that Kinsey and Dumas report for an oscillating NACA 0015 foil at Re = 1100, and what causes any differences?~~`));
add(H2("1.4 Objectives"));
add(numbered("Reproduce Kinsey and Dumas' Case I, the high-efficiency case, with OpenFOAM."));
add(numbered("Quantify the numerical error of that result through iterative, periodic, time-step, domain-size and mesh checks."));
add(numbered("Compare with the paper and with our own earlier result from a different method (WaterLily)."));
add(numbered("Check that the model captures the trend across operating points with the paper's Cases II and III, and explain it physically."));
add(H2("1.5 Progress at the Mid-Point"));
add(P(`Table ${TN("status")} lists the milestones of the project brief and their status. This report covers milestones 3 and 4; the objectives 1 and 2 are largely complete for the baseline settings, objectives 3 and 4 belong to the second half (Chapter 7).`));
add(table("status", "Project milestones and their status", ["Milestone", "Content", "Status"], [
  ["1. Proposal", "Research question, pathway, geometry, parameter range", "completed"],
  ["2. Reference approval", "Kinsey and Dumas (2008), Table 2 values and Figs. 9 and 12", "completed"],
  ["3. Preliminary set-up", "Geometry, domain, boundary conditions, meshes, physical models", "completed (Chapters 3 and 4)"],
  ["4. Preliminary results", "Baseline Case I, convergence evidence, numerical difficulties", "completed (Chapters 5 and 6)"],
  ["5. Final submission", "Final runs, Cases II and III, comparison, discussion, files", "in progress (Chapter 7)"],
  ["6. Individual assessment", "Viva", "pending"]], [1.4, 3.0, 1.6], { align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT] }));

// ============================================================ 2 Reference study
add(H1("2. Reference Study"));
add(H2("2.1 The Reference Paper"));
add(P(`T. Kinsey and G. Dumas, "Parametric study of an oscillating airfoil in a power-extraction regime," ~~AIAA Journal~~, vol. 46, no. 6, pp. 1318–1330, 2008 [1]. The authors computed the two-dimensional laminar flow around a NACA 0015 foil heaving with amplitude H_{0} = c and pitching about x_{p} = c/3, at Re = 1100, over 0 < f* < 0.25 and 0 < θ_{0} < 90°. They found a maximum efficiency of about 34 % near f* = 0.14 and θ_{0} = 76° and explained it by the timing of the leading-edge vortex relative to the heave motion.`));
add(H2("2.2 Reference Numerical Set-up"));
add(P(`Kinsey and Dumas used FLUENT 6.1 with second-order upwind convection, second-order central diffusion, second-order backward time integration and SIMPLE pressure–velocity coupling [1]. They solved in a reference frame that heaves with the foil, with a circular zone of radius 5c pitching rigidly inside a fixed outer grid. Their standard grid had 72,000 cells and their time step was the smaller of T/2000 and c/(100|V|). After an impulsive start they required the cycle-mean statistics to change by less than 0.1 % between the final cycles. The paper does not state the distance to the outer boundary; Section 5.4 shows that this distance matters.`));
add(H2("2.3 Results to Be Reproduced"));
add(P(`The quantitative reference is the paper's Table 2 (Table ${TN("kd_cases")}). For Case I the authors also report their own refinement study: 33.6 %, 33.7 % and 33.9 % on 16,000, 72,000 and 253,000 cells, and 33.6 %, 33.7 % and 33.7 % with 500, 2000 and 4000 steps per cycle. Their one-cycle force histories (Figs. 9 and 12) will be compared in the second half of the project.`));
add(table("kd_cases", "Kinsey and Dumas Table 2 values to be reproduced (72,000 cells, 2000 steps per cycle) [1]", ["Case", "f*", "θ_{0}", "η", "mean C_{X}", "peak C_{Y}", "peak C_{M}"], [
  ["I", "0.14", "76.33°", "33.7 %", "2.014", "1.910", "0.646"], ["II", "0.18", "60°", "11.4 %", "0.690", "1.256", "0.299"],
  ["III", "0.06", "60°", "12.3 %", "1.256", "2.030", "0.597"]], [1, 1, 1, 1, 1.2, 1.2, 1.2], { align: Array(7).fill(AlignmentType.CENTER) }));
add(P(`Case I is the focus of this report; Cases II and III are scheduled for the second half.`));

// ============================================================ 3 Problem formulation
add(H1("3. Problem Formulation"));
add(H2("3.1 Geometry and Kinematics"));
add(P(`The foil is a NACA 0015 section of chord c with the standard open (blunt) trailing edge of thickness 0.0032c. It heaves with amplitude H_{0} = c and pitches about a pivot at x_{p} = c/3 from the leading edge. With time measured from the top of the stroke:`));
add(eq("eq1"));
add(P(`so the heave leads the pitch by 90°. Positive pitch is counter-clockwise, which turns the nose down. The flow is characterised by`));
add(eq("eq2"));
add(...figure("fig01_kinematics.png", "Prescribed motion for Case I: (a) heave and pitch against time; (b) the foil at every twelfth of a period (positions spread along x for clarity)"));
add(H2("3.2 Computational Domain"));
add(P(`The domain is a circle of radius R centred on the mean pivot position, so that the outer boundary is the same distance from the foil in every direction and can act as inflow or outflow wherever the flow requires. All quantities are made dimensionless with c and U. The baseline uses R = 20c, a common choice for two-dimensional foils; because a lifting foil disturbs the flow far away, R was then varied from 12c to 80c (Section 5.4). The whole plane is computed (no symmetry), and the flow is two-dimensional, as in the reference: the mesh is one cell thick in the spanwise direction with empty front and back faces.`));
add(H2("3.3 Governing Equations and Assumptions"));
add(P(`The flow is incompressible, laminar and two-dimensional, as in the paper; at Re = 1100 the boundary layers are laminar and the flow is dominated by large vortices [1]. Because the mesh moves, the momentum equation is solved in arbitrary Lagrangian–Eulerian form [9], with the convecting velocity taken relative to the mesh velocity u_{m}:`));
add(eq("eq5"));
add(P(`With U = c = 1 the kinematic viscosity is ν = 1/1100 and the density is 1; no turbulence, thermal or other additional models are used.`));
add(H2("3.4 Boundary and Initial Conditions"));
add(table("bcs", "Boundary conditions", ["Boundary", "Velocity", "Pressure"], [
  ["Foil", "movingWallVelocity (no slip on the moving wall)", "zeroGradient"],
  ["Far field (circle of radius R)", "freestreamVelocity (U = 1, inflow/outflow switching)", "freestreamPressure (p = 0)"],
  ["Front and back", "empty (two-dimensional)", "empty"]], [1.4, 2.6, 1.8], { align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT] }));
add(P(`The flow starts from a uniform stream (u = U, p = 0) with the foil at the top of its stroke and moving impulsively, as in the paper. The first cycles carry this start-up transient and are discarded (Section 5.2).`));
add(H2("3.5 Performance Measures"));
add(P(`Forces and the moment about the pivot are made dimensionless with the dynamic pressure, the chord and the span:`));
add(eq("eq3"));
add(P(`The power taken from the flow is the sum of the heave and pitch contributions, and the efficiency compares its mean with the power of the undisturbed stream through the height d swept by the foil:`));
add(eq("eq4"));
add(P(`The swept height is computed from the geometry: d = 2.565c for Case I. Peak values are the largest magnitude of a seven-point moving average of a cycle divided into 200 equal phase bins. Differences from the paper are given as the relative difference of the project brief,`));
add(eq("eqer"));
add(P(`and, for the efficiency, also in percentage points.`));

// ============================================================ 4 Numerical method
add(H1("4. Numerical Method"));
add(H2("4.1 Choice of Mesh-Motion Method"));
add(P(`The plan was an overset (Chimera) mesh [10]: a foil O-grid moving over a fixed Cartesian background, the approach needed later for a foil behind a fixed cylinder in our final-year project. It was built and tested first (overPimpleDyMFoam with inverseDistance and trackingInverseDistance interpolation).`));
add(bullet("**Meshes.** Coarse, medium and fine overset meshes of 55,160, 107,605 and 215,990 cells all passed checkMesh, with a maximum non-orthogonality of about 62°."));
add(bullet("**Hole cutting.** A first attempt flooded almost the whole background with hole cells: the O-grid's front and back faces, which gmshToFoam leaves as ordinary patches, acted like a wall after merging. Setting them to empty before merging left about 0.2 % holes, all inside the foil, with a closed ring of interpolated cells at every position of the cycle (Figure " + FN("holecut_foil.png") + ")."));
add(bullet("**Cost.** With the time step adjusted to keep the Courant number at or below 1, the medium overset mesh needed 6.9 to 10.6 s per step and 13,500 to 35,000 steps per cycle. At the paper's fixed T/2000 the overset run diverged in the first cycle."));
add(...figure("holecut_foil.png", "Overset cell types through one cycle (medium mesh): holes inside the foil (red), interpolated cells (blue), calculated cells (grey)"));
add(P(`Figure ${FN("fig02_method_cost.png")} compares the cost. Some twenty verification runs of 10 cycles are needed for Case I alone, which is several thousand hours with overset against a few hours with a rigid moving mesh. For a single foil in open water nothing in the domain has to stay still, so a mesh that moves rigidly with the foil is exact; it is equivalent to Kinsey and Dumas' heaving frame with a rigidly pitching zone, without the sliding interface. It is used for every result.`));
add(...figure("fig02_method_cost.png", "Wall-clock time per flapping cycle on a four-core machine: overset (adaptive time step, Courant number ≤ 1) against the rigid moving mesh"));
add(H2("4.2 Mesh Generation"));
add(P(`The mesh is built with the gmsh Python interface [8] and converted with gmshToFoam. Around the foil, an O-grid of radius 1.2c centred on the pivot is made of three transfinite blocks: the upper surface, the lower surface and a narrow block behind the blunt trailing edge. Points cluster towards the leading and trailing edges, and the radial spacing grows geometrically from the wall. A polar ring with the same angular distribution continues the grid to the circular far field, with a growth rate of 1.07 per cell. Four levels were generated with a refinement ratio of about 1.5 in each direction (Table ${TN("mesh_levels")}); all pass checkMesh, with a maximum non-orthogonality of 61.5°.`));
add(table("mesh_levels", "Mesh levels (far field at 20c)", ["Level", "Points per side", "Points across TE", "First cell", "Cells"], [
  ["coarse", "70", "3", "0.0030c", "14,560"], ["medium", "105", "4", "0.0020c", "28,907"], ["fine", "158", "6", "0.0013c", "58,696"],
  ["extra-fine", "237", "9", "0.00087c", "120,960"]], [1.2, 1.2, 1.2, 1.1, 1.1]));
add(...figRow(["mesh_rigid_far.png", "mesh_rigid_near.png"], "Medium mesh: (left) whole domain with the far field at 20c; (right) O-grid around the foil", 6.4));
add(H2("4.3 Mesh Motion"));
add(P(`The whole mesh moves as a rigid body with the foil (solidBody motion solver, tabulated6DoFMotion). A Python script writes the heave and pitch of Equation ${EN("eq1")} as a table of 400 points per cycle; OpenFOAM rotates the mesh about the pivot and translates it every time step, and the mesh fluxes enter Equation ${EN("eq5")} through u_{m}.`));
add(H2("4.4 Solver and Discretisation"));
add(P(`OpenFOAM v2412 (ESI) [5, 6] solves Equation ${EN("eq5")} with **pimpleFoam**, a finite-volume solver whose PIMPLE algorithm combines PISO [7] and SIMPLE pressure–velocity coupling. Table ${TN("solver")} lists the baseline settings.`));
add(table("solver", "Baseline solver settings", ["Item", "Setting"], [
  ["Solver", "pimpleFoam, dynamicMotionSolverFvMesh (mesh moves every step)"],
  ["Time derivative", "backward (second order), fixed Δt = T/2000"],
  ["Convection", "Gauss linearUpwind grad(U) (second order)"], ["Gradients", "Gauss linear"],
  ["Laplacian / surface-normal gradient", "Gauss linear corrected (limited corrected 0.33 for the mesh study, Section 6.3)"],
  ["Pressure–velocity coupling", "PIMPLE, 2 outer loops, 2 pressure correctors, 1 non-orthogonal corrector"],
  ["Linear solvers", "GAMG for pressure (tolerance 10^{−8}); symmetric Gauss–Seidel for velocity (10^{−9})"],
  ["Parallel", "4 MPI ranks (scotch decomposition)"], ["Transport", "ν = 1/1100 (U = c = 1)"],
], [1.6, 4.0], { align: [AlignmentType.LEFT, AlignmentType.LEFT] }));
add(H2("4.5 Convergence Criteria"));
add(bullet("**Within each time step:** the final pressure solve of every step is converged to 10^{−8} and the velocity to 10^{−9}; two PIMPLE outer loops are used because the Courant number exceeds 1 in a few cells near the foil."));
add(bullet("**Periodic state:** a run is settled when the efficiency of successive cycles changes by less than 0.05 points; reported values are averages over the settled cycles (cycles 5 to 10 for the 10-cycle runs)."));
add(bullet("**Stability:** a run counts as diverged when the solver stops with a floating-point error before its end time; such runs are reported, not hidden."));
add(H2("4.6 Post-processing and Workflow"));
add(P(`OpenFOAM's forces function object records the force and moment every step. A Python script moves the moment to the moving pivot, forms the coefficients of Equations ${EN("eq3")} and ${EN("eq4")} with the analytic heave velocity and pitch rate, splits the record into cycles and averages every sample into 200 equal phase bins, so cycle means are exact time averages. Each study is a GitHub Actions workflow that starts one job per run on a four-core, 16 GB machine; each job installs OpenFOAM, builds its mesh, runs, post-processes and commits its logs and tables to a results branch, so every number in this report can be traced to its log (Figure ${FN("fig13_workflow.png")}).`));
add(...figure("fig13_workflow.png", "Automated workflow: one GitHub Actions job per run", 5.6));

// ============================================================ 5 Preliminary results
add(H1("5. Preliminary Results"));
add(H2("5.1 Baseline Case I"));
add(P(`The baseline uses the medium mesh, the far field at 20c, T/2000 and 10 cycles, with cycles 5 to 10 averaged. Table ${TN("baseline")} compares it with the paper and with our earlier WaterLily result.`));
add(table("baseline", "Baseline Case I (our result) against Kinsey and Dumas and WaterLily", ["Source", "η", "mean C_{X}", "peak C_{Y}", "peak C_{M}"], [
  ["OpenFOAM baseline (medium, 20c, T/2000)", `${f2(BASE.eta)} ± ${f2(BASE.sd)} %`, f3(BASE.CX), f3(BASE.CY), f3(BASE.CM)],
  ["Kinsey & Dumas (2008) [1]", "33.7 %", "2.014", "1.910", "0.646"],
  ["Difference from the paper", `${pts(BASE.eta, KD.eta)} points (${sgn(BASE.eta, KD.eta)})`, sgn(BASE.CX, KD.CX), sgn(BASE.CY, KD.CY), sgn(BASE.CM, KD.CM)],
  ["WaterLily (FYP, 64 cells per chord)", "32.2 %", "2.11", "1.98", "0.67"]], [2.6, 1.6, 1, 1, 1]));
add(P(`The baseline is within about 3 % of the paper on every quantity, but its efficiency is about 1 point high. The force histories have the shape the paper describes (Figure ${FN("baseline_cycle_loads.png")}): after each stroke reversal (t/T ≈ 0.1 and 0.6) the lift jumps to about ±1.9 and stays high through most of the stroke while a leading-edge vortex forms on the suction side, and a second lift peak just before the next reversal (t/T ≈ 0.44 and 0.94) appears as that vortex passes the trailing edge (Figure ${FN("vorticity_baseline_cycle10.png")}). The power is positive for most of the cycle. WaterLily gives the same shapes, with more high-frequency noise.`));
add(...figure("baseline_cycle_loads.png", "Baseline Case I: averaged cycle of lift, pivot moment, drag and power (OpenFOAM, cycles 5 to 10) against our earlier WaterLily result"));
add(...figure("vorticity_baseline_cycle10.png", "Baseline Case I: vorticity ωc/U at the end of cycle 10 (top of the stroke); red is counter-clockwise", 5.6));
add(P(`The 1-point excess in efficiency was the first question of the verification work: it could come from the time step, the mesh or the domain size. Sections 5.2 to 5.6 check each of them, changing one setting of the baseline at a time.`));
add(H2("5.2 Convergence Evidence"));
add(P(`**Iterative convergence.** Figure ${FN("mid_residuals_baseline.png")} shows the residuals of every time step of the baseline run (${RESID.steps.toLocaleString("en-US")} steps over 10 cycles). The pressure starts each step with a normalised residual of about ${RESID.p1_median} (median), as expected when the mesh has moved, and its last solve of every step ends at the tolerance of 10^{−8}. The second PIMPLE outer loop starts with a velocity residual about ${RESID.drop} times smaller than the first (median 3.5 × 10^{−6}), so two outer loops converge the coupling within each step. The continuity error stays below 6.4 × 10^{−14}. The residuals repeat the same pattern every half-cycle with no drift.`));
add(...figure("mid_residuals_baseline.png", "Residual history of the baseline Case I run (medium mesh, 20c, T/2000): (a) whole run; (b) last cycle"));
add(P(`**Periodic convergence.** The first cycle starts from rest and over-predicts the efficiency (41.9 %). The result settles by the fifth cycle, and cycles 5 to 10 of the baseline give ${f2(BASE.eta)} ± ${f2(BASE.sd)} % (Figure ${FN("mid_cycle_convergence.png")}). Larger domains take longer to settle: at 80c the efficiency still falls by 0.05 points between cycles 8 and 10, so the domain study uses the value of cycle 10 and the final runs will use 14 cycles.`));
add(...figure("mid_cycle_convergence.png", "Efficiency of each cycle for Case I: baseline, two larger domains and the fine mesh"));
add(H2("5.3 Time Step"));
add(table("dt", "Time-step study (medium mesh, 20c, cycles 5 to 10)", ["Time step", "η", "mean C_{X}", "peak C_{Y}", "peak C_{M}", "max Co", "min per cycle"], [
  ["T/1000", "diverged after 87 steps", "", "", "", "≈ 26", ""],
  ["T/2000", "34.66 %", "2.077", "1.880", "0.630", "13.0", "5.1"],
  ["T/4000", "34.65 %", "2.077", "1.885", "0.633", "7.1", "6.8"],
  ["T/8000", "34.65 %", "2.077", "1.888", "0.634", "4.1", "15.7"]], [1, 1.5, 1, 1, 1, 0.8, 1]));
add(P(`Halving the step twice changes the efficiency by 0.01 points and the force curves lie on top of each other (Figure ${FN("fig04_time_step.png")}). The paper's step, T/2000, is therefore converged, as Kinsey and Dumas also found. It is close to the stability limit of the scheme: T/1000 diverges, with a Courant number of about 26 in the cells behind the trailing edge.`));
add(...figure("fig04_time_step.png", "Averaged cycle of lift and power for three time steps (medium mesh, 20c)"));
add(H2("5.4 Domain Size"));
add(P(`The far field was placed at R = 12, 20, 40, 60 and 80 chords (Table ${TN("domain")}). The efficiency falls steadily as the boundary moves away, by 2.3 points over this range, and the values from 20c to 80c lie on a straight line in 1/R (Figure ${FN("fig05_domain_fit.png")}):`));
add(eq("eq6"));
add(P(`with η_{∞} = ${EINF.toFixed(2)} % and k = ${KSL.toFixed(1)} %·c. This behaviour is expected for a lifting body: its far-field disturbance decays slowly, and a boundary that imposes the free stream at a finite distance acts like a weak blockage. At 20c the domain error is 1.7 points (5 %), which explains most of the baseline's excess over the paper; at 80c it is 0.43 points. The peak moment is also domain-sensitive, falling from 0.660 at 12c to 0.595 at 80c.`));
add(table("domain", "Domain study (medium mesh, T/2000)", ["Far field R", "Cells", "η, cycle 10", "1/R fit", "mean C_{X}", "peak C_{M}"], [
  ["12c", "27,219", "35.66 %", "35.80 %", "2.123", "0.660"], ["20c", "28,907", "34.66 %", "34.66 %", "2.077", "0.630"],
  ["40c", "31,228", "33.81 %", "33.81 %", "2.040", "0.605"], ["60c", "32,494", "33.52 %", "33.52 %", "2.029", "0.598"],
  ["80c", "33,338", "33.38 %", "33.38 %", "2.024", "0.595"], ["∞ (fit)", "", "", "32.95 %", "", ""]], [1.1, 1, 1.1, 1.1, 1, 1]));
add(...figure("fig05_domain_fit.png", "Case I efficiency against the inverse far-field radius, with the 1/R fit (fitted to R ≥ 20c)"));
add(H2("5.5 Mesh Refinement"));
add(P(`Table ${TN("mesh")} compares the three meshes with the same settings (limited non-orthogonal correction, needed by the fine mesh, Section 6.3). Mean drag and peak lift change by less than 1.5 %, and the moment curves overlap (Figure ${FN("fig06_mesh_study.png")}b), but the efficiency rises by 0.29 points from coarse to medium and by 0.50 points from medium to fine.`));
add(table("mesh", "Mesh study (far field 20c, T/2000, limited correction, cycles 5 to 10)", ["Mesh", "Cells", "η", "mean C_{X}", "peak C_{Y}", "peak C_{M}", "min per cycle"], [
  ["coarse", "14,560", "34.28 %", "2.096", "1.904", "0.579", "1.4"], ["medium", "28,907", "34.57 %", "2.086", "1.891", "0.592", "3.5"],
  ["fine", "58,696", "35.07 %", "2.096", "1.918", "0.581", "12.0"], ["extra-fine", "120,960", "diverged", "", "", "", ""]], [1.1, 1, 1, 1, 1, 1, 1]));
add(P(`Because the change grows with refinement, the solution is not yet in the asymptotic range and a grid convergence index [11, 12] cannot be formed; for now we take the medium-to-fine change, ±0.5 points, as the mesh uncertainty. Kinsey and Dumas also saw the efficiency rise with refinement, from 33.6 % (16,000 cells) through 33.7 % (72,000) to 33.9 % (253,000) [1].`));
add(...figure("fig06_mesh_study.png", "Mesh study: (a) efficiency against mesh size; (b) averaged cycle of the pivot moment"));
add(H2("5.6 Other Solver Settings"));
add(table("settings", "Other solver settings (medium mesh, 20c)", ["Setting", "η", "mean C_{X}", "peak C_{M}", "min per cycle"], [
  ["baseline", "34.66 %", "2.077", "0.630", "5.1"], ["4 PIMPLE outer loops", "34.64 %", "2.077", "0.632", "7.8"],
  ["velocity-gradient limiter", "34.68 %", "2.079", "0.631", "3.8"], ["limited corrected 0.33", "34.57 %", "2.086", "0.592", "3.5"]], [2, 1, 1, 1, 1]));
add(P(`More outer loops or a gradient limiter change the efficiency by at most 0.13 points, well inside the mesh uncertainty. The limited correction lowers the peak moment by 6 %, which is discussed in Section 6.3.`));

// ============================================================ 6 Difficulties and preliminary assessment
add(H1("6. Difficulties and Preliminary Assessment"));
add(H2("6.1 Modelling and Numerical Difficulties"));
add(P(`Table ${TN("difficulties")} lists the difficulties met so far and how each was handled.`));
add(table("difficulties", "Difficulties identified in the first half of the project", ["Difficulty", "Cause", "Action / status"], [
  ["Overset cost", "Courant-limited time step: 13,500 to 35,000 steps per cycle", "Replaced by a rigid moving mesh (exact for one foil); about 300 to 1200 times cheaper"],
  ["Overset hole cutting", "O-grid front/back faces acted as a wall after merging", "Set to empty before merging; fixed"],
  ["Overset at T/2000", "Diverged in the first cycle", "Not pursued (rigid mesh used)"],
  ["Fine mesh diverged after about 80 steps", "Strongly sheared cells behind the blunt trailing edge", "Limited non-orthogonal correction (0.33); fixed"],
  ["Extra-fine mesh diverged", "Same cells, finer", "Not usable; mesh not yet in the asymptotic range"],
  ["Efficiency 1 point high", "Far field too close (20c)", "Domain study; final runs at 80c with a 1/R correction"]], [1.6, 2.0, 2.4], { align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT] }));
add(H2("6.2 Overset Mesh"));
add(P(`The overset approach worked technically once the hole cutting was fixed, but its time step had to be kept at a Courant number of 1 or below, which meant tens of thousands of expensive steps per cycle, and at the paper's T/2000 it diverged. For a single foil the rigid moving mesh gives the same physics exactly, so the overset mesh is kept for the cylinder–foil configuration of our final-year project, where part of the domain must stay fixed.`));
add(H2("6.3 Stability of the Fine Meshes"));
add(P(`With the baseline settings the fine mesh diverged after about 80 steps at every time step tried (T/2000 and T/4000), in serial and in parallel, and even with the foil held still or with the motion ramped up gently. checkMesh passed all geometry and topology tests, and changes to the trailing-edge block, the wall spacing, the number of surface points or the initial field did not help. A diagnostic run that wrote the flow at every step located the start of the blow-up in the first few cells behind the blunt trailing edge, where the three O-grid blocks meet. The standard OpenFOAM remedy for such cells, limiting the explicit non-orthogonal correction ("limited corrected 0.33"), cured it (Figure ${FN("fig07_fine_divergence.png")}). The extra-fine mesh diverged at the same point even with the limiter.`));
add(...figure("fig07_fine_divergence.png", "Maximum Courant number over the first 160 steps of the fine mesh with and without the limited correction, and of the medium mesh"));
add(P(`On the medium mesh the limiter changes the efficiency by only 0.09 points but lowers the peak moment by 6 % (0.630 to 0.592). It is kept for the mesh study and will be used for the final runs, and its effect on the moment will be counted in the uncertainty.`));
add(H2("6.4 Uncertainty So Far"));
add(table("unc", "Numerical uncertainty of the Case I efficiency, first estimate", ["Source", "Estimate", "Treatment"], [
  ["Cycle-to-cycle variation", "±0.05 points", "average of the settled cycles"],
  ["Iterative convergence", "negligible", "pressure to 10^{−8} every step"],
  ["Time step", "< 0.02 points", "negligible at T/2000"],
  ["Far field", "1.7 points at 20c; 0.43 at 80c", "final runs at 80c, corrected with the 1/R fit"],
  ["Mesh (medium to fine)", "±0.5 points", "taken as the mesh uncertainty"],
  ["Non-orthogonal limiter", "0.1 points (η), 6 % (peak C_{M})", "reported"]], [1.8, 1.8, 2.2], { align: [AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.LEFT] }));
add(P(`Once the domain error is removed, the mesh is the dominant uncertainty (about ±0.5 points). A rough estimate combining the two studies (fine mesh at 20c, 35.07 %, minus the 1.7-point domain error at 20c) places the fine-mesh efficiency in a large domain near 33.4 %, close to the paper's 33.7 %. This estimate mixes two separate studies and must be confirmed by the final runs at 80c.`));

// ============================================================ 7 Remaining work
add(H1("7. Remaining Work"));
add(P(`Table ${TN("plan")} lists the work for the second half, in order. All runs use the scripted workflow of Section 4.6, so each item is a workflow change rather than new set-up work.`));
add(table("plan", "Plan for the second half of the project", ["#", "Task", "Purpose"], [
  ["1", "Case I on the medium and fine meshes, far field 80c, limited correction, 14 cycles", "Final Case I values; check the rough estimate of Section 6.4"],
  ["2", "Cases II (f* = 0.18) and III (f* = 0.06, T/4000), medium and fine meshes, 80c", "Reproduce the trend across operating points (objective 4)"],
  ["3", "Comparison with the paper's Table 2 for all three cases, relative differences", "Quantitative reference comparison"],
  ["4", "Overlay of our averaged cycles on the paper's force histories (Figs. 9 and 12)", "Compare the shape and timing of the forces, not only the means"],
  ["5", "Heave/pitch power split, quasi-steady angle of attack, vorticity animations", "Explain the trend physically"],
  ["6", "Case II against our WaterLily result", "Find where WaterLily's 4-point over-prediction comes from (objective 3)"],
  ["7", "Final report, data package (meshes, case files, scripts, reference data), AI-use statement", "Final submission and viva"]], [0.4, 3.2, 2.4], { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT] }));
add(P(`**Risks.** The fine mesh needs about 12 to 15 minutes per cycle and Case III's period is 2.3 times longer, so the longest runs approach the six-hour limit of a GitHub Actions job; the runs stop and save cleanly before the limit. If the moment discrepancy grows on the finer meshes, the trailing-edge block will be redesigned.`));

// ============================================================ 8 References
add(H1("8. References"));
const REFS = [
  "T. Kinsey and G. Dumas, \"Parametric study of an oscillating airfoil in a power-extraction regime,\" ~~AIAA Journal~~, vol. 46, no. 6, pp. 1318–1330, 2008, doi: 10.2514/1.26253.",
  "Q. Xiao and Q. Zhu, \"A review on flow energy harvesters based on flapping foils,\" ~~Journal of Fluids and Structures~~, vol. 46, pp. 174–191, 2014.",
  "J. Young, J. C. S. Lai and M. F. Platzer, \"A review of progress and challenges in flapping foil power generation,\" ~~Progress in Aerospace Sciences~~, vol. 67, pp. 2–28, 2014.",
  "G. D. Weymouth and B. Font, \"WaterLily.jl: a differentiable and backend-agnostic Julia solver to simulate incompressible viscous flow and dynamic bodies,\" arXiv:2407.16032, 2024.",
  "OpenCFD Ltd, ~~OpenFOAM v2412 User Guide~~, 2024. Available: https://www.openfoam.com",
  "H. G. Weller, G. Tabor, H. Jasak and C. Fureby, \"A tensorial approach to computational continuum mechanics using object-oriented techniques,\" ~~Computers in Physics~~, vol. 12, no. 6, pp. 620–631, 1998.",
  "R. I. Issa, \"Solution of the implicitly discretised fluid flow equations by operator-splitting,\" ~~Journal of Computational Physics~~, vol. 62, no. 1, pp. 40–65, 1986.",
  "C. Geuzaine and J.-F. Remacle, \"Gmsh: a 3-D finite element mesh generator with built-in pre- and post-processing facilities,\" ~~International Journal for Numerical Methods in Engineering~~, vol. 79, no. 11, pp. 1309–1331, 2009.",
  "C. W. Hirt, A. A. Amsden and J. L. Cook, \"An arbitrary Lagrangian-Eulerian computing method for all flow speeds,\" ~~Journal of Computational Physics~~, vol. 14, no. 3, pp. 227–253, 1974.",
  "J. A. Benek, P. G. Buning and J. L. Steger, \"A 3-D Chimera grid embedding technique,\" AIAA Paper 85-1523, 1985.",
  "I. B. Celik, U. Ghia, P. J. Roache, C. J. Freitas, H. Coleman and P. E. Raad, \"Procedure for estimation and reporting of uncertainty due to discretization in CFD applications,\" ~~Journal of Fluids Engineering~~, vol. 130, no. 7, 078001, 2008.",
  "P. J. Roache, \"Quantification of uncertainty in computational fluid dynamics,\" ~~Annual Review of Fluid Mechanics~~, vol. 29, pp. 123–160, 1997.",
];
REFS.forEach((r, i) => add(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 80, line: 276 }, indent: { left: 540, hanging: 540 },
  tabStops: [{ type: TabStopType.LEFT, position: 540 }], children: [new TextRun({ text: `[${i + 1}]\t`, font: FONT }), ...runs(r)] })));

// ============================================================ Appendices
add(H1("Appendix A: Runs So Far"));
add(P(`All Case I runs of the first half (10 cycles each unless stated; averages over cycles 5 to 10; "diverged" runs stopped within the first cycle).`));
add(table("runs", "Runs of the first half of the project", ["Run", "Description", "Cells", "R", "Steps / T", "η"], [
  ["overset, inverseDistance", "medium overset mesh, adaptive Δt (Co ≤ 1)", "107,605", "–", "13,500–35,000", "time limit"],
  ["overset, T/2000", "medium overset mesh, fixed Δt", "107,605", "–", "2000", "diverged"],
  ["base", "baseline: medium, 20c", "28,907", "20c", "2000", "34.66 %"],
  ["dt1000 / dt4000 / dt8000", "time-step study", "28,907", "20c", "1000 / 4000 / 8000", "diverged / 34.65 % / 34.65 %"],
  ["R12 / R40 / R60 / R80", "domain study (cycle 10)", "27,219–33,338", "12–80c", "2000", "35.66 / 33.81 / 33.52 / 33.38 %"],
  ["coarse_l / base_l / fine_l", "mesh study, limited correction", "14,560 / 28,907 / 58,696", "20c", "2000", "34.28 / 34.57 / 35.07 %"],
  ["xfine_l", "extra-fine mesh, limited correction", "120,960", "20c", "2000", "diverged"],
  ["medium_outer4 / medium_lim", "4 outer loops / velocity-gradient limiter", "28,907", "20c", "2000", "34.64 / 34.68 %"]],
  [1.5, 1.9, 1.2, 0.6, 1.1, 1.4], { size: 17, align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER] }));
add(P(`Logs, force histories and per-cycle tables of every run are on the results branch of the project repository (github.com/zain4366/Cfd_project-).`));
add(H1("Appendix B: AI-Use Disclosure"));
add(P(`AI tools were used in this project. Claude (Anthropic) was used to write and debug the meshing, run-control and post-processing scripts and the GitHub Actions workflows, to monitor the studies, to analyse the results, to prepare the figures and to draft this report. All results come from simulations run by these workflows and can be traced to their logs; no result was generated by an AI tool without a simulation behind it. The group members have checked the methods, results, equations and references and are responsible for the content.`));

// ============================================================ title page
const title = [];
const tl = (kids, o = {}) => new Paragraph({ alignment: o.align || AlignmentType.CENTER, spacing: { before: o.before || 0, after: o.after ?? 120, line: o.line || 276, lineRule: D.LineRuleType.AUTO }, indent: o.indent, tabStops: o.tabs, children: kids });
const tr = (s, o = {}) => new TextRun({ text: s, font: FONT, size: o.size || 24, bold: o.bold, italics: o.italics, color: o.color, underline: o.underline ? {} : undefined, superScript: o.sup });
const [lw, lh] = [299, 300];
title.push(tl([new ImageRun({ type: "png", data: fs.readFileSync(path.join(IMG, "nust_logo.png")), transformation: { width: 170, height: Math.round(170 * lh / lw) },
                              altText: { title: "NUST logo", description: "NUST logo", name: "nust" } })], { before: 360, after: 240 }));
title.push(tl([tr("School of Mechanical & Manufacturing Engineering (SMME),", { size: 28, bold: true, italics: true, color: BLUE })], { after: 120, line: 360 }));
title.push(tl([tr("National University of Sciences & Technology (NUST)", { size: 28, bold: true, italics: true, color: BLUE })], { after: 480, line: 360 }));
title.push(tl([tr("Computational Fluid Dynamics (AE-471)", { size: 36, bold: true, underline: true })], { after: 240 }));
title.push(tl([tr("Mid-Term Progress Report", { size: 30, bold: true, underline: true })], { after: 300 }));
title.push(tl([tr("Oscillating-Foil Power Extraction: OpenFOAM", { size: 30, bold: true, color: BLUE })], { after: 0 }));
title.push(tl([tr("Reproduction of Kinsey and Dumas (2008)", { size: 30, bold: true, color: BLUE })], { after: 600 }));
const infoTabs = [{ type: TabStopType.LEFT, position: 5040 }];
title.push(tl([tr("Program: ", { bold: true }), tr("BE-Aerospace"), tr("\t"), tr("Semester: ", { bold: true }), tr("7"), tr("th", { sup: true })], { align: AlignmentType.LEFT, indent: { left: 360 }, tabs: infoTabs, after: 120 }));
title.push(tl([tr("Session: ", { bold: true }), tr("Fall 2026"), tr("\t"), tr("Course Code: ", { bold: true }), tr("AE-471")], { align: AlignmentType.LEFT, indent: { left: 360 }, tabs: infoTabs, after: 120 }));
title.push(tl([tr("Project: ", { bold: true }), tr("Pathway B, Research Paper Reproduction (NACA 0015, Re = 1100)")], { align: AlignmentType.LEFT, indent: { left: 360 }, after: 360 }));
const mb = { style: BorderStyle.SINGLE, size: 4, color: "9CC2E5" };
const mcell = (s, w, head, align) => new TableCell({
  borders: { top: mb, bottom: mb, left: mb, right: mb }, width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
  shading: { fill: head ? "5B9BD5" : "DEEAF6", type: ShadingType.CLEAR, color: "auto" }, margins: { top: 100, bottom: 100, left: 120, right: 120 },
  children: [new Paragraph({ alignment: align, spacing: { after: 0 }, children: [tr(s, { bold: true, color: head ? "FFFFFF" : undefined })] })] });
const MW = [3200, 2200];
title.push(new Table({ width: { size: MW[0] + MW[1], type: WidthType.DXA }, columnWidths: MW, alignment: AlignmentType.CENTER, rows: [
  new TableRow({ children: [mcell("Members Name", MW[0], true, AlignmentType.CENTER), mcell("CMS ID", MW[1], true, AlignmentType.CENTER)] }),
  new TableRow({ children: [mcell("Zain ul Abiden", MW[0], false, AlignmentType.LEFT), mcell("466576", MW[1], false, AlignmentType.CENTER)] }),
  new TableRow({ children: [mcell("Ahmed Mukhtar Bukhari", MW[0], false, AlignmentType.LEFT), mcell("461298", MW[1], false, AlignmentType.CENTER)] }),
] }));
title.push(tl([tr("Submission Date: ", { bold: true }), tr("____________________")], { align: AlignmentType.LEFT, before: 480 }));

// ============================================================ header, footer, document
const header = () => new Header({ children: [new Paragraph({
  tabStops: [{ type: TabStopType.CENTER, position: Math.round(TEXTW / 2) }], spacing: { after: 120 },
  children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(IMG, "smme_logo.png")), transformation: { width: 50, height: 35 },
                            altText: { title: "SMME logo", description: "SMME logo", name: "smme" } }),
             new TextRun({ text: "\tDepartment of Aerospace Engineering", font: "Times New Roman", size: 28, color: "808080" })] })] });
const footer = (num) => new Footer({ children: [new Paragraph({
  alignment: AlignmentType.RIGHT, border: { top: { style: BorderStyle.SINGLE, size: 6, color: LINE, space: 6 } }, spacing: { before: 0 },
  children: num ? [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] : [new TextRun({ text: "", font: FONT, size: 20 })] })] });
const page = { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440, header: 600, footer: 700 } };
const doc = new Document({
  creator: "Zain ul Abiden, Ahmed Mukhtar Bukhari",
  title: "AE-471 Mid-Term Progress Report: OpenFOAM Reproduction of Kinsey and Dumas (2008)",
  description: "AE-471 CFD course project, mid-term progress report",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: BLUE }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 360, after: 240 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 1 } },
      { id: "FrontHead", name: "Front Heading", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: BLUE }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 120, after: 360 }, keepNext: true } },
      { id: "Caption", name: "Caption", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 20, bold: true, italics: true, color: CAPCOL }, paragraph: { alignment: AlignmentType.CENTER } },
      { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 22, bold: true }, paragraph: { spacing: { before: 120, after: 40 } } },
      { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 21 }, paragraph: { indent: { left: 360 }, spacing: { after: 20 } } },
      { id: "TableofFigures", name: "table of figures", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 21 }, paragraph: { spacing: { after: 60 } } },
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
    { reference: "nums", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
    { reference: "nums2", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
  ] },
  sections: [
    { properties: { page }, headers: { default: header() }, footers: { default: footer(false) }, children: title },
    { properties: { page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } }, headers: { default: header() }, footers: { default: footer(true) }, children: front },
    { properties: { page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } }, headers: { default: header() }, footers: { default: footer(true) }, children: C },
  ],
});
fs.writeFileSync(path.join(DIR, "toc.json"), JSON.stringify(TOCL, null, 1));
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.join(DIR, OUTNAME), b); console.log(OUTNAME, b.length); });
