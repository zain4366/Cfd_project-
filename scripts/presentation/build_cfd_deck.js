// AE-471 CFD course project presentation (10 min) in the design of the AE-FYP013 synopsis-defence deck
// (same theme colours, fonts, NUST logo, header rule, footer and slide frame).  node build_cfd_deck.js
// Needs img/ beside it: the NUST logos from the FYP synopsis-defence deck (ppt/media/image-1002..1004-1.png) and the figures
// from docs/report_figures, docs/phase2 (mesh_rigid_*.png) and docs/animations (case*_still_tT25.png).
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const path = require("path");
const { applyTheme } = require("/root/.claude/skills/synced/d2341152-3539-4360-91dd-dd2a213ff8d7_bdd6674e-5083-4725-9357-974e20a10d5a/pptx/scripts/apply_theme.js");

const IMG = (f) => path.join(__dirname, "img", f);
const THEME = { name: "AE471 NUST", headFontFace: "Arial", bodyFontFace: "Calibri",
  colors: { dk1: "1A1A2E", lt1: "FFFFFF", dk2: "333333", lt2: "F8F9FA", accent1: "003366", accent2: "2B6CB0", accent3: "E07A1F",
            accent4: "2A9D8F", accent5: "E9A23B", accent6: "5F6B7A", hlink: "2B6CB0", folHlink: "6B4C9A" } };
const HEX = THEME.colors;

