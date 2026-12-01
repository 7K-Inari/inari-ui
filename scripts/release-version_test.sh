#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
SCRIPT=scripts/release-version.sh
failures=0

check_eq() {
  local name=$1 expected=$2 actual=$3
  if [[ "$actual" == "$expected" ]]; then
    echo "ok: $name"
  else
    printf 'FAIL: %s\nexpected:\n%s\nactual:\n%s\n' "$name" "$expected" "$actual" >&2
    failures=$((failures + 1))
  fi
}

check_rejected() {
  local name=$1
  shift
  if "$SCRIPT" "$@" >/dev/null 2>&1; then
    echo "FAIL: $name" >&2
    failures=$((failures + 1))
  else
    echo "ok: $name"
  fi
}

check_eq "stable channel" stable "$("$SCRIPT" channel 2.1.1)"
check_eq "RC channel" rc "$("$SCRIPT" channel 2.2.0-rc.1)"
check_eq "stable tags retain aliases" $'example.test/ui:2.1.1\nexample.test/ui:2.1\nexample.test/ui:latest' \
  "$("$SCRIPT" tags example.test/ui 2.1.1)"
check_eq "RC tags are immutable and exact" 'example.test/ui:2.2.0-rc.1' \
  "$("$SCRIPT" tags example.test/ui 2.2.0-rc.1)"

for version in 2.2.0-rc.0 2.2.0-rc.01 2.2.0-rc 2.2.0-beta.1 edge main-abc latest 2.02.0 '2.2.0;echo-pwned'; do
  check_rejected "reject $version" validate "$version"
done

sha=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
digest=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
check_eq "manifest records bundle source and digest" \
  '{"artifacts":{"bundle":"'"$digest"'"},"channel":"rc","schemaVersion":1,"sourceSha":"'"$sha"'","sourceTag":"v2.2.0-rc.1","version":"2.2.0-rc.1"}' \
  "$("$SCRIPT" manifest 2.2.0-rc.1 "$sha" "bundle=$digest")"
check_rejected "manifest rejects malformed digest" manifest 2.2.0-rc.1 "$sha" bundle=latest

if (( failures > 0 )); then
  echo "$failures release-version test(s) failed" >&2
  exit 1
fi
echo "all release-version tests passed"
