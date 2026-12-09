#!/bin/bash
# Install, in your home directory (no admin rights needed):
#   - Miniforge (conda) with a "fyp" environment: Python, numpy, scipy, matplotlib, pandas, pillow, gmsh (+ Python API)
#   - Julia (through juliaup) with a "@fyp" environment: WaterLily 1.8.x, Plots, StaticArrays
#   - ~/opt/pybin/python3, which the OpenFOAM scripts use for meshing and post-processing
# Cluster rules (login banner): no jobs on the head node, 20 GB storage per user. So:
#   - run this on a compute node:  srun -N1 -n1 -c 4 -t 01:30:00 bash hpc/01_setup_tools.sh 2>&1 | tee ~/setup_tools.log
#     (only if compute nodes have NO internet, run it on the login node with LOGIN_OK=1 in front: it then only downloads/unpacks)
#   - caches are deleted after each step; total footprint about 4-5 GB; it stops if your home is already above 12 GB
set -eo pipefail
OPT=$HOME/opt; mkdir -p "$OPT"
MF=$OPT/miniforge3; JU=$OPT/juliaup
retry() { for i in 1 2 3; do "$@" && return 0; echo "attempt $i failed: $*"; sleep 10; done; return 1; }
used_gb() { du -s --block-size=1G "$HOME" 2>/dev/null | cut -f1; }
if [ -z "$SLURM_JOB_ID" ] && [ "$LOGIN_OK" != 1 ]; then
  echo "Refusing to run on the login node (jobs there are killed). Use:"
  echo "  srun -N1 -n1 -c 4 -t 01:30:00 bash hpc/01_setup_tools.sh 2>&1 | tee ~/setup_tools.log"
  echo "or, only if compute nodes have no internet:  LOGIN_OK=1 bash hpc/01_setup_tools.sh"; exit 1
fi
[ "$(used_gb)" -lt 12 ] || { echo "Home already uses $(used_gb) GB of the 20 GB quota: free space first (bash hpc/usage.sh)"; exit 1; }

echo "== 1/4 Miniforge (conda) =="
if [ ! -x "$MF/bin/conda" ]; then
  retry curl -fsSL -o "$OPT/miniforge.sh" https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-Linux-x86_64.sh
  bash "$OPT/miniforge.sh" -b -p "$MF"; rm -f "$OPT/miniforge.sh"
fi
if [ ! -d "$MF/envs/fyp" ]; then
  retry "$MF/bin/conda" create -y -q -n fyp -c conda-forge python=3.12 numpy scipy matplotlib pandas pillow gmsh python-gmsh
fi
"$MF/bin/conda" clean -afy > /dev/null      # package cache would double the size
mkdir -p "$OPT/pybin"; ln -sf "$MF/envs/fyp/bin/python3" "$OPT/pybin/python3"
"$OPT/pybin/python3" -c "import numpy, scipy, matplotlib, gmsh; print('python OK  numpy', numpy.__version__, ' gmsh', gmsh.__version__)"

echo "== 2/4 Julia (juliaup) =="
if [ ! -x "$JU/bin/julia" ]; then
  retry bash -c "curl -fsSL https://install.julialang.org | sh -s -- --yes --path '$JU' --default-channel release"
fi
export PATH="$JU/bin:$PATH"; julia --version

echo "== 3/4 Julia packages (download only; compiled in step 4) =="
JULIA_PKG_PRECOMPILE_AUTO=0 retry julia --project=@fyp -e '
  using Pkg
  Pkg.add([PackageSpec(name="WaterLily", version="1.8"), PackageSpec(name="Plots"), PackageSpec(name="StaticArrays")])
  Pkg.status(); Pkg.gc()'
echo "home now uses $(used_gb) GB of 20 GB"

echo "== 4/4 settings in ~/.bashrc =="
if ! grep -q '# >>> fyp hpc >>>' ~/.bashrc 2>/dev/null; then cat >> ~/.bashrc <<'RC'
# >>> fyp hpc >>>
export PATH="$HOME/opt/juliaup/bin:$PATH"
export JULIA_PROJECT=@fyp        # `julia script.jl` uses the FYP packages
export GKSwstype=100             # Plots/GR: draw to files, no screen needed
alias fyp-python="$HOME/opt/pybin/python3"
# <<< fyp hpc <<<
RC
fi
echo
echo "Installed; home uses $(used_gb) GB of 20 GB. Now compile the Julia packages ON A COMPUTE NODE (about 5-15 min):"
echo "  srun -N1 -n1 -c 8 -t 01:00:00 $JU/bin/julia --project=@fyp -e 'using Pkg; Pkg.precompile(); using WaterLily, Plots; println(\"Julia OK\")'"
