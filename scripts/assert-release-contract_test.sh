#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
SCRIPT=scripts/assert-release-contract.sh
failures=0

expect() {
  local want=$1 ui=$2 server=$3
  if [[ "$want" == pass ]]; then
    if "$SCRIPT" "$ui" "$server" >/dev/null 2>&1; then
      echo "ok: UI $ui accepts server $server"
    else
      echo "FAIL: UI $ui should accept server $server" >&2
      failures=$((failures + 1))
    fi
  elif "$SCRIPT" "$ui" "$server" >/dev/null 2>&1; then
    echo "FAIL: UI $ui should reject server $server" >&2
    failures=$((failures + 1))
  else
    echo "ok: UI $ui rejects server $server"
  fi
}

expect pass 2.2.0 3.1.0
expect pass 2.2.0-rc.1 3.1.0-rc.4
expect fail 2.2.0 3.1.0-rc.1
expect fail 2.2.0-rc.1 3.1.0
expect fail 2.2.0-rc.1 3.1.0-rc.2-extra
expect fail 2.2.0-rc.0 3.1.0-rc.1
expect fail 2.2.0 edge
expect fail 2.2.0 main-abcdef
expect fail 2.2.0 latest
expect fail 2.2.0 ''
expect fail 2.2.0-beta.1 3.1.0-beta.1
expect fail 2.2.0 3.01.0

if (( failures > 0 )); then
  echo "$failures release-contract test(s) failed" >&2
  exit 1
fi
echo "all release-contract tests passed"
