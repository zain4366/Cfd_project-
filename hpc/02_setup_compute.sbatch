#!/bin/bash
# STEP 2 of 2 - on a compute node (no internet needed): compile the Julia packages and test every tool.
# Needs step 1 (hpc/01_setup_login.sh on the login node) first.
#   cd ~/Cfd_project- && sbatch hpc/02_setup_compute.sbatch      ->  log: setup2_<jobid>.log
#SBATCH --job-name=fyp_setup2
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=01:00:00
#SBATCH --output=setup2_%j.log
set -eo pipefail
cd "${SLURM_SUBMIT_DIR:-$HOME/Cfd_project-}"
export PATH="$HOME/opt/bin:$PATH" JULIA_PKG_OFFLINE=true GKSwstype=100
echo "node $(hostname)   start $(date)"
[ -x "$HOME/opt/bin/julia" ] && [ -d "$HOME/opt/openfoam-2412/usr/lib/openfoam" ] || { echo "Step 1 is not finished (julia or OpenFOAM missing): run bash hpc/01_setup_login.sh on the login node first"; exit 1; }
echo "== Python + gmsh =="
"$HOME/opt/pybin/python3" -c "import numpy, scipy, matplotlib, pandas, gmsh; gmsh.initialize(); gmsh.finalize(); print('Python OK  numpy', numpy.__version__, ' gmsh', gmsh.__version__)"
echo "== Julia: compile packages (5-15 min) =="
julia --project=@fyp --startup-file=no -t 4 -e 'using Pkg; Pkg.precompile(); using WaterLily, Plots, StaticArrays; println("Julia ", VERSION, " OK, WaterLily ", pkgversion(WaterLily))'
echo "== OpenFOAM (container) =="
hpc/of.sh bash -c 'source /usr/lib/openfoam/openfoam2412/etc/bashrc; echo "OpenFOAM $WM_PROJECT_VERSION"; which pimpleFoam gmshToFoam foamDictionary decomposePar reconstructPar mpirun'
echo "== the project Python (with gmsh) as seen inside the container =="
hpc/of.sh bash -c 'source scripts/openfoam_env.sh; which python3; python3 -c "import gmsh, numpy; print(\"gmsh inside container OK\")"'
echo "== space =="; bash hpc/usage.sh || true
echo "STEP 2 FINISHED $(date)"
