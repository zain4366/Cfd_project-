# =====================================================================
#  20_shapes.jl  --  AE-FYP013   FOIL SHAPES   (~7.5 hours)
#
#  WHY: the project title asks how foils of DIFFERENT SHAPES harvest in the
#  cylinder wake. So far every run used NACA 0015.
#
#  WHAT: NACA 0012, 0021 and 0018 (thin to thick, same symmetric family),
#  each in three runs at f* = 0.227:
#    clean flow                                    (~35 min)  -> reference
#    behind the cylinder, S/D 4, BEST start phase  (~1 h)     -> best timing
#    behind the cylinder, S/D 4, WORST start phase (~1 h)     -> worst timing
#  The best and worst start phases phi0 are read from script 18's results
#  (set BEST_PHI0 / WORST_PHI0 before including this file to override).
#  NACA 0015 comes from script 18, so the table has all four shapes.
#  Same settings as script 18: Case I motion at f* 0.227, Re 1100, 48 cells.
#
#  The swept height d (which sets eta) is worked out for each shape, so the
#  comparison is fair. The sync phase is printed too: if a shape changes how
#  the cylinder sheds, the same phi0 would give a different timing.
#
#  WHAT TO EXPECT, written before running (5 Dec 2026):
#   - Shape matters much less than timing: clean-flow eta within about
#     +/- 2 % (points) across 0012-0021, best-timing eta within about +/- 3 %.
#     (The best-to-worst timing swing is ~45 points; shape is a few points.)
#   - If anything, thicker foils slightly better at this low Re, because the
#     rounder nose delays the leading-edge separation that limits thin foils.
#   - Sync phase within ~10 deg of the NACA 0015 run with the same phi0.
#
#  SAFE TO STOP: saved after every case; include the file again to continue.
#
#  QUICK TEST first (about 5 minutes, coarse grid, numbers meaningless):
#      QUICK_TEST = true; include("20_shapes.jl")
#  then exit() and start a FRESH Julia for the real run:
#      include("20_shapes.jl")
#
#  ON THE NUST CLUSTER (added 9 Dec 2026): every case as its own 16-core job, then one merge job.
#  The physics, settings and outputs are unchanged; only how the 9 cases are shared out.
#      CASE_ONLY = k     -> run only case k (1-9) and save it in runs\shapes\parts\<case>\
#      MERGE_PARTS = true -> copy all parts into runs\shapes\summary.csv / periods.csv, then make the
#                            table and figure exactly as before (stops with a list if a part is missing)
#  Neither set (as on the PC) -> the script behaves exactly as before.
#  hpc/waterlily_run.sbatch sets CASE_ONLY from a SLURM job array (--array=1-9) and MERGE_PARTS from MERGE=true.
#
#  Run 18_phase_lock.jl FIRST. Needs kd_core.jl, wake_core.jl, study_tools.jl.
#  Writes runs\shapes\ (summary.csv, periods.csv, shapes_table.csv,
#  fig_shapes.png) and one runs\h_... folder per case.
# =====================================================================
include("wake_core.jl")
include("study_tools.jl")
using Plots

if !@isdefined(QUICK_TEST); QUICK_TEST = false; end

F_LOCK = 0.227
NOREF  = (CXbar=NaN, CYhat=NaN, CMhat=NaN, eta=NaN)
CASE_L = merge(KD_CASE1, NOREF, (name="Case I motion at f*=0.227", fstar=F_LOCK))

if QUICK_TEST
    TTS = [0.21]
    KWC = (c=16.0, warm_cycs=1, meas_cycs=2, per_cycle=50)
    KWW = (c=16.0, warm_cycs=2, meas_cycs=2, per_cycle=50)
    PRE = "qh_"; SUMDIR = joinpath("runs", "shapes_quicktest")
    PB, PW = 0.0, 180.0                                    # quick test: any two phases
