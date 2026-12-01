#!/usr/bin/env bash
# Stable UI releases require stable server contracts; RC UI releases require RC contracts.
set -euo pipefail

[[ $# -eq 2 ]] || {
  echo "usage: assert-release-contract.sh UI_VERSION SERVER_SPEC_VERSION" >&2
  exit 2
}

helper="$(dirname "$0")/release-version.sh"
ui_channel=$("$helper" channel "$1")
server_channel=$("$helper" channel "$2")

if [[ "$ui_channel" != "$server_channel" ]]; then
  echo "release blocked: UI $1 ($ui_channel) cannot use server OpenAPI $2 ($server_channel)" >&2
  exit 1
fi

echo "release contract: UI $1 and server OpenAPI $2 use the $ui_channel channel"
