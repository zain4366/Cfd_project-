#!/bin/bash
# Look at the NUST SINES cluster before installing anything. Light: only prints information, safe on the login node.
#   bash hpc/00_check.sh 2>&1 | tee ~/hpc_check.txt
type module >/dev/null 2>&1 || source /etc/profile.d/lmod.sh 2>/dev/null || source /etc/profile 2>/dev/null
line() { printf '\n== %s ==\n' "$1"; }
line "Operating system";      grep -E '^(NAME|VERSION)=' /etc/os-release 2>/dev/null; ldd --version 2>&1 | head -1
line "Login node";            echo "cores: $(nproc)"; free -g | head -2
line "Home directory space";  df -h "$HOME" | tail -1; quota -s 2>/dev/null | tail -2
line "Storage: your home and any scratch/data areas"; ls -ld "$HOME" /scratch* /data* /work* /home/scratch* 2>/dev/null; du -sh "$HOME" 2>/dev/null
line "Limits set on your account (SLURM)"; sacctmgr -n show assoc user=$USER format=Account,Partition,MaxJobs,MaxSubmit,MaxWall,MaxTRES%40,GrpTRES%40 2>&1 | head -5
line "Memory limits per partition";   scontrol show partition 2>&1 | grep -E "PartitionName|MaxMemPer|DefMemPer|MaxTime|DefaultTime|MaxNodes|TRES=" | head -20
line "Limits on the login node";      ulimit -a 2>&1 | grep -E "memory|processes|file size|cpu time"
line "SLURM partitions";      sinfo -o "%P %a %l %D %c %m %G" 2>&1 | head -10
line "Compute nodes";         sinfo -N -o "%N %P %c %m %G %t" 2>&1 | head -10
line "Relevant modules";      module -t avail 2>&1 | grep -iE 'openfoam|gcc|openmpi|mpich|cmake|apptainer|singularity|julia|python|conda|cuda|flex' | sort -u
line "Container tools";       for t in apptainer singularity; do command -v $t >/dev/null && echo "$t: $($t --version 2>&1)"; done; echo "(nothing above = no container tool loaded; check 'Relevant modules')"
line "Build tools";           for t in git curl wget gcc g++ make cmake flex python3; do printf '%-8s ' $t; command -v $t >/dev/null && ($t --version 2>&1 | head -1) || echo MISSING; done
line "Internet from the login node (HTTP code; 000 = blocked)"
for u in https://github.com https://install.julialang.org https://pkg.julialang.org https://conda.anaconda.org https://registry-1.docker.io https://dl.openfoam.com; do
  r=$(curl -sS -o /dev/null -m 30 -w '%{http_code} %{time_total}s %{speed_download}B/s' "$u" 2>/dev/null); printf '%-36s %s\n' "$u" "${r:-000 (blocked or timed out)}"; done
line "Internet from a compute node (waits at most 2 min for a slot)"
timeout 120 srun -N1 -n1 -t 00:02:00 bash -c 'echo "node: $(hostname)"; curl -sS -o /dev/null -m 15 -w "github %{http_code}\n" https://github.com || echo "github 000"; nvidia-smi -L 2>/dev/null || echo "no NVIDIA GPU"' 2>&1 | tail -4
echo; echo "Done. Send ~/hpc_check.txt (or paste the output) to Claude."
