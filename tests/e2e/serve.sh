#!/usr/bin/env bash
# App under test for the e2e suite (`e2e.config.ts` runs it as `app.command`, which passes the env).
# Starts the in-memory Strapi stub, builds the app, then serves the build on PORT with `start.mjs` and
# the Turnstile always-pass keys. The runner stops the process group with SIGTERM and SIGKILLs it
# 10 s later, so the trap never waits on a child.
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH="$PWD/node_modules/.bin:$PATH"

pids=()
cleanup() {
	# bash 3.2 with `set -u` treats an empty array as unbound.
	for pid in ${pids[@]+"${pids[@]}"}; do
		kill -TERM "$pid" 2>/dev/null || true
	done
}
trap cleanup EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

# Waits until the last started child answers $1; a dead child fails fast instead of timing out.
await_answer() {
	local pid="${pids[${#pids[@]}-1]}"
	until curl -s -o /dev/null "$1"; do
		kill -0 "$pid" 2>/dev/null || { echo "$2 exited before it answered" >&2; exit 1; }
		sleep 0.2
	done
}

bun tests/e2e/strapi-stub.ts &
pids+=("$!")
# Any HTTP answer (even 401) proves the stub listens.
await_answer "http://localhost:${STRAPI_STUB_PORT}/api/users/me" "Strapi stub"
if [ "${E2E_PREBUILT:-}" = 1 ]; then
	# The pre-push hook builds once in `make verify`; serving that build keeps a second one off the gate.
	test -f dist/server/entry.mjs || { echo "E2E_PREBUILT=1 but dist has no build" >&2; exit 1; }
else
	vp run build
fi
# The preload answers Turnstile's siteverify in-process, so the suite needs no network.
bun --preload ./tests/e2e/siteverify-stub.ts ./start.mjs &
pids+=("$!")
await_answer "http://localhost:$PORT/login" "Server on port $PORT"
# Exit as soon as any child dies (portable: macOS ships bash 3.2, which lacks `wait -n`).
while true; do
	for pid in "${pids[@]}"; do
		kill -0 "$pid" 2>/dev/null || exit 1
	done
	sleep 1
done
