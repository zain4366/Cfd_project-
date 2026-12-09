#!/bin/bash
# STEP 1 of 2 - run on the LOGIN node (compute nodes have no internet). Downloads and unpacks only, at the lowest
# CPU priority (nice 19); all compiling and testing is done by step 2 on a compute node.
#   cd ~/Cfd_project- && bash hpc/01_setup_login.sh 2>&1 | tee ~/setup_login.log
# Installs into ~/opt (about 4-5 GB of the 20 GB quota):
#   Miniforge + conda env "fyp": Python 3.12, numpy, scipy, matplotlib, pandas, pillow, gmsh + python-gmsh  -> ~/opt/pybin/python3
#   Julia (latest stable, official tarball) + env @fyp: WaterLily 1.8.x, Plots, StaticArrays (downloaded, not compiled) -> ~/opt/bin/julia
#   OpenFOAM v2412: official runtime container opencfd/openfoam-run:2412 unpacked as a folder -> ~/opt/openfoam-2412/
# Safe to re-run: finished parts are skipped. If a part is killed or the network drops, just run it again.
set -eo pipefail
[ -n "$SLURM_JOB_ID" ] && { echo "Run this on the login node: compute nodes have no internet."; exit 1; }
renice -n 19 $$ >/dev/null 2>&1 || true
OPT=$HOME/opt; MF=$OPT/miniforge3; SB=$OPT/openfoam-2412
mkdir -p "$OPT/bin" "$OPT/pybin"
retry() { for i in 1 2 3; do "$@" && return 0; echo "attempt $i failed: $*"; sleep 15; done; return 1; }
used_gb() { du -s --block-size=1G "$HOME" 2>/dev/null | cut -f1; }
step() { printf '\n== %s ==   (%s, home uses %s GB of 20)\n' "$1" "$(date +%H:%M)" "$(used_gb)"; }
[ "$(used_gb)" -lt 12 ] || { echo "Home already uses $(used_gb) GB of the 20 GB quota: free space first (bash hpc/usage.sh)"; exit 1; }

step "1/4 Miniforge (conda)"
if [ ! -x "$MF/bin/conda" ]; then
  retry curl -fL --retry 3 -o "$OPT/miniforge.sh" https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-Linux-x86_64.sh
  bash "$OPT/miniforge.sh" -b -p "$MF"; rm -f "$OPT/miniforge.sh"
else echo "already installed"; fi

step "2/4 Python environment 'fyp' (numpy, scipy, matplotlib, pandas, pillow, gmsh)"
if [ ! -x "$MF/envs/fyp/bin/python3" ]; then
  retry "$MF/bin/conda" create -y -q -n fyp -c conda-forge python=3.12 numpy scipy matplotlib pandas pillow gmsh python-gmsh
  "$MF/bin/conda" clean -afy > /dev/null
else echo "already installed"; fi
ln -sf "$MF/envs/fyp/bin/python3" "$OPT/pybin/python3"

step "3/4 Julia + packages (download only; compiled in step 2)"
if [ ! -x "$OPT/bin/julia" ]; then
  # reuse a tarball left by an earlier, interrupted run if it is complete
  if [ -f "$OPT/julia.tar.gz" ] && gzip -t "$OPT/julia.tar.gz" 2>/dev/null; then echo "using the already downloaded $OPT/julia.tar.gz"
  else
    url=$(retry curl -fsSL https://julialang-s3.julialang.org/bin/versions.json | python3 -c '
import json, sys
d = json.load(sys.stdin)
def key(v):
    try: return tuple(int(x) for x in v.split("."))
    except ValueError: return (0,)
for v in sorted((v for v, e in d.items() if e.get("stable")), key=key, reverse=True):
    for f in d[v]["files"]:
        if f.get("triplet") == "x86_64-linux-gnu" and f.get("kind") == "archive" and f.get("extension") == "tar.gz":
            print(f["url"]); sys.exit()')
    echo "downloading $url"
    retry curl -fL --retry 3 -o "$OPT/julia.tar.gz" "$url"
  fi
  mkdir -p "$OPT/julia_tmp" && tar xzf "$OPT/julia.tar.gz" -C "$OPT/julia_tmp"
  jdir=$(ls "$OPT/julia_tmp")                       # e.g. julia-1.13.4 (no `tar | head`: that breaks under pipefail)
  [ -n "$jdir" ] || { echo "the Julia tarball was empty: delete $OPT/julia.tar.gz and run again"; exit 1; }
  [ -e "$OPT/$jdir" ] || mv "$OPT/julia_tmp/$jdir" "$OPT/"
  rm -rf "$OPT/julia_tmp"; rm -f "$OPT/julia.tar.gz"
  ln -sf "$OPT/$jdir/bin/julia" "$OPT/bin/julia"
fi
"$OPT/bin/julia" --version
JULIA_PKG_PRECOMPILE_AUTO=0 retry "$OPT/bin/julia" --project=@fyp --startup-file=no -e '
  using Pkg
  Pkg.add([PackageSpec(name="WaterLily", version="1.8"), PackageSpec(name="Plots"), PackageSpec(name="StaticArrays")])
  Pkg.status(); Pkg.gc()'

step "4/4 OpenFOAM v2412 container (unpacked folder)"
if [ ! -d "$SB/usr/lib/openfoam" ]; then
  export APPTAINER_CACHEDIR=$OPT/.container_cache
  rm -rf "$SB"
  retry apptainer build --sandbox "$SB" "${OF_IMAGE:-docker://opencfd/openfoam-run:2412}"
  rm -rf "$OPT/.container_cache"
else echo "already installed"; fi
find "$SB/usr/lib/openfoam" -maxdepth 3 -name bashrc -path "*etc*"

step "settings in ~/.bashrc"
if ! grep -q '# >>> fyp hpc >>>' ~/.bashrc 2>/dev/null; then cat >> ~/.bashrc <<'RC'
# >>> fyp hpc >>>
export PATH="$HOME/opt/bin:$PATH"
export JULIA_PROJECT=@fyp        # `julia script.jl` uses the FYP packages
export GKSwstype=100             # Plots/GR: draw to files, no screen needed
alias fyp-python="$HOME/opt/pybin/python3"
# <<< fyp hpc <<<
RC
fi
step "STEP 1 FINISHED"
echo "Next (compute node, no internet needed):  sbatch hpc/02_setup_compute.sbatch"
