#!/usr/bin/env bash
# Installation de Flutter sur la machine de compilation Vercel
# (utilisé par ftth-main/vercel.json, jamais par l'application elle-même).
set -euo pipefail

# Flutter a besoin de unzip et xz pour télécharger le SDK Dart.
for tool in unzip xz; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    dnf install -y "$tool" >/dev/null 2>&1 || yum install -y "$tool" >/dev/null 2>&1 || true
  fi
done

if [ ! -x .flutter-sdk/bin/flutter ]; then
  git clone --depth 1 --branch stable https://github.com/flutter/flutter.git .flutter-sdk
fi

export PATH="$PWD/.flutter-sdk/bin:$PATH"
flutter --disable-analytics >/dev/null 2>&1 || true
flutter config --no-cli-animations --enable-web >/dev/null
flutter --version
flutter pub get