else
    TTS = [0.12, 0.21, 0.18]                               # extremes first
    KWC = (c=48.0, warm_cycs=4, meas_cycs=6)
    KWW = (c=48.0, warm_cycs=8, meas_cycs=8)
    PRE = "h_";  SUMDIR = joinpath("runs", "shapes")
    bw  = best_worst_phi0()
    PB  = @isdefined(BEST_PHI0)  ? Float64(BEST_PHI0)  : bw.best
    PW  = @isdefined(WORST_PHI0) ? Float64(WORST_PHI0) : bw.worst
    @printf("\nfrom script 18 (%d runs): best start phase %.0f deg (eta %.1f %%), worst %.0f deg (eta %.1f %%)\n",
            bw.nruns, bw.best, bw.eta_best, bw.worst, bw.eta_worst)
end
@printf("using best phi0 = %.0f deg, worst phi0 = %.0f deg\n", PB, PW)
PB == PW && error("best and worst start phase are the same - script 18 needs at least two wake runs")
mkpath(SUMDIR)
SUMFILE = joinpath(SUMDIR, "summary.csv")
PERFILE = joinpath(SUMDIR, "periods.csv")

cnum  = round(Int, KWC.c)
nacaname(tt) = @sprintf("00%02d", round(Int, 100tt))
cases = NamedTuple[]
for tt in TTS
    n = nacaname(tt)
    push!(cases, mkcase(@sprintf("%s%s_clean_f227_c%d", PRE, n, cnum), "clean"; case=CASE_L, tt=tt, kw=KWC))
    push!(cases, mkcase(@sprintf("%s%s_S4_f227_p%03d_c%d", PRE, n, round(Int, PB), cnum), "wake";
                        case=CASE_L, tt=tt, S_D=4.0, phi=PB, kw=KWW))
    push!(cases, mkcase(@sprintf("%s%s_S4_f227_p%03d_c%d", PRE, n, round(Int, PW), cnum), "wake";
                        case=CASE_L, tt=tt, S_D=4.0, phi=PW, kw=KWW))
end
QUICK_TEST && println("QUICK TEST - coarse grid, numbers are meaningless, only checking that everything runs")

# ---- cluster mode: one case per job (CASE_ONLY = k), then a merge job (MERGE_PARTS = true) ----------
if !@isdefined(CASE_ONLY);   CASE_ONLY = 0;       end
if !@isdefined(MERGE_PARTS); MERGE_PARTS = false; end
PARTDIR = joinpath(SUMDIR, "parts")
println("\ncases of this study:")
for (k, cs) in enumerate(cases); @printf("  %d  %s\n", k, cs.name); end
if CASE_ONLY > 0
    1 <= CASE_ONLY <= length(cases) || error("CASE_ONLY must be between 1 and $(length(cases)), got $(CASE_ONLY)")
    cs1 = cases[CASE_ONLY]
    pdir = joinpath(PARTDIR, cs1.name); mkpath(pdir)
    println("\nCLUSTER MODE: only case $(CASE_ONLY) of $(length(cases)): $(cs1.name)  -> $(pdir)")
    run_cases([cs1], joinpath(pdir, "summary.csv"), joinpath(pdir, "periods.csv");
              title="FOIL SHAPES at f* = 0.227, case $(CASE_ONLY)")
    println("\ncase $(CASE_ONLY) saved. When all $(length(cases)) cases are done, run the merge (MERGE_PARTS = true).")
else
    if MERGE_PARTS
        missing_parts = [cs.name for cs in cases if !isfile(joinpath(PARTDIR, cs.name, "summary.csv"))]
        isempty(missing_parts) || error("cannot merge yet, these cases are not finished: " * join(missing_parts, ", "))
        already = Set(r["case"] for r in readcsv(SUMFILE))
        for cs in cases
            cs.name in already && continue
            pdir = joinpath(PARTDIR, cs.name)
            foreach(l -> isempty(strip(l)) || add_row(SUMFILE, SUMHDR, l), readlines(joinpath(pdir, "summary.csv"))[2:end])
            pf = joinpath(pdir, "periods.csv")                 # clean-flow cases have no periods file
            if isfile(pf)
                drop_case!(PERFILE, cs.name)
                foreach(l -> isempty(strip(l)) || add_row(PERFILE, PERHDR, l), readlines(pf)[2:end])
            end
            println("merged $(cs.name)")
        end
    end
    run_cases(cases, SUMFILE, PERFILE; title="FOIL SHAPES at f* = 0.227")   # after a merge: every case is already done

