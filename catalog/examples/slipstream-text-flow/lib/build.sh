#!/bin/sh
# Rebuilds pretext.module.js. Not needed to use the sample. Run in an empty folder:
#   npm i esbuild@0.25.12 @chenglou/pretext@1.0.0 && sh <path to this file> <output file>
npx esbuild @chenglou/pretext --bundle --format=esm --target=es2022 --platform=browser --legal-comments=inline --charset=utf8 \
  '--banner:js=// @chenglou/pretext 1.0.0 (MIT, with notices for Chromium, WebKit, ICU and Unicode data), joined into one file by build.sh. Keep LICENSE-PRETEXT.txt.' "--outfile=$1"
