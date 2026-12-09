# Speed test for choosing the core count: the real FYP main case (cylinder + foil, S/D 4, f* = 0.227,
# 48 cells per chord, 24 x 36 chords = 2.0 M cells) for 3 foil periods. Compare the "period 2 done, ... min"
# lines between jobs with different --cpus-per-task (period 1 includes Julia's compile time).
#   cd ~/FYP/waterlily && SCRIPT=$HOME/Cfd_project-/hpc/bench_waterlily.jl sbatch --cpus-per-task=16 --time=01:00:00 --job-name=b16 ~/Cfd_project-/hpc/waterlily_run.sbatch
# Each thread count writes its own folder runs/bench_t<N>/, so several of these can run at the same time.
include(joinpath(homedir(), "FYP", "waterlily", "wake_core.jl"))
using Printf
const NT = Threads.nthreads()
CASE_B = merge(KD_CASE1, (CXbar=NaN, CYhat=NaN, CMhat=NaN, eta=NaN), (name="speed test, f*=0.227", fstar=0.227))
@printf("BENCH start: %d threads\n", NT)
t = @elapsed wake_run(; foil=true, S_D=4.0, case=CASE_B, c=48.0, warm_cycs=2, meas_cycs=1, tag="bench_t$(NT)")
@printf("BENCH threads=%d  total %.1f min for 3 periods (PC reference: ~5.5 min per period at 48 cells)\n", NT, t/60)
