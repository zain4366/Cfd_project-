#!/bin/bash
# Fallback only (no module, no container): build OpenFOAM v2412 from source in ~/OpenFOAM on one compute node.
# First download the two .tgz files into ~/OpenFOAM (see hpc/02_get_openfoam.sh), then:  sbatch hpc/build_openfoam.sbatch
#SBATCH --job-name=build_of
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=16
#SBATCH --time=08:00:00
#SBATCH --mem=32G
#SBATCH --output=build_of_%j.log
set -eo pipefail
type module >/dev/null 2>&1 || source /etc/profile.d/lmod.sh 2>/dev/null || source /etc/profile 2>/dev/null
module load gcc 2>/dev/null || true; module load openmpi 2>/dev/null || module load openmpi4 2>/dev/null || true; module load cmake 2>/dev/null || true
# flex and zlib headers are often missing on compute nodes: take them from a small conda environment
MF=$HOME/opt/miniforge3
if ! command -v flex >/dev/null; then
  [ -d "$MF/envs/ofbuild" ] || "$MF/bin/conda" create -y -q -n ofbuild -c conda-forge flex zlib cmake
  export PATH="$MF/envs/ofbuild/bin:$PATH" CPATH="$MF/envs/ofbuild/include" LIBRARY_PATH="$MF/envs/ofbuild/lib"
fi
gcc --version | head -1; mpicc --version 2>/dev/null | head -1 || echo "WARNING: no MPI compiler found (module load openmpi)"
cd "$HOME/OpenFOAM"
[ -d OpenFOAM-v2412 ] || tar xzf OpenFOAM-v2412.tgz
[ -d ThirdParty-v2412 ] || tar xzf ThirdParty-v2412.tgz
set +eu; source OpenFOAM-v2412/etc/bashrc WM_MPLIB=SYSTEMOPENMPI; set -eo pipefail
foamSystemCheck
cd "$WM_PROJECT_DIR" && ./Allwmake -j "$SLURM_CPUS_PER_TASK" -s -q -l
foamInstallationTest || true
which pimpleFoam gmshToFoam && echo "BUILD OK"
