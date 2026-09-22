#!/usr/bin/env bash
# 프론트를 빌드해 Spring Boot jar에 포함시킨 단일 실행 jar를 만든다.
# 결과물: backend/target/resumematcher-0.0.1-SNAPSHOT.jar
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

cd "$ROOT/frontend"
npm ci
npm run build

STATIC="$ROOT/backend/src/main/resources/static"
rm -rf "$STATIC"
mkdir -p "$STATIC"
cp -r dist/. "$STATIC/"

cd "$ROOT/backend"
MVN=./mvnw
case "${OS:-}" in Windows*) MVN=./mvnw.cmd ;; esac
$MVN -q -DskipTests clean package
ls -lh target/resumematcher-0.0.1-SNAPSHOT.jar
