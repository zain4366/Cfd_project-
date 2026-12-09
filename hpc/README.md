# Running this project on the NUST SINES HPC cluster

The cluster is an OpenHPC machine with SLURM: one login node (`master`) and compute nodes `compute1`, `compute3`, `compute4`.
Everything below installs into your home directory (`~/opt`); no admin rights are needed.

## What the cluster has (from `00_check.sh` and the first setup job, 9 Dec 2026)

| Item | Value |
|---|---|
| OS | Rocky Linux 8.10 (glibc 2.28), gcc 8.5, cmake 3.26, flex 2.6, git; system Python 3.6 (too old: conda used instead) |
| Nodes | one partition `gpu` (default), max 14 days per job: compute1 (128 cores, 378 GB, 1× V100), compute3 + compute4 (128 cores, 122 GB, 1× T4 each); usually busy, queue waits of about an hour or more |
| Modules | only `cmake/3.24.2`, `cuda/12.6` (no OpenFOAM, no MPI module) → OpenFOAM through Apptainer 1.3.3 (on the PATH) |
| Storage | home `/hdd3/smme/<user>`, quota 20 GB (hard limit 22 GB) |
| Internet | **login node only** (slow); **compute nodes have none** (`Could not resolve host`) → downloads on the login node, compiling and running on compute nodes |
| Getting files there | `git clone` of this full repo (≈ 630 MB) is too slow: copy small tar kits with WinSCP instead |

## Cluster rules (login banner) and how these scripts follow them

| Rule | What the scripts do |
|---|---|
| No jobs on the head (login) node — they are killed | The login node only downloads and unpacks (`01_setup_login.sh`, at lowest priority `nice 19`); compiling, testing and all runs are SLURM jobs. `00_check.sh` and `usage.sh` are light reads |
| **20 GB storage per user** | Software ≈ 4–5 GB; download caches deleted; `01` stops if home is already above 12 GB; runs keep only the last 8 time folders (`KEEP_WRITES`) and delete `processor*` copies after reconstructing (`KEEP_RUN=1` keeps them); `bash hpc/usage.sh` shows what uses space |
| Accounts inactive for 1 month are deleted | Log in at least every 2–3 weeks |
| Users back up their own data | Copy `out/` folders off the cluster after every run (WinSCP, or commit them to this repo) |
| Test submission scripts first | Always run the short test (`LEVEL=coarse NCYC=0.2`) before a long job |

## Files

| File | What it does | Where it runs |
|---|---|---|
| `00_check.sh` | Prints the OS, modules, container tools, storage and limits, internet access, nodes and GPUs | login node (light) |
| `01_setup_login.sh` | **Step 1**: downloads and unpacks Miniforge + conda env `fyp` (Python 3.12, numpy, scipy, matplotlib, pandas, pillow, gmsh + Python API), Julia (latest stable) + `@fyp` env (WaterLily 1.8.x, Plots, StaticArrays, not compiled), and the OpenFOAM v2412 runtime container `opencfd/openfoam-run:2412` as a folder `~/opt/openfoam-2412`; adds a block to `~/.bashrc` | login node (has internet) |
| `02_setup_compute.sbatch` | **Step 2**: compiles the Julia packages and tests Python + gmsh, Julia + WaterLily, OpenFOAM, and the project Python inside the container | `sbatch` (no internet needed) |
| `of.sh` | Runs a command with OpenFOAM available (natively, or inside the container) | inside jobs |
| `waterlily_run.sbatch` | One **FYP** WaterLily script (`SCRIPT=20_shapes.jl`, `QUICK=1` for the quick test) with 16 CPU threads, 8 GB; writes `runs/` where you submit from, as on the PC | `sbatch` from `~/FYP/waterlily` |
| `bench_waterlily.jl` | Speed test: real FYP grid (2.0 M cells), 3 foil periods; run with different `--cpus-per-task` to pick the core count | via `waterlily_run.sbatch` |
| `fyp_staging/20_shapes.jl` | FYP script 20 with the one-case-per-job option (`CASE_ONLY`, `MERGE_PARTS`); staged here until its cluster results are checked | copied to `~/FYP/waterlily/` |
| `run_case.sbatch` | One Kinsey & Dumas case (rigid moving mesh, 4 MPI ranks): build mesh, set up, solve, post-process | `sbatch` |
| `usage.sh` | How much of the 20 GB quota is used, and by which folders | login node (light) |

## Order of steps

```bash
cd ~/Cfd_project-
bash hpc/00_check.sh 2>&1 | tee ~/hpc_check.txt          # 0. look at the cluster
bash hpc/01_setup_login.sh 2>&1 | tee ~/setup_login.log   # 1. downloads (login node), safe to re-run
sbatch hpc/02_setup_compute.sbatch                        # 2. compile + test (compute node) -> setup2_<jobid>.log
source ~/.bashrc
KD_CASE=I LEVEL=coarse RFAR=20 NCYC=0.2 sbatch --time=00:30:00 hpc/run_case.sbatch   # 3. short test run
KD_CASE=I LEVEL=medium RFAR=80 NCYC=10 sbatch hpc/run_case.sbatch                    # 4. real run
squeue -u $USER        # watch;  results appear in out/case<..>/
```

**The FYP itself:** the WaterLily code (`Fyp_files_data/03_waterlily/code`) is copied to `~/FYP/waterlily/` (same layout as the PC folder `FYP\waterlily\`, plus `runs/phase_lock/` from script 18 so scripts 20–21 can pick the best/worst timing) as a small tar via WinSCP, then:

```bash
cd ~/FYP/waterlily
SCRIPT=20_shapes.jl QUICK=1 sbatch --time=01:00:00 ~/Cfd_project-/hpc/waterlily_run.sbatch   # quick test
SCRIPT=20_shapes.jl sbatch ~/Cfd_project-/hpc/waterlily_run.sbatch                            # full study
```
**One case per job** (speed test 9 Dec: 16 cores = 7.6 min per period, 32 cores = 6.2, PC = 3.9 → the cluster wins by running cases side by side, not by speed per run). `fyp_staging/20_shapes.jl` (staged here, copied to `~/FYP/waterlily/`; goes to the FYP repo once its results check out) accepts `CASE_ONLY = k` (run case k only, saved in `runs/shapes/parts/<case>/`) and `MERGE_PARTS = true` (merge the parts, then table + figure as before); without them it behaves exactly as before:

```bash
cd ~/FYP/waterlily
SCRIPT=20_shapes.jl sbatch --array=1-9 --time=06:00:00 --output=wl_%A_%a.log ~/Cfd_project-/hpc/waterlily_run.sbatch      # 9 cases in parallel
SCRIPT=20_shapes.jl MERGE=true sbatch --dependency=afterok:<array job id> --cpus-per-task=2 --time=00:30:00 ~/Cfd_project-/hpc/waterlily_run.sbatch
```
Results land in `~/FYP/waterlily/runs/<study>/` exactly as on the PC; copy them back and archive them in the FYP repo as usual.

**Workflow rule:** this course repository is the staging area. New cluster scripts and trial results are built and tested here first; only when they have run on the cluster and the results are satisfactory are the final files copied into the FYP repository (`zain4366/Fyp_files_data`), with its README and folder structure updated.

Status: steps 0 done; first combined setup job (23267) showed compute nodes have no internet → setup split into steps 1 (login) and 2 (compute).
