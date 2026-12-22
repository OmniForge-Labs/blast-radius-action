#!/bin/sh
# A first Blastwall scan on three small sample files.
#
# Makes a new folder, installs Blastwall into it and scans the samples there.
# It reads none of your files, uploads nothing and touches no cluster.
# To clean up, delete the folder.
set -eu

main() {
  folder=$(mktemp -d ./blastwall-demo.XXXXXX)
  cd "$folder"

  # Download Blastwall and check it. install.sh is next to this file.
  curl -fsSLO https://github.com/OmniForge-Labs/blast-radius-action/raw/main/install.sh
  sh install.sh

  # base.yaml   the cluster today
  # head.yaml   a pull request that gives a CI account cluster-wide rights
  # fixed.yaml  the same pull request without that binding
  for file in base.yaml head.yaml fixed.yaml; do
    curl -fsSLO "https://omniforge.biz/examples/k8s-pr/$file"
  done

  # A failed check exits with 2, the way it would stop a pull request in CI.
  say "1. Scan the pull request. Expect FAIL and two new paths."
  scan head.yaml || test $? = 2

  say "2. Scan it again without the binding. Expect PASS."
  scan fixed.yaml

  say "Done. Blastwall and the samples are in $folder"
}

scan() {
  ./omniforge blast-radius "$1" --base base.yaml --no-config --fail-on-increase --markdown
}

say() {
  printf '\n%s\n\n' "$1"
}

main
