# Running this project on the NUST SINES HPC cluster

The cluster is an OpenHPC machine with SLURM: one login node (`master`) and four compute nodes (`compute1`–`compute4`).
**Nothing heavy may run on `master`** (it is killed automatically), so every solver run, compilation or long job goes through SLURM.
Everything below installs into your home directory; no admin rights are needed.

**Cluster rules (login banner) and how these scripts follow them**

| Rule | What the scripts do |
|---|---|
| No jobs on the head (login) node — they are killed | Installs and runs go through `srun`/`sbatch`; `01` and `02` refuse to run on the login node unless `LOGIN_OK=1` (only when compute nodes have no internet, and then they only download/unpack). `00_check.sh` and `usage.sh` are light reads |
| **20 GB storage per user** (exceeding it breaks jobs) | Software ≈ 5–6 GB (conda env ≈ 2 GB, Julia + packages ≈ 2 GB, OpenFOAM image ≈ 1 GB); caches deleted after install; `01` stops if home is already above 12 GB; runs keep only the last 8 time folders (`KEEP_WRITES`) and delete `processor*` copies after reconstructing (`KEEP_RUN=1` keeps them); `bash hpc/usage.sh` shows what uses space |
| Accounts inactive for 1 month are deleted | Log in at least every 2–3 weeks |
| Users back up their own data | Copy `out/` folders off the cluster after every run (WinSCP, or commit them to this repo) |
| Test submission scripts first | Always run the short test (`LEVEL=coarse NCYC=0.2`) before a long job |

| File | What it does | Where it runs |
|---|---|---|
| `00_check.sh` | Prints the OS, modules, container tools, internet access, nodes and GPUs | login node (light) |
| `01_setup_tools.sh` | Miniforge + `fyp` conda env (Python, numpy, scipy, matplotlib, pandas, pillow, gmsh); Julia via juliaup + `@fyp` env (WaterLily 1.8.x, Plots, StaticArrays); `~/.bashrc` settings | login node (downloads); Julia compile step via `srun` |
| `02_get_openfoam.sh` | OpenFOAM v2412: cluster module if there is one, else the official `opencfd/openfoam-default:2412` container (Apptainer/Singularity) | compute node via `srun` (login node only if compute nodes have no internet) |
| `build_openfoam.sbatch` | Fallback: build OpenFOAM v2412 from source in `~/OpenFOAM` | `sbatch` |
| `of.sh` | Runs a command with OpenFOAM available (natively, or inside the container) | inside jobs |
| `usage.sh` | How much of the 20 GB quota is used, and by which folders | login node (light) |
| `setup_all.sbatch` | Steps 01 + Julia precompile + 02 as one batch job (recommended: the login node must not run jobs) | `sbatch` |
| `run_case.sbatch` | One Kinsey & Dumas case (rigid moving mesh, 4 MPI ranks): build mesh, set up, solve, post-process | `sbatch` |

## What the cluster has (from `00_check.sh`, 9 Dec 2026)

| Item | Value |
|---|---|
| OS | Rocky Linux 8.10 (glibc 2.28), gcc 8.5, cmake 3.26, flex 2.6, git, system Python 3.6 (too old: conda used instead) |
| Nodes | one partition `gpu` (default), max 14 days per job: compute1 (128 cores, 378 GB, 1× V100), compute3 + compute4 (128 cores, 122 GB, 1× T4 each); they were busy (alloc/mix) |
| Modules | only `cmake/3.24.2`, `cuda/12.6` (no OpenFOAM, no MPI module) → OpenFOAM through Apptainer 1.3.3 (on the PATH) |
| Storage | home `/hdd3/smme/<user>`, quota 20 GB (hard limit 22 GB) |
| Internet (login node) | GitHub, Julia, conda, Docker Hub, dl.openfoam.com reachable, but slow; compute nodes not tested yet (queue was full) |

## Order of steps

```bash
# 0. log in (on H-12 campus network or NUST VPN), then get this repository
git clone https://github.com/zain4366/Cfd_project-.git ~/Cfd_project- && cd ~/Cfd_project-

# 1. look at the cluster
bash hpc/00_check.sh 2>&1 | tee ~/hpc_check.txt

# 2+3. everything (Python + gmsh, Julia + WaterLily, OpenFOAM container) as one batch job on a compute node
sbatch hpc/setup_all.sbatch          # then: squeue -u $USER ; tail -f setup_<jobid>.log ; source ~/.bashrc when done

# 4. 10-minute test run, then a real one
KD_CASE=I LEVEL=coarse RFAR=20 NCYC=0.2 sbatch --time=00:30:00 hpc/run_case.sbatch
KD_CASE=I LEVEL=medium RFAR=80 NCYC=10 sbatch hpc/run_case.sbatch
squeue -u $USER        # watch;  results appear in out/case<..>/
```

The FYP WaterLily scripts live in the private repository `zain4366/Fyp_files_data`
(`git clone --depth 1 https://github.com/zain4366/Fyp_files_data.git ~/Fyp_files_data`, password = a GitHub personal access token).
Run them as batch jobs, e.g. `srun -N1 -c 16 -t 08:00:00 julia -t 16 16_gap_sweep.jl` from `03_waterlily/code`.

Status: written for this cluster from its user manual and not yet run there; `00_check.sh` output decides which OpenFOAM route applies.

**Workflow rule:** this course repository is the staging area. New cluster scripts and trial results are built and tested here first; only when they have run on the cluster and the results are satisfactory are the final files copied into the FYP repository (`zain4366/Fyp_files_data`), with its README and folder structure updated.
