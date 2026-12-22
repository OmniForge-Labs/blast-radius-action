#!/bin/sh
# Installs Blastwall, the free edition, into the current folder.
#
#   1. Picks the file for this computer: Linux or macOS, Intel or ARM.
#   2. Downloads it from the latest release of this repository.
#   3. Compares its SHA-256 with the release's SHA256SUMS.txt and stops if they differ.
#   4. Unpacks one program, "omniforge", and its licence notice.
#
# It needs no root and no account.
# Every release file is also signed. To check the signatures: https://omniforge.biz/docs/#signatures
set -eu

release=https://github.com/OmniForge-Labs/blast-radius-action/releases/latest/download

main() {
  case "$(uname -s) $(uname -m)" in
    "Linux x86_64")                  file=omniforge-linux-x86_64-musl.tar.gz ;;
    "Linux aarch64" | "Linux arm64") file=omniforge-linux-aarch64-musl.tar.gz ;;
    "Darwin arm64")                  file=omniforge-macos-aarch64.tar.gz ;;
    "Darwin x86_64")                 file=omniforge-macos-x86_64.tar.gz ;;
    *)
      echo "There is no Blastwall build for $(uname -s) $(uname -m). On Windows, use WSL." >&2
      exit 1 ;;
  esac

  echo "Downloading $release/$file"
  curl -fsSLO "$release/$file"
  expected=$(curl -fsSL "$release/SHA256SUMS.txt" | grep -F "  $file")
  echo "$expected" | check_sha256

  tar -xzf "$file" omniforge BINARY-NOTICE.txt
  rm "$file"
  ./omniforge --version
}

# macOS has shasum. Small Linux systems only have sha256sum.
check_sha256() {
  if command -v shasum >/dev/null; then shasum -a 256 -c -; else sha256sum -c -; fi
}

main
