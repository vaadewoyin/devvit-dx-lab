#!/bin/sh
# Run from the repository root with Node 24 on PATH.
set -eu
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
suite=$(cd "$(dirname "$0")" && pwd)
deps=$(cd app/node_modules && pwd)
cp "$deps/@devvit/redis/test/mocks/RedisMock.js" "$dir/RedisMock.mjs"
cp "$suite/redis-controls.mjs" "$dir/"
ln -s "$deps" "$dir/node_modules"
case "${1:-baseline}" in
  candidate|sdk|lifecycle) patch -s "$dir/RedisMock.mjs" < "$suite/redis-mock.patch";;
  baseline) ;;
  *) exit 2;;
esac
if [ "${1:-baseline}" = lifecycle ]; then
  cp "$suite/watch-lifecycle.mjs" "$dir/"
  node --test-isolation=none --test --test-reporter=spec "$dir/watch-lifecycle.mjs"
  exit
fi
if [ "${1:-baseline}" = sdk ]; then
  cp "$suite/public-contract.test.mjs" "$dir/"
  (cd "$dir" && "$deps/.bin/vitest" run public-contract.test.mjs --reporter=verbose)
  exit
fi
node --test-isolation=none --test --test-reporter=spec "$dir/redis-controls.mjs"
