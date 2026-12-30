#!/usr/bin/env bash
# Usage: HEALTH_CMD=<command> deploy.sh <build folder> <site root>
build=$1
root=$2
id=$(date +%Y%m%d%H%M%S)

mkdir -p $root/releases
rm -rf $root/current
cp -r $build $root/releases/$id
ln -s $root/releases/$id $root/current
$HEALTH_CMD $root/releases/$id
ls -t $root/releases | tail -n +2 | xargs -I{} rm -rf $root/releases/{}
echo "deployed $id"