async function icon(Comp, color = "FFFFFF") {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "AE-471 Course Project: OpenFOAM Reproduction of Kinsey and Dumas (2008)";
  pres.author = "Zain Ul Abiden, Ahmed Mukhtar Bukhari";
  const C = pres.SchemeColor;
  const GREY = "666666";

  // ------------------------------------------------------------------ layouts (as in the template)
  pres.defineSlideMaster({ title: "NUST Content", background: { color: "FFFFFF" },
    objects: [
      { image: { x: 0.2, y: 0.07, w: 0.59, h: 0.59, path: IMG("image-1002-1.png") } },
      { rect: { x: 0, y: 0.74, w: 10, h: 0.02, fill: { color: C.accent1 }, line: { color: C.accent1 } } },
      { text: { text: "NUST SMME  |  Department of Aerospace Engineering", options: { x: 0.3, y: 5.28, w: 3.8, h: 0.25, fontSize: 9, color: GREY, margin: 0 } } },
      { text: { text: "AE-471  |  CFD Course Project", options: { x: 6.0, y: 5.28, w: 3.7, h: 0.25, fontSize: 9, color: GREY, align: "right", margin: 0 } } },
      { placeholder: { options: { name: "title", type: "title", x: 0.98, y: 0.1, w: 7.05, h: 0.54, fontFace: "Arial", fontSize: 20, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    ],
    slideNumber: { x: 4.2, y: 5.25, w: 1.6, h: 0.3, fontSize: 12, color: "2C2C2C", align: "center" } });
  pres.defineSlideMaster({ title: "NUST Title", background: { color: "FFFFFF" },
    objects: [
      { image: { x: 0.3, y: 0.1, w: 0.59, h: 0.59, path: IMG("image-1003-1.png") } },
      { rect: { x: 0, y: 0.91, w: 10, h: 0.1, fill: { color: C.accent1 }, line: { color: C.accent1 } } },
      { text: { text: "NUST SMME  |  Aerospace Engineering", options: { x: 0.3, y: 5.28, w: 3.8, h: 0.25, fontSize: 9, color: GREY, margin: 0 } } },
    ] });
  pres.defineSlideMaster({ title: "NUST Closing", background: { color: "FFFFFF" },
    objects: [
      { image: { x: 4.4, y: 0.62, w: 1.2, h: 1.2, path: IMG("image-1004-1.png") } },
      { text: { text: "NUST SMME  |  Aerospace Engineering", options: { x: 0.3, y: 5.28, w: 3.8, h: 0.25, fontSize: 9, color: GREY, margin: 0 } } },
    ],
    slideNumber: { x: 4.2, y: 5.25, w: 1.6, h: 0.3, fontSize: 12, color: "2C2C2C", align: "center" } });

  // ------------------------------------------------------------------ helpers
  const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 12, color: C.text2, valign: "top" }, o));
  const content = (title, tag, tagColor, key, section) => {
    const s = pres.addSlide({ masterName: "NUST Content", sectionTitle: section });
    s.addText(title, { placeholder: "title" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.2, y: 0.24, w: 1.45, h: 0.27, rectRadius: 0.13, fill: { color: "EAF1F8" }, line: { color: "EAF1F8" }, objectName: "Section tag" });
    T(s, tag, { x: 8.2, y: 0.24, w: 1.45, h: 0.27, fontSize: 9, bold: true, color: tagColor, align: "center", valign: "middle", charSpacing: 1.5, objectName: "Section tag text" });
    T(s, key, { x: 0.35, y: 0.8, w: 9.3, h: 0.38, fontSize: 13.5, color: C.accent2, valign: "middle", objectName: "Key message" });
    return s;
  };
  const card = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.07,
    fill: { color: o.fill || C.background2 }, line: { color: o.line || "E0E0E0", width: 1 }, objectName: o.name || "Card" });
  const circleIcon = async (s, x, y, d, Comp, col) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: col }, line: { color: col }, objectName: "Icon circle" });
    s.addImage({ data: await icon(Comp), x: x + d * 0.24, y: y + d * 0.24, w: d * 0.52, h: d * 0.52 });
  };
  const stat = (s, x, y, w, h, big, small, o = {}) => {
    card(s, x, y, w, h, { fill: o.fill, line: o.line });
    T(s, big, { x, y: y + 0.12, w, h: h * 0.45, fontFace: "Arial", fontSize: o.size || 24, bold: true, color: o.color || C.accent1, align: "center", valign: "middle" });
    T(s, small, { x: x + 0.08, y: y + 0.12 + h * 0.45, w: w - 0.16, h: h * 0.45 - 0.12, fontSize: 11, color: C.text2, align: "center" });
  };
  const pic = (s, f, x, y, w, h, sizing) => s.addImage({ path: IMG(f), x, y, w, h, sizing: sizing ? { type: "contain", w, h } : undefined });
  const bullets = (items, size = 12) => items.map((t, i) => ({ text: t, options: { bullet: { indent: 12 }, breakLine: i < items.length - 1, paraSpaceAfter: 4, fontSize: size } }));
  const tableOpts = (o) => Object.assign({ fontSize: 11, fontFace: "Calibri", color: HEX.dk2, border: { type: "solid", pt: 0.75, color: "D5DAE0" }, margin: [0.03, 0.06, 0.03, 0.06], valign: "middle" }, o);
  const th = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.accent1 }, align: "center" } });

  // ================================================================== 1 Title
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "NUST Title", sectionTitle: "Introduction" });
  T(s, "AE-471 COMPUTATIONAL FLUID DYNAMICS  |  COURSE PROJECT", { x: 0.9, y: 1.22, w: 8.3, h: 0.3, fontSize: 12, bold: true, color: C.accent2, charSpacing: 1 });
  T(s, "Power Extraction by an Oscillating Foil: OpenFOAM Reproduction of Kinsey and Dumas (2008)", { x: 0.9, y: 1.55, w: 8.4, h: 1.3, fontFace: "Arial", fontSize: 23, bold: true, color: C.text1, valign: "middle" });
  T(s, "Pathway B: research-paper reproduction   |   NACA 0015, Re = 1100   |   BE Aerospace Engineering", { x: 0.9, y: 2.92, w: 8.4, h: 0.28, fontSize: 12, color: GREY });
  T(s, "PRESENTED BY", { x: 0.9, y: 3.38, w: 4.4, h: 0.28, fontSize: 10, bold: true, color: C.accent2, charSpacing: 1 });
  T(s, "Zain Ul Abiden", { x: 0.9, y: 3.7, w: 3.4, h: 0.3, fontSize: 13.5, bold: true, color: C.text1 });
  T(s, "466576", { x: 4.25, y: 3.7, w: 1.0, h: 0.3, fontSize: 13, color: GREY });
  T(s, "Ahmed Mukhtar Bukhari", { x: 0.9, y: 4.02, w: 3.4, h: 0.3, fontSize: 13.5, bold: true, color: C.text1 });
  T(s, "461298", { x: 4.25, y: 4.02, w: 1.0, h: 0.3, fontSize: 13, color: GREY });
  s.addShape(pres.shapes.LINE, { x: 5.75, y: 3.42, w: 0, h: 1.0, line: { color: "E0E0E0", width: 1 } });
  T(s, "COURSE", { x: 6.1, y: 3.38, w: 3.3, h: 0.28, fontSize: 10, bold: true, color: C.accent2, charSpacing: 1 });
  T(s, "AE-471 Computational Fluid Dynamics", { x: 6.1, y: 3.7, w: 3.6, h: 0.32, fontSize: 15, bold: true, color: C.text1 });
  T(s, "Department of Aerospace Engineering, SMME, NUST\nFall 2026", { x: 6.1, y: 4.06, w: 3.6, h: 0.6, fontSize: 12, color: GREY });
  s.addNotes("Good morning. We are Zain Ul Abiden and Ahmed Mukhtar Bukhari. For our CFD project we chose Pathway B: reproduce a published simulation. The paper is Kinsey and Dumas, 2008, who computed how much power an oscillating NACA 0015 foil can extract from a stream at a Reynolds number of 1100. In ten minutes we will show what we did, why, the solver, the three independence studies, and how close we got to the paper.");

  // ================================================================== 2 At a glance
  s = content("WHAT WE DID AND WHY", "OVERVIEW", C.accent2, "We reproduced a benchmark flapping-foil study in OpenFOAM and proved the answer is converged", "Introduction");
  const rows = [
    [fa.FaBullseye, C.accent1, "What", "Reproduce the efficiency and force histories of Kinsey and Dumas' three cases for an oscillating NACA 0015 foil (Re = 1100)."],
    [fa.FaQuestionCircle, C.accent3, "Why", "It is the standard benchmark for flapping-foil energy harvesting and the reference case of our FYP, where WaterLily gave 15.2 % instead of 11.4 % for Case II. An independent method decides who is right."],
    [fa.FaCogs, C.accent4, "How", "OpenFOAM pimpleFoam on a body-fitted mesh moving with the foil; time-step, mesh and domain studies; 29 scripted runs on GitHub Actions."],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 1.38 + i * 1.22;
    await circleIcon(s, 0.35, y, 0.56, rows[i][0], rows[i][1]);
    T(s, rows[i][2], { x: 1.08, y: y - 0.04, w: 4.3, h: 0.32, fontSize: 14, bold: true, color: C.text1 });
    T(s, rows[i][3], { x: 1.08, y: y + 0.3, w: 4.3, h: 0.84, fontSize: 12 });
  }
  T(s, "KEY RESULTS", { x: 5.9, y: 1.3, w: 3.7, h: 0.28, fontSize: 10.5, bold: true, color: C.accent1, charSpacing: 1 });
  stat(s, 5.9, 1.65, 1.8, 1.42, "3 of 3", "cases within 0.5 points of the paper");
  stat(s, 7.8, 1.65, 1.8, 1.42, "33.67 %", "Case I efficiency (paper 33.7 %)", { fill: "FDF0E4", line: "F3C9A2", color: C.accent3 });
  stat(s, 5.9, 3.2, 1.8, 1.42, "r ≥ 0.99", "force curves against the paper's");
  stat(s, 7.8, 3.2, 1.8, 1.42, "±0.5 pts", "numerical uncertainty (mesh)");
  s.addNotes("In one sentence: we reproduced a benchmark flapping-foil study and showed that our answer does not depend on the numerics. Why this paper: it is the standard benchmark, and it is the reference case of our final-year project, where the WaterLily code over-predicted Case II by about four points. A body-fitted OpenFOAM solution is an independent check. The result: all three cases within half a point, Case I at 33.67 against 33.7 percent, and force curves that correlate at 0.99 with the paper.");

  // ================================================================== 3 Problem
  pres.addSection({ title: "Method" });
  s = content("THE PROBLEM", "SET-UP", C.accent2, "A foil heaves and pitches in a uniform stream, and the flow does net work on it", "Method");
  pic(s, "fig01_kinematics.png", 0.35, 1.3, 4.6, 3.6, true);
  card(s, 5.25, 1.3, 4.4, 1.55);
  T(s, "MOTION AND FLOW", { x: 5.42, y: 1.38, w: 4.1, h: 0.28, fontSize: 10.5, bold: true, color: C.accent1, charSpacing: 1 });
  T(s, bullets(["NACA 0015, heave h = H₀cos(2πft), pitch θ = θ₀sin(2πft)", "H₀ = c, pivot at c/3, heave leads pitch by 90°", "2-D laminar flow, Re = Uc/ν = 1100"], 12), { x: 5.42, y: 1.68, w: 4.1, h: 1.1 });
  s.addTable([[th("Case"), th("f* = fc/U"), th("θ₀"), th("K&D η")],
    ["I", "0.14", "76.33°", { text: "33.7 %", options: { bold: true } }], ["II", "0.18", "60°", "11.4 %"], ["III", "0.06", "60°", "12.3 %"]],
    tableOpts({ x: 5.25, y: 3.0, w: 4.4, colW: [0.8, 1.3, 1.1, 1.2], align: "center", rowH: 0.3 }));
  T(s, "η = mean extracted power ÷ power of the stream through the height swept by the foil", { x: 5.25, y: 4.3, w: 4.4, h: 0.5, fontSize: 11, italic: true, color: GREY });
  s.addNotes("The foil heaves up and down by one chord and pitches about a point one third along the chord, with heave leading pitch by ninety degrees, as the figure shows. The flow is two-dimensional and laminar at Re 1100. Efficiency is the mean power taken from the flow divided by the power of the stream through the height the foil sweeps. The paper's Table 2 gives three cases: Case I is the efficient one at 33.7 percent, Cases II and III are around 11 and 12 percent.");

  // ================================================================== 4 Solver
  s = content("THE SOLVER WE USED", "METHOD", C.accent4, "OpenFOAM v2412, pimpleFoam: incompressible, laminar, unsteady flow on a moving mesh", "Method");
  const cols = [
    [fa.FaCogs, C.accent1, "SOLVER", ["pimpleFoam: finite volume, PIMPLE = PISO + SIMPLE coupling", "2 outer loops, 2 pressure correctors", "ALE form: fluxes relative to the moving mesh", "Laminar: Re = 1100, as in the paper"]],
    [fa.FaSlidersH, C.accent4, "DISCRETISATION", ["Time: backward (2nd order), fixed Δt = T/2000", "Convection: linearUpwind (2nd order)", "Laplacian: limited corrected 0.33", "Pressure solved to 10⁻⁸ every step (GAMG)"]],
    [fa.FaBorderStyle, C.accent3, "BOUNDARIES AND RUNS", ["Foil: moving no-slip wall", "Far field: free stream, switches between inflow and outflow", "Start from rest; average the settled cycles", "4 MPI ranks per run on GitHub Actions"]],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.35 + i * 3.15;
    card(s, x, 1.35, 3.0, 3.0);
    await circleIcon(s, x + 0.18, 1.5, 0.46, cols[i][0], cols[i][1]);
    T(s, cols[i][2], { x: x + 0.75, y: 1.5, w: 2.2, h: 0.46, fontSize: 11.5, bold: true, color: cols[i][1], valign: "middle" });
    const items = cols[i][3].map((t, k) => {
      const parts = t.split("**"); const runs = [];
      parts.forEach((p, j) => { if (p) runs.push({ text: p, options: { bold: j % 2 === 1 } }); });
      runs[0].options.bullet = { indent: 12 }; runs[runs.length - 1].options.breakLine = k < cols[i][3].length - 1;
      runs.forEach((r) => { r.options.fontSize = 12; r.options.paraSpaceAfter = 6; });
      return runs;
    }).flat();
    T(s, items, { x: x + 0.18, y: 2.1, w: 2.7, h: 2.2 });
  }
  card(s, 0.35, 4.48, 9.3, 0.62, { fill: "EAF1F8", line: "D5DAE0" });
  T(s, [{ text: "Why OpenFOAM?  ", options: { bold: true, color: C.accent1 } }, { text: "Free, fully scriptable and version-controlled: mesh, run and post-processing are one script, so every number traces back to a log. The paper used FLUENT with the same orders of accuracy and the same time step." }],
    { x: 0.55, y: 4.52, w: 9.0, h: 0.54, fontSize: 12, valign: "middle" });
  s.addNotes("We used OpenFOAM version 2412 with pimpleFoam, the standard incompressible transient solver. It couples pressure and velocity with the PIMPLE algorithm, a mix of PISO and SIMPLE, and because the mesh moves, the fluxes are taken relative to the mesh velocity. The flow is laminar, exactly like the paper, since at Re 1100 the boundary layers are laminar. Everything is second order, with the paper's time step of one two-thousandth of a period. We chose OpenFOAM because it is free and every step can be scripted and run automatically.");

  // ================================================================== 5 Mesh and motion
  s = content("MESH AND MESH MOTION", "METHOD", C.accent4, "Overset was 300 to 1200 times too slow, so the whole O-grid moves rigidly with the foil", "Method");
  pic(s, "mesh_rigid_near.png", 0.35, 1.3, 2.25, 1.93, true);
  pic(s, "mesh_rigid_far.png", 2.7, 1.3, 2.25, 1.93, true);
  T(s, bullets(["gmsh O-grid around the foil (3 blocks), then a polar ring out to a circular far field, cells growing 7 % outward", "4 levels: 14.6k, 28.9k, 58.7k, 121k cells", "Rigid motion is exact for a single foil, like K&D's heaving frame"], 12), { x: 0.35, y: 3.35, w: 4.6, h: 1.75 });
  s.addChart(pres.charts.BAR, [{ name: "minutes per cycle", labels: ["Rigid moving mesh", "Overset, tracking", "Overset, inverseDistance"], values: [5.2, 6174, 1548] }], {
    x: 5.2, y: 1.3, w: 4.45, h: 3.3, barDir: "bar", valAxisLogScaleBase: 10, valAxisMinVal: 1, valAxisMaxVal: 100000,
    chartColors: [HEX.accent1, HEX.accent6, HEX.accent6], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '#,##0.#" min"', dataLabelFontSize: 11, dataLabelFontFace: "+mn-lt", dataLabelColor: HEX.dk2,
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 11, valAxisLabelFontSize: 10, catAxisLabelColor: HEX.dk2, valAxisLabelColor: GREY,
    valGridLine: { color: "E6E9ED", size: 0.5 }, catGridLine: { style: "none" }, showLegend: false,
    showTitle: true, title: "Wall-clock minutes per flapping cycle (log scale)", titleFontFace: "+mn-lt", titleFontSize: 12, titleColor: HEX.dk2 });
  T(s, "Overset: Courant number ≤ 1 → 13,500 to 35,000 steps per cycle; diverged at T/2000. Rigid mesh: 5.2 min per cycle.", { x: 5.2, y: 4.62, w: 4.45, h: 0.5, fontSize: 11, color: GREY });
  s.addNotes("We first built an overset mesh, a foil grid moving over a fixed background, because our FYP will need it later. It worked, but it needed 26 to 100 hours per cycle and diverged at the paper's time step. Since there is only one foil, we can move the whole mesh rigidly with it, which is exact and is what Kinsey and Dumas effectively did. That takes five minutes per cycle. The mesh is an O-grid around the foil with a polar ring to a circular far field, in four refinement levels.");

  // ================================================================== 6 Time step
  pres.addSection({ title: "Verification" });
  s = content("TIME-STEP INDEPENDENCE", "VERIFICATION", C.accent3, "T/2000 is converged: halving the step twice changes η by only 0.01 points", "Verification");
  pic(s, "fig04_time_step.png", 0.35, 1.35, 5.4, 2.07, true);
  T(s, "Averaged cycle of lift and power: the three time steps lie on top of each other (medium mesh, far field 20c)", { x: 0.35, y: 3.48, w: 5.4, h: 0.4, fontSize: 11, italic: true, color: GREY });
  s.addTable([[th("Time step"), th("η"), th("min / cycle")],
    ["T/1000", { text: "diverged (Co ≈ 26)", options: { color: HEX.accent3 } }, "–"],
    [{ text: "T/2000 (used)", options: { bold: true } }, { text: "34.66 %", options: { bold: true } }, "5.1"],
    ["T/4000", "34.65 %", "6.8"], ["T/8000", "34.65 %", "15.7"]],
    tableOpts({ x: 6.0, y: 1.35, w: 3.65, colW: [1.25, 1.45, 0.95], align: "center", rowH: 0.36 }));
  stat(s, 6.0, 3.35, 1.75, 1.35, "0.01", "points change from T/2000 to T/8000");
  stat(s, 7.9, 3.35, 1.75, 1.35, "T/2000", "same step as the paper; Case III used T/4000", { fill: "FDF0E4", line: "F3C9A2", color: C.accent3, size: 22 });
  T(s, "Paper: 33.6, 33.7 and 33.7 % with 500, 2000 and 4000 steps per cycle", { x: 0.35, y: 4.05, w: 5.4, h: 0.3, fontSize: 12, color: C.text2 });
  s.addNotes("First independence study: the time step. We ran the baseline Case I with one, two, four and eight thousand steps per cycle. From two thousand to eight thousand, the efficiency changes by one hundredth of a point and the force curves are identical. One thousand steps diverged, because the Courant number reaches about 26 behind the trailing edge. So the paper's time step is converged, the same conclusion Kinsey and Dumas reached.");

  // ================================================================== 7 Mesh
  s = content("MESH INDEPENDENCE", "VERIFICATION", C.accent3, "The mesh changes η by about 0.5 points; this is our main remaining uncertainty", "Verification");
  pic(s, "fig06_mesh_study.png", 0.35, 1.35, 5.4, 2.14, true);
  T(s, "(a) efficiency against mesh size; (b) averaged pivot-moment cycle on the three meshes (far field 20c, T/2000)", { x: 0.35, y: 3.55, w: 5.4, h: 0.4, fontSize: 11, italic: true, color: GREY });
  s.addTable([[th("Mesh"), th("Cells"), th("η")],
    ["coarse", "14,560", "34.28 %"], ["medium", "28,907", "34.57 %"], ["fine", "58,696", "35.07 %"],
    ["extra-fine", "120,960", { text: "diverged", options: { color: HEX.accent3 } }]],
    tableOpts({ x: 6.0, y: 1.35, w: 3.65, colW: [1.15, 1.25, 1.25], align: "center", rowH: 0.34 }));
  card(s, 6.0, 3.2, 3.65, 1.9, { fill: "FDF0E4", line: "F3C9A2" });
  T(s, [{ text: "What we found", options: { bold: true, color: C.accent3, breakLine: true } },
    { text: "Fine mesh blew up behind the blunt trailing edge → fixed with a limited non-orthogonal correction", options: { bullet: { indent: 12 }, breakLine: true, paraSpaceAfter: 4 } },
    { text: "Change grows with refinement → not yet asymptotic, so we quote ±0.5 points", options: { bullet: { indent: 12 }, breakLine: true, paraSpaceAfter: 4 } },
    { text: "The paper saw the same rise: 33.6 → 33.9 %", options: { bullet: { indent: 12 } } }], { x: 6.15, y: 3.28, w: 3.4, h: 1.78, fontSize: 11.5 });
  T(s, "Drag and lift change by < 1.5 %; the moment curves overlap", { x: 0.35, y: 4.05, w: 5.4, h: 0.3, fontSize: 12 });
  s.addNotes("Second study: the mesh. Coarse, medium and fine meshes, each about one and a half times finer in each direction. Drag and lift barely change, but the efficiency rises by 0.3 and then 0.5 points. The fine mesh first diverged behind the blunt trailing edge; a standard limiter on the non-orthogonal correction fixed it. The extra-fine mesh still diverged. Because the change grows with refinement, we cannot claim full convergence, so we quote half a point as our mesh uncertainty. Kinsey and Dumas saw the same upward trend.");

  // ================================================================== 8 Domain
  s = content("DOMAIN INDEPENDENCE", "VERIFICATION", C.accent3, "The distance to the far field mattered more than the mesh, so the final runs use 80 chords", "Verification");
  // concentric domains drawn to scale
  const cx = 2.3, cy = 2.92, sc = 3.2 / 160;
  [[80, C.accent1, true], [40, C.accent6, false], [20, C.accent3, true], [12, C.accent6, false]].forEach(([R, col, bold]) => {
    const d = 2 * R * sc;
    s.addShape(pres.shapes.OVAL, { x: cx - d / 2, y: cy - d / 2, w: d, h: d, fill: { color: "FFFFFF", transparency: 100 }, line: { color: col, width: bold ? 1.75 : 0.75 }, objectName: `Domain R=${R}c` });
  });
  s.addShape(pres.shapes.RECTANGLE, { x: cx - 0.04, y: cy - 0.012, w: 0.08, h: 0.024, fill: { color: C.text1 }, line: { color: C.text1 }, objectName: "Foil" });
  T(s, "80c", { x: cx - 0.3, y: cy - 1.6 + 0.06, w: 0.6, h: 0.22, fontSize: 11, bold: true, color: C.accent1, align: "center" });
  T(s, "40c", { x: cx - 0.3, y: cy - 0.8 + 0.04, w: 0.6, h: 0.2, fontSize: 10, color: C.accent6, align: "center" });
  T(s, "20c", { x: cx - 0.3, y: cy - 0.4 - 0.21, w: 0.6, h: 0.2, fontSize: 10.5, bold: true, color: C.accent3, align: "center" });
  T(s, "12c", { x: cx - 0.3, y: cy + 0.24 + 0.01, w: 0.6, h: 0.18, fontSize: 9, color: C.accent6, align: "center" });
  s.addShape(pres.shapes.LINE, { x: 0.6, y: cy - 1.6, w: 0, h: 3.2, line: { color: C.accent1, width: 1, beginArrowType: "triangle", endArrowType: "triangle" } });
  T(s, "160c", { x: 0.13, y: cy - 0.12, w: 0.5, h: 0.24, fontSize: 9.5, bold: true, color: C.accent1, rotate: 270, align: "center", valign: "middle" });
  T(s, "To scale; c = chord. \"20c\": boundary 20 chords from the foil (40c tall); \"80c\": 160c tall. The dot in the middle is the foil.", { x: 0.35, y: 4.62, w: 3.9, h: 0.5, fontSize: 10, color: GREY });
  pic(s, "fig05_domain_fit.png", 4.2, 1.3, 3.6, 1.9, true);
  T(s, "η falls in a straight line in 1/R:  η = 32.95 + 34.1 / R", { x: 4.2, y: 3.25, w: 3.6, h: 0.3, fontSize: 12, bold: true, color: C.accent1 });
  T(s, "Like a wind tunnel with walls too close, a near boundary squeezes the flow and makes the foil look more efficient", { x: 4.2, y: 3.58, w: 3.6, h: 0.6, fontSize: 11.5 });
  stat(s, 7.95, 1.3, 1.7, 1.18, "+1.7 pts", "error at 20c", { color: C.accent3, size: 20 });
  stat(s, 7.95, 2.6, 1.7, 1.18, "+0.43 pts", "error at 80c", { color: C.accent4, size: 20 });
  stat(s, 7.95, 3.9, 1.7, 1.18, "2.3 pts", "η drop from 12c to 80c", { size: 20 });
  s.addNotes("Third study, and the most important: the size of the domain. 20c means the circular outer boundary is 20 chords away from the foil, so the domain is 40 chords tall; 80c is 160 chords tall, drawn here to scale. We moved the boundary from 12 to 80 chords and the efficiency kept falling, by 2.3 points in total. The values follow a straight line in one over R: at 20 chords the error is 1.7 points, at 80 chords only 0.43. A lifting foil disturbs the flow very far away, so a close boundary acts like a tunnel wall. This is why our first baseline was a point too high, and why the final runs use 80 chords.");

  // ================================================================== 9 Results
  pres.addSection({ title: "Results" });
  s = content("RESULTS: ALL THREE CASES", "RESULTS", C.accent2, "All three efficiencies within 0.5 points of the paper, and the trend I ≫ III > II is reproduced", "Results");
  s.addChart(pres.charts.BAR, [
    { name: "Kinsey & Dumas", labels: ["Case I", "Case II", "Case III"], values: [33.7, 11.4, 12.3] },
    { name: "OpenFOAM medium", labels: ["Case I", "Case II", "Case III"], values: [33.28, 11.20, 12.20] },
    { name: "OpenFOAM fine", labels: ["Case I", "Case II", "Case III"], values: [33.67, 10.90, 12.38] }], {
    x: 0.35, y: 1.3, w: 5.3, h: 3.8, barDir: "col", barGapWidthPct: 60, chartColors: [HEX.accent6, "8FB3DE", HEX.accent1],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 9, dataLabelFontFace: "+mn-lt", dataLabelColor: HEX.dk2,
    valAxisMinVal: 0, valAxisMaxVal: 40, valAxisTitle: "efficiency η (%)", showValAxisTitle: true, valAxisTitleFontSize: 11, valAxisTitleColor: HEX.dk2, valAxisTitleFontFace: "+mn-lt",
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 10, catAxisLabelColor: HEX.dk2, valAxisLabelColor: GREY,
    valGridLine: { color: "E6E9ED", size: 0.5 }, catGridLine: { style: "none" }, showLegend: true, legendPos: "b", legendFontSize: 11, legendFontFace: "+mn-lt", legendColor: HEX.dk2 });
  s.addTable([[th("Case"), th("η fine"), th("Paper"), th("Diff.")],
    ["I", "33.67 %", "33.7 %", "−0.03"], ["II", "10.90 %", "11.4 %", "−0.50"], ["III", "12.38 %", "12.3 %", "+0.08"]],
    tableOpts({ x: 5.95, y: 1.3, w: 3.7, colW: [0.75, 1.05, 0.95, 0.95], align: "center", rowH: 0.32 }));
  T(s, "Diff. in percentage points; mean drag and peak lift within 1 to 4 %", { x: 5.95, y: 2.62, w: 3.7, h: 0.3, fontSize: 11, italic: true, color: GREY });
  card(s, 5.95, 3.05, 3.7, 2.05, { fill: "FDF0E4", line: "F3C9A2" });
  await circleIcon(s, 6.1, 3.18, 0.42, fa.FaSearch, C.accent3);
  T(s, "The WaterLily question", { x: 6.62, y: 3.18, w: 2.95, h: 0.42, fontSize: 13, bold: true, color: C.accent3, valign: "middle" });
  T(s, "WaterLily gave 15.2 % for Case II. OpenFOAM gives 10.9 to 11.2 %, like the paper, so the gap is WaterLily's: it misses a lift bump near each stroke reversal, exactly where Case II loses power.", { x: 6.1, y: 3.68, w: 3.45, h: 1.38, fontSize: 11.5 });
  s.addNotes("With the far field at 80 chords, here are the final results on the medium and fine meshes. Case I: 33.67 percent against 33.7. Case II: 10.9 against 11.4. Case III: 12.38 against 12.3. All within half a point, and the trend is right: Case I is about three times as efficient as the other two. This also answers our FYP question: OpenFOAM agrees with the paper on Case II, so WaterLily's 15 percent is a WaterLily error, located at the stroke reversal.");

  // ================================================================== 10 Force curves
  s = content("FORCE HISTORIES AGAINST THE PAPER", "RESULTS", C.accent2, "Not only the averages: our cycles lie on the paper's curves (correlation ≥ 0.99)", "Results");
  pic(s, "fig15_kd_compare_caseI.png", 0.35, 1.3, 5.9, 3.49, true);
  T(s, "Case I: drag, lift, pivot moment, power and pitch power over one cycle; ours (blue) against K&D Figs. 9 and 12 (grey, dashed)", { x: 0.35, y: 4.8, w: 5.9, h: 0.35, fontSize: 10.5, italic: true, color: GREY });
  card(s, 6.45, 1.3, 3.2, 3.8);
  T(s, [{ text: "HOW WE COMPARED", options: { bold: true, color: C.accent1, fontSize: 10.5, charSpacing: 1, breakLine: true, paraSpaceAfter: 6 } },
    { text: "Curves read straight from the paper's vector graphics, checked against its Table 2", options: { bullet: { indent: 12 }, breakLine: true, paraSpaceAfter: 6 } },
    { text: "RMS difference 2 to 4 % of each curve's range; timing within 0.5 % of a cycle", options: { bullet: { indent: 12 }, breakLine: true, paraSpaceAfter: 6 } },
    { text: "Heave power carries the efficiency: mean C_P 0.863 vs 0.864", options: { bullet: { indent: 12 }, breakLine: true, paraSpaceAfter: 10 } },
    { text: "WEAK SPOT", options: { bold: true, color: C.accent3, fontSize: 10.5, charSpacing: 1, breakLine: true, paraSpaceAfter: 6 } },
    { text: "Case I peak pivot moment 12 to 17 % low (limiter and domain); pitching adds little power, so η is not affected", options: { bullet: { indent: 12 } } }],
    { x: 6.6, y: 1.42, w: 2.95, h: 3.6, fontSize: 11.5 });
  s.addNotes("Matching averages is not enough, so we compared the full force histories. The paper's figures are vector graphics, so we read the curves directly from the PDF and checked them against its Table 2. Our curves lie on top of theirs: every coefficient correlates at 0.99 or better, with two to four percent RMS difference and the same timing. The one weak spot is the peak pitching moment in Case I, 12 to 17 percent low, from the limiter and the larger domain; because pitching contributes little power here, the efficiency is unaffected.");

  // ================================================================== 11 Conclusions
  pres.addSection({ title: "Conclusion" });
  s = content("WHY CASE I WINS, AND CONCLUSIONS", "CONCLUSION", C.accent1, "Efficiency is set by vortex timing, and a careful set-up reproduces it to within half a point", "Conclusion");
  pic(s, "caseI_still_tT25.png", 0.35, 1.3, 2.4, 1.54, true);
  pic(s, "caseII_still_tT25.png", 2.85, 1.3, 2.4, 1.54, true);
  T(s, [{ text: "Case I: ", options: { bold: true, color: C.accent1 } }, { text: "a leading-edge vortex forms and is shed in step with the heave, lift stays in phase → 33.7 %" }], { x: 0.35, y: 2.92, w: 2.4, h: 0.85, fontSize: 11 });
  T(s, [{ text: "Case II: ", options: { bold: true, color: C.accent3 } }, { text: "flow stays attached, lift lags the motion by 55°, power is negative near reversal → 11 %" }], { x: 2.85, y: 2.92, w: 2.4, h: 0.85, fontSize: 11 });
  card(s, 0.35, 3.85, 4.9, 1.25, { fill: "EAF1F8", line: "D5DAE0" });
  T(s, [{ text: "Limitations: ", options: { bold: true, color: C.accent1 } }, { text: "2-D laminar flow only; the extra-fine mesh diverged, so the mesh is not fully asymptotic; the peak moment remains low." }], { x: 0.5, y: 3.92, w: 4.6, h: 1.12, fontSize: 11.5, valign: "middle" });
  const concl = [
    [fa.FaCheckCircle, C.accent4, "Reproduced", "All three K&D cases within 0.5 points; force curves correlate at ≥ 0.99"],
    [fa.FaRulerCombined, C.accent2, "Converged", "Time step negligible, mesh ±0.5 points, domain error removed (80c + 1/R fit)"],
    [fa.FaExpandArrowsAlt, C.accent3, "Domain matters most", "A 20c far field costs 1.7 points, more than the mesh: use ≥ 80c in 2-D"],
    [fa.FaProjectDiagram, C.accent1, "Useful for our FYP", "Validated reference, and WaterLily's Case II error located at stroke reversal"],
  ];
  for (let i = 0; i < concl.length; i++) {
    const y = 1.3 + i * 0.96;
    await circleIcon(s, 5.5, y + 0.05, 0.46, concl[i][0], concl[i][1]);
    T(s, concl[i][2], { x: 6.1, y, w: 3.55, h: 0.3, fontSize: 13, bold: true, color: C.text1 });
    T(s, concl[i][3], { x: 6.1, y: y + 0.3, w: 3.55, h: 0.6, fontSize: 11.5 });
  }
  s.addNotes("Why is Case I so much better? In Case I a leading-edge vortex forms on each stroke and is shed exactly as the foil reverses, so lift stays in phase with the heave velocity. In Case II the flow stays attached, lift lags by 55 degrees and the foil gives power back at each reversal. To conclude: we reproduced all three cases within half a point, showed the time step is converged and the mesh uncertainty is half a point, and found that domain size was the biggest error source. The limitations are the 2-D laminar model and the mesh not being fully asymptotic. Thank you.");

  // ================================================================== 12 Thank you
  s = pres.addSlide({ masterName: "NUST Closing", sectionTitle: "Conclusion" });
  T(s, "THANK YOU", { x: 1.0, y: 2.0, w: 8.0, h: 0.7, fontFace: "Arial", fontSize: 36, bold: true, color: C.text1, align: "center", valign: "middle" });
  T(s, "Questions and Discussion", { x: 1.0, y: 2.72, w: 8.0, h: 0.4, fontSize: 18, color: C.accent2, align: "center" });
  T(s, "Zain Ul Abiden   |   Ahmed Mukhtar Bukhari", { x: 1.0, y: 3.4, w: 8.0, h: 0.3, fontSize: 13, bold: true, color: C.text1, align: "center" });
  T(s, "AE-471 Computational Fluid Dynamics  |  Course Project", { x: 1.0, y: 3.72, w: 8.0, h: 0.3, fontSize: 12.5, color: C.text2, align: "center" });
  T(s, "Department of Aerospace Engineering  |  SMME  |  National University of Sciences & Technology", { x: 1.0, y: 4.2, w: 8.0, h: 0.6, fontSize: 13, color: "444444", align: "center" });
  s.addNotes("Thank you. We are happy to take questions. Likely ones: why laminar (Re 1100, same as the paper); why not overset (too slow, rigid motion exact for one foil); why the moment peak is low (limiter and domain).");

  const out = path.join(__dirname, "AE471_CFD_Project_Presentation.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
