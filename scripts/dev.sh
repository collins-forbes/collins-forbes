#!/usr/bin/env bash
set -euo pipefail

cleanup() {
  kill 0
}
trap cleanup EXIT INT TERM

npm --workspace backend run dev &
npm --workspace frontend run dev &

wait
