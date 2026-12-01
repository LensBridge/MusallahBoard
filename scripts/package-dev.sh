#!/usr/bin/env bash
# Build and sign a development board app package for test boards, and
# optionally install it (agent repo README.md, "Development builds"):
#
#   npm run package:dev                          release/dev/musallahboard-app-<version>.mbu
#   npm run package:dev -- --push admin@board    ...then install it over SSH
#   npm run package:dev -- --push                ...or over the service port
#
# Nothing is published, and no channel file is written. The package is signed
# with the dev key, which only boards that ran `make dev-trust` (agent repo)
# accept, and is versioned <base>-dev.<UTC time>, so each build installs over
# the one before and the release of <base> replaces them all. <base> is
# package.json's version if it is ahead of every v* tag, else one patch above
# the latest tag. MB_APP_VERSION overrides the whole version.
#
#   MB_DEV_SIGNING_KEY  base64 dev seed (as in CI); else the file at
#   MB_DEV_KEY          default ~/.config/musallahboard/dev-signing.key
#                       (agent repo: make dev-keygen)
#   MB_AGENT_DIR        agent checkout whose build/ holds mbpack and mbpush
#                       when they are not on PATH; default ../agent
#
# The board's agent must understand X.Y.Z-dev.N versions (any agent release
# after 1.2.0, or a dev build), or it refuses the package.
set -euo pipefail
cd "$(dirname "$0")/.."

usage() { echo "usage: scripts/package-dev.sh [--push [user@host]]" >&2; exit 2; }
push=0
board=""
while [ $# -gt 0 ]; do
    case "$1" in
        --push)
            push=1
            if [ $# -gt 1 ] && [[ "$2" != -* ]]; then board="$2"; shift; fi
            ;;
        *) usage ;;
    esac
    shift
done

agent_dir="${MB_AGENT_DIR:-../agent}"
# find_tool <name> <make target>: the tool on PATH, else in the agent checkout.
find_tool() {
    if command -v "$1" >/dev/null; then
        command -v "$1"
    elif [ -x "$agent_dir/build/$1" ]; then
        echo "$agent_dir/build/$1"
    else
        echo "package-dev.sh: $1 is neither on PATH nor in $agent_dir/build (run: make -C $agent_dir $2)" >&2
        return 1
    fi
}
mbpack="$(find_tool mbpack mbpack)"

if [ -n "${MB_DEV_SIGNING_KEY:-}" ]; then
    key=(--key-env MB_DEV_SIGNING_KEY)
else
    key_file="${MB_DEV_KEY:-$HOME/.config/musallahboard/dev-signing.key}"
    [ -f "$key_file" ] || { echo "package-dev.sh: no dev key at $key_file (agent repo: make dev-keygen)" >&2; exit 1; }
    key=(--key-file "$key_file")
fi

# X.Y.Z with PATCH+1.
next_patch() { awk -F. '{printf "%d.%d.%d", $1, $2, $3 + 1}' <<<"$1"; }
# The higher of two X.Y.Z versions.
higher() { printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1; }

version="${MB_APP_VERSION:-}"
if [ -z "$version" ]; then
    pkg="$(node -p "require('./package.json').version")"
    latest="$(git tag -l 'v*' | sed -n -E 's/^v([0-9]+\.[0-9]+\.[0-9]+)$/\1/p' | sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1)"
    if [ -z "$latest" ] || { [ "$pkg" != "$latest" ] && [ "$(higher "$pkg" "$latest")" = "$pkg" ]; }; then
        base="$pkg"
    else
        base="$(next_patch "$latest")"
    fi
    version="${base}-dev.$(date -u +%Y%m%d%H%M%S)"
fi

out=release/dev
file="$out/musallahboard-app-${version}.mbu"
echo "Building board app $version"
MB_APP_VERSION="$version" npm run build

mkdir -p "$out"
# --local-api: keep in step with scripts/package.sh.
"$mbpack" app --version "$version" --local-api 2 "${key[@]}" dist -o "$file"
"$mbpack" verify --release-key "$("$mbpack" pubkey "${key[@]}")" "$file"

if [ "$push" = 1 ]; then
    mbpush="$(find_tool mbpush mbpush-host)"
    if [ -n "$board" ]; then
        "$mbpush" --ssh "$board" "$file"
    else
        "$mbpush" "$file"
    fi
fi
