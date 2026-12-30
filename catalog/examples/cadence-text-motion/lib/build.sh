#!/bin/sh
# Rebuilds number-flow.module.js. Not needed to use the sample. Run in an empty folder:
#   npm i esbuild@0.25.12 number-flow@0.6.2 esm-env@1.2.2 && sh <path to this file> <output file>
npx esbuild number-flow --bundle --format=esm --target=es2022 --platform=browser --conditions=production --legal-comments=inline --charset=utf8 \
  '--banner:js=// number-flow 0.6.2 and esm-env 1.2.2 (both MIT), joined into one file by build.sh. Keep the LICENSE files.' "--outfile=$1"
