#!/bin/bash
# One Kinsey & Dumas case with the rigid moving mesh, on one compute node (4 MPI ranks, as in the project).
#   KD_CASE=I LEVEL=medium RFAR=80 NCYC=10 sbatch hpc/run_case.sbatch            (from the repo folder)
#   quick test:  KD_CASE=I LEVEL=coarse RFAR=20 NCYC=0.2 sbatch --time=00:30:00 hpc/run_case.sbatch
#SBATCH --job-name=kd_case
#SBATCH --nodes=1
#SBATCH --ntasks=4
#SBATCH --time=24:00:00
#SBATCH --mem=8G
#SBATCH --output=kd_%x_%j.log
set -eo pipefail
cd "${SLURM_SUBMIT_DIR:-$PWD}"
export KD_CASE=${KD_CASE:-I} LEVEL=${LEVEL:-medium} RFAR=${RFAR:-80} NCYC=${NCYC:-10} SPC=${SPC:-2000}
export LAPL=${LAPL:-"limited corrected 0.33"}
if [ -n "$OF_MODULE" ]; then type module >/dev/null 2>&1 || source /etc/profile.d/lmod.sh; module load "$OF_MODULE"; fi
NAME=case${KD_CASE}_${LEVEL}_R${RFAR}_${SLURM_JOB_ID:-local}
RUN=run/$NAME; OUT=out/$NAME; mkdir -p "$OUT"
left_min() {   # minutes left in this SLURM job (squeue %L: [days-]hh:mm:ss or mm:ss)
  local t d=0 a b c; t=$(squeue -h -j "$SLURM_JOB_ID" -o %L 2>/dev/null) || { echo 80; return; }
  [[ $t == *-* ]] && { d=${t%%-*}; t=${t#*-}; }
  IFS=: read -r a b c <<< "$t"
  if [ -n "$c" ]; then echo $(( d*1440 + 10#$a*60 + 10#$b )); else echo $(( 10#${a:-0} )); fi; }
MIN=$( [ -n "$SLURM_JOB_ID" ] && left_min || echo 80 )
LIMIT=$(( MIN > 40 ? MIN - 20 : MIN / 2 ))   # stop the solver cleanly before the job's time runs out
echo "case $KD_CASE  level $LEVEL  R=${RFAR}c  cycles $NCYC  solver limit ${LIMIT} min  on $(hostname)"
hpc/of.sh bash scripts/build_rigid.sh "$LEVEL" "$RUN" "$OUT" "$RFAR"   > "$OUT/step_build.log" 2>&1
hpc/of.sh bash scripts/setup_rigid.sh "$RUN" "$NCYC" "$SPC"           > "$OUT/step_setup.log" 2>&1
# 20 GB quota: keep only the last KEEP_WRITES time folders while running (writes are every T/4; force history is not affected)
hpc/of.sh bash -c "cd '$RUN' && source '$PWD/scripts/openfoam_env.sh' && foamDictionary system/controlDict -entry purgeWrite -set ${KEEP_WRITES:-8}" > /dev/null
hpc/of.sh bash scripts/run_solver.sh  "$RUN" "$OUT" "$LIMIT" none     2>&1 | tee "$OUT/step_run.log"
hpc/of.sh bash scripts/finish_run.sh  "$RUN" "$OUT"                   > "$OUT/step_finish.log" 2>&1 || true
# free space: the per-processor copies are no longer needed after reconstructPar (KEEP_RUN=1 keeps everything)
[ "$KEEP_RUN" = 1 ] || rm -rf "$RUN"/processor*
du -sh "$RUN" "$OUT" 2>/dev/null; echo "home uses $(du -s --block-size=1G "$HOME" | cut -f1) GB of 20 GB"
echo "finished: results in $OUT  (copy them off the cluster: users are responsible for backups)"
