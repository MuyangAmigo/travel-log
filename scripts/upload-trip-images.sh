#!/usr/bin/env bash
# Validate a travel-journal export locally. Only --upload writes to Azure.
set -euo pipefail
exec python3 -B "$(dirname "$0")/trip_images.py" "$@"
