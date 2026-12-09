# source this: loads the pinned ESI OpenFOAM environment without tripping `set -e`.
# Looks, in order, for: an environment already loaded (cluster module), OF_BASHRC, the Debian/Ubuntu package
# (also the path inside the opencfd/openfoam-default container), and a source build in ~/OpenFOAM.
OF_VERSION=${OF_VERSION:-2412}
set +eu
if [ -z "$WM_PROJECT_DIR" ]; then
  for f in "$OF_BASHRC" "/usr/lib/openfoam/openfoam${OF_VERSION}/etc/bashrc" "$HOME/OpenFOAM/OpenFOAM-v${OF_VERSION}/etc/bashrc"; do
    [ -n "$f" ] && [ -f "$f" ] && { source "$f"; break; }
  done
fi
[ -z "$WM_PROJECT_DIR" ] && echo "openfoam_env.sh: no OpenFOAM ${OF_VERSION} found (on the cluster use hpc/of.sh)" >&2
# on the NUST cluster: the conda Python with gmsh (hpc/01_setup_tools.sh) is used for meshing and post-processing
[ -x "$HOME/opt/pybin/python3" ] && export PATH="$HOME/opt/pybin:$PATH"
set -eo pipefail
