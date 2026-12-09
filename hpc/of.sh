#!/bin/bash
# Run a command with OpenFOAM available: natively (module or own build) if present, otherwise inside the container.
#   hpc/of.sh bash scripts/build_rigid.sh medium run/rigid out/test 80
SIF=${OF_SIF:-$HOME/opt/openfoam-2412.sif}
if [ -n "$WM_PROJECT_DIR" ] || [ -f /usr/lib/openfoam/openfoam2412/etc/bashrc ] || [ -f "$HOME/OpenFOAM/OpenFOAM-v2412/etc/bashrc" ]; then exec "$@"; fi
type module >/dev/null 2>&1 || source /etc/profile.d/lmod.sh 2>/dev/null || source /etc/profile 2>/dev/null
for m in apptainer singularity; do module load $m >/dev/null 2>&1 && break; done
CT=$(command -v apptainer || command -v singularity || true)
[ -n "$CT" ] && [ -f "$SIF" ] || { echo "No OpenFOAM: run hpc/02_get_openfoam.sh first" >&2; exit 1; }
exec "$CT" exec "$SIF" "$@"
