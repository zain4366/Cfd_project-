#!/bin/bash
# Run a command with OpenFOAM v2412 available: natively if this machine has it, otherwise inside the container
# (unpacked folder ~/opt/openfoam-2412 from hpc/01_setup_login.sh, or a .sif file; override with OF_SIF=<path>).
#   hpc/of.sh bash scripts/build_rigid.sh medium run/rigid out/test 80
if [ -n "$WM_PROJECT_DIR" ] || [ -f /usr/lib/openfoam/openfoam2412/etc/bashrc ] || [ -f "$HOME/OpenFOAM/OpenFOAM-v2412/etc/bashrc" ]; then exec "$@"; fi
SIF=$OF_SIF
[ -z "$SIF" ] && for c in "$HOME/opt/openfoam-2412" "$HOME/opt/openfoam-2412.sif"; do [ -e "$c" ] && { SIF=$c; break; }; done
CT=$(command -v apptainer || command -v singularity || true)
[ -n "$CT" ] && [ -n "$SIF" ] || { echo "No OpenFOAM found: run hpc/01_setup_login.sh first" >&2; exit 1; }
exec "$CT" exec "$SIF" "$@"
