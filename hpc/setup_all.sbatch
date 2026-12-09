#!/bin/bash
# Whole software setup as ONE batch job on a compute node (the login node must not run jobs):
# internet test -> Python/gmsh + Julia/WaterLily (hpc/01) -> Julia precompile -> OpenFOAM v2412 container (hpc/02).
#   cd ~/Cfd_project- && sbatch hpc/setup_all.sbatch        then watch:  squeue -u $USER   and   tail -f setup_<jobid>.log
# Small request (4 cores, 8 GB) so it fits on a partly busy node. Safe to resubmit: finished parts are skipped.
#SBATCH --job-name=fyp_setup
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=04:00:00
#SBATCH --output=setup_%j.log
set -eo pipefail
cd "${SLURM_SUBMIT_DIR:-$HOME/Cfd_project-}"
echo "node $(hostname)   start $(date)"
echo "== internet test from this compute node =="
if ! curl -sS -o /dev/null -m 60 -w 'github %{http_code}  %{speed_download} B/s\n' https://github.com/conda-forge/miniforge/releases; then
  echo "NO INTERNET ON COMPUTE NODES -> tell Claude; the setup will then be done in download-only steps on the login node."; exit 2
fi
bash hpc/01_setup_tools.sh
echo "== Julia precompile =="
"$HOME/opt/juliaup/bin/julia" --project=@fyp -t 4 -e 'using Pkg; Pkg.precompile(); using WaterLily, Plots, StaticArrays; println("Julia OK, WaterLily ", pkgversion(WaterLily))'
echo "== OpenFOAM =="
bash hpc/02_get_openfoam.sh
echo "== space used =="; bash hpc/usage.sh | head -8
echo "SETUP FINISHED $(date)"
