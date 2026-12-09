#!/bin/bash
# Run one FYP WaterLily script (from Fyp_files_data/03_waterlily/code) on a compute node, with many CPU threads.
# The scripts write to runs/<study>/ relative to the folder you submit from, exactly as on the PC.
#   cd ~/FYP/waterlily && SCRIPT=20_shapes.jl sbatch ~/Cfd_project-/hpc/waterlily_run.sbatch
#   quick test (coarse grid, ~10-20 min): add QUICK=1 and --time=01:00:00
#   more/less cores:  sbatch --cpus-per-task=32 ...   (Julia uses all cores the job gets; speed test: 16 is the sweet spot)
#   one case per job (scripts that support CASE_ONLY, e.g. 20_shapes.jl): a job array, each task runs case <task id>
#       SCRIPT=20_shapes.jl sbatch --array=1-9 --time=06:00:00 ~/Cfd_project-/hpc/waterlily_run.sbatch
#   then the merge (table + figure) after all tasks succeeded:
#       SCRIPT=20_shapes.jl MERGE=true sbatch --dependency=afterok:<array job id> --cpus-per-task=2 --time=00:30:00 ~/Cfd_project-/hpc/waterlily_run.sbatch
#SBATCH --job-name=wl
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=16
#SBATCH --mem=8G
#SBATCH --time=24:00:00
#SBATCH --output=wl_%j.log
set -eo pipefail
cd "${SLURM_SUBMIT_DIR:-$PWD}"
export PATH="$HOME/opt/bin:$PATH" JULIA_PROJECT=@fyp JULIA_PKG_OFFLINE=true GKSwstype=100
[ -n "$SCRIPT" ] && [ -f "$SCRIPT" ] || { echo "Set SCRIPT=<file>.jl (in $(pwd)); got '$SCRIPT'"; exit 1; }
NT=${SLURM_CPUS_PER_TASK:-4}
Q=$([ "$QUICK" = 1 ] && echo true || echo false)
CO=${CASE_ONLY:-${SLURM_ARRAY_TASK_ID:-0}}                 # 0 = all cases (normal run)
MP=$([ "$MERGE" = true ] && echo true || echo false)
echo "script $SCRIPT   quick test $Q   case $CO (0 = all)   merge $MP   threads $NT   node $(hostname)   start $(date)"
echo "home uses $(du -s --block-size=1G "$HOME" | cut -f1) GB of 20 GB"
julia --startup-file=no -t "$NT" -e "QUICK_TEST = $Q; CASE_ONLY = $CO; MERGE_PARTS = $MP; include(\"$SCRIPT\")"
echo "finished $(date);  home uses $(du -s --block-size=1G "$HOME" | cut -f1) GB of 20 GB"
echo "Copy the new runs/ folders off the cluster (WinSCP) - users must keep their own backups."
