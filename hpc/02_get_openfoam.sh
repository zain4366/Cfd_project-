#!/bin/bash
# Get OpenFOAM v2412 without admin rights, in this order:
#   1. a cluster module, if the admins installed one     -> nothing to download
#   2. the official OpenCFD runtime container (opencfd/openfoam-run:2412, ~240 MB download: all solvers and utilities,
#      no compilers; OF_IMAGE=docker://opencfd/openfoam-default:2412 for the bigger one) with Apptainer -> ~/opt/openfoam-2412.sif
#   3. neither -> prints how to build from source (hpc/build_openfoam.sbatch)
# Converting the image takes a few CPU-minutes, so run it on a compute node if those have internet:
#   srun -N1 -n1 -c 4 -t 01:00:00 bash hpc/02_get_openfoam.sh
# and on the login node (LOGIN_OK=1 bash hpc/02_get_openfoam.sh) only if compute nodes are offline (hpc/00_check.sh shows which).
# The image takes about 1 GB of the 20 GB quota.
set -eo pipefail
type module >/dev/null 2>&1 || source /etc/profile.d/lmod.sh 2>/dev/null || source /etc/profile 2>/dev/null
OPT=$HOME/opt; mkdir -p "$OPT"; SIF=$OPT/openfoam-2412.sif

if module -t avail 2>&1 | grep -qi openfoam; then
  echo "The cluster has an OpenFOAM module:"; module -t avail 2>&1 | grep -i openfoam
  echo "Use it with 'module load <name>' in job scripts (set OF_MODULE=<name> for hpc/run_case.sbatch)."; exit 0
fi

for m in apptainer singularity; do module load $m >/dev/null 2>&1 && break; done
CT=$(command -v apptainer || command -v singularity || true)
if [ -n "$CT" ]; then
  export APPTAINER_CACHEDIR=$OPT/.container_cache SINGULARITY_CACHEDIR=$OPT/.container_cache APPTAINER_TMPDIR=${TMPDIR:-/tmp}
  [ -z "$SLURM_JOB_ID" ] && [ "$LOGIN_OK" != 1 ] && { echo "Run through srun (no jobs on the login node); LOGIN_OK=1 only if compute nodes have no internet"; exit 1; }
  [ -f "$SIF" ] || "$CT" pull "$SIF" "${OF_IMAGE:-docker://opencfd/openfoam-run:2412}"
  rm -rf "$OPT/.container_cache"           # 20 GB quota: the layer cache is not needed once the .sif exists
  du -sh "$SIF"
  "$CT" exec "$SIF" bash -c 'source /usr/lib/openfoam/openfoam2412/etc/bashrc; echo "OpenFOAM $WM_PROJECT_VERSION"; which pimpleFoam gmshToFoam foamDictionary decomposePar reconstructPar mpirun'
  echo "Container ready: $SIF  (hpc/of.sh runs commands inside it)"; exit 0
fi

cat <<'MSG'
No OpenFOAM module and no Apptainer/Singularity on this cluster.
Options:
  a) Ask the admins (asa@sines.nust.edu.pk) to install OpenFOAM v2412 as a module, or to enable Apptainer.
  b) Build it yourself in your home directory (2-4 h on one node):
       cd ~ && mkdir -p OpenFOAM && cd OpenFOAM
       curl -fLO https://dl.openfoam.com/source/v2412/OpenFOAM-v2412.tgz
       curl -fLO https://dl.openfoam.com/source/v2412/ThirdParty-v2412.tgz
       sbatch ~/Cfd_project-/hpc/build_openfoam.sbatch
MSG
exit 1
