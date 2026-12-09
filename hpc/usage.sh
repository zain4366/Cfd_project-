#!/bin/bash
# How much of the 20 GB quota is used, and by what (light: safe on the login node).
#   bash hpc/usage.sh
echo "Home: $HOME"; du -sh "$HOME" 2>/dev/null | awk '{print "total used: "$1" of 20G"}'
echo "Largest folders:"; du -h --max-depth=2 "$HOME" 2>/dev/null | sort -rh | head -15
echo
echo "Free space tips: rm -rf ~/Cfd_project-/run/<old run>/processor*   |   ~/opt/miniforge3/bin/conda clean -afy   |   julia -e 'using Pkg; Pkg.gc()'"
