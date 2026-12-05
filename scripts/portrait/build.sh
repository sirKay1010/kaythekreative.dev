#!/usr/bin/env bash
# Rebuilds the engineer hero's particle portrait (public/kay/kay-10000.bin and kay-5000.bin)
# from a photo. Run from anywhere: scripts/portrait/build.sh path/to/photo [work folder]
#
#   mask.py     cuts the subject out of the studio backdrop (smooth, grey, reached from the edges)
#   density.py  how many particles each part gets: tone with a lift on the shadow side and
#               sharper local contrast, a rim round the silhouette, the shirt's lines, the chain
#   depth.py    gives each point depth: rounded forms for the face, afro, neck and shoulders,
#               and gives the sides of the face and neck their true share of particles
#   stipple.py  places the particles by weighted Lloyd relaxation (a stipple drawing)
#   pack.py     packs x, y, depth and brightness into 4 bytes a point
#
# Needs python3 with numpy, and the project's node_modules (sharp). The face, hairline and
# collar positions in density.py and depth.py are measured on Kay's 896 x 1200 studio
# portrait, so a different photo needs them measured again. Previews (density.png,
# stipple_*.png, face_*.png, depth.png) land in the work folder for checking.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
photo="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
work="${2:-$(mktemp -d)}"
mkdir -p "$work" "$root/public/kay"
echo "work folder: $work"

(cd "$root" && node -e "
require('sharp')(process.argv[1]).removeAlpha().resize(896, 1200, { fit: 'cover' }).raw()
  .toBuffer().then((b) => require('fs').writeFileSync(process.argv[2], b));
" "$photo" "$work/img.rgb")

python3 "$here/mask.py" "$work"
python3 "$here/density.py" "$work"
python3 "$here/depth.py" "$work"
python3 "$here/stipple.py" "$work" 10000 50 d10k
python3 "$here/stipple.py" "$work" 5000 50 d5k
python3 "$here/pack.py" "$work" "$root/public/kay" d10k d5k