# ---- final table ---------------------------------------------------------------------
rows = vcat(load_summary(SUMFILE), QUICK_TEST ? [] : load_summary(LOCK_SUM))   # NACA 0015 from script 18
pick(kind, tt, φ) = (q = [r for r in rows if r.kind == kind && abs(r.tt - tt) < 1e-6 &&
                          (kind == "clean" || abs(r.phi0 - φ) < 1e-6)];
                     isempty(q) ? nothing : q[1])
g(r, f) = r === nothing ? NaN : getfield(r, f)

shapes = sort(unique([r.tt for r in rows if !isnan(r.tt)]))
println("\n\n=========================== FOIL SHAPES (f* 0.227, S/D 4) ===========================")
@printf("best start phase phi0 = %.0f deg, worst = %.0f deg\n\n", PB, PW)
@printf("  %9s %10s %12s %13s %11s %16s %16s\n", "foil", "clean eta", "best timing", "worst timing",
        "best/clean", "sync phase best", "sync phase worst")
T = []
open(joinpath(SUMDIR, "shapes_table.csv"), "w") do fh
    write(fh, "foil,thickness_pct,eta_clean,eta_best_timing,eta_worst_timing,best_over_clean,sync_best,sync_worst,CPth_best,CPth_worst\n")
    for tt in shapes
        c0 = pick("clean", tt, NaN); b = pick("wake", tt, PB); w = pick("wake", tt, PW)
        ec, eb, ew = g(c0, :eta), g(b, :eta), g(w, :eta)
        push!(T, (tt=tt, ec=ec, eb=eb, ew=ew))
        @printf("  %9s %9.1f%% %11.1f%% %12.1f%% %11.2f %12.0f deg %12.0f deg\n", "NACA " * nacaname(tt),
                ec, eb, ew, eb/ec, g(b, :sync), g(w, :sync))
        @printf(fh, "NACA %s,%.0f,%.3f,%.3f,%.3f,%.4f,%.1f,%.1f,%.4f,%.4f\n", nacaname(tt), 100tt, ec, eb, ew, eb/ec,
                g(b, :sync), g(w, :sync), g(b, :CPth), g(w, :CPth))
    end
end
println("\n  best/worst timing = behind the cylinder at the best/worst start phase from script 18")
println("  sync phase = timing actually reached; similar values across shapes = the shape did not change the cylinder's shedding")

# ---- figure ------------------------------------------------------------------------------
function fig20()
    x = [100*t.tt for t in T]
    pl = plot(size=(900, 560), left_margin=6Plots.mm, bottom_margin=6Plots.mm, framestyle=:box, legend=:right, xticks=x,
              xlabel="foil thickness (% of chord)", ylabel="efficiency (%)",
              title="Foil shape at f* 0.227: clean flow and behind the cylinder (S/D 4)")
    plot!(pl, x, [t.ec for t in T], marker=:circle, label="clean flow")
    plot!(pl, x, [t.eb for t in T], marker=:square, label="behind cylinder, best timing")
    plot!(pl, x, [t.ew for t in T], marker=:diamond, label="behind cylinder, worst timing")
    hline!(pl, [0.0], color=:black, lw=0.5, label="")
    savefig(pl, joinpath(SUMDIR, "fig_shapes.png"))
    println("wrote ", joinpath(SUMDIR, "fig_shapes.png"))
end
try
    fig20()
catch err
    println("(figure not made - the tables are fine: ", sprint(showerror, err), ")")
end
println("\nall done. Tell me \"results are done\" and I'll read runs\\$(basename(SUMDIR))\\.")
end   # CASE_ONLY == 0 (normal run or merge)
