# OmniForge IAM & Kubernetes RBAC Blast-Radius Gate

Review permission changes in Terraform plans, AWS CloudFormation templates and Kubernetes manifests. The scanner reports which paths changed and recommends grants to review. It never applies changes.

The Action checks the archive and checksum file against the public key pinned in this wrapper. It requires both Ed25519 and ML-DSA-65 signatures for the exact release and filename before extraction. Use Node 22 or later on self-hosted runners. The bundled verifier works without npm or system OpenSSL upgrades. Pin the Action to an independently reviewed commit. With `binary-path`, you supply and verify the executable yourself.

## Offline checks

Obtain `omniforge-trust.mjs` and `release.ofpub` from a trusted checkout. Place the archive and matching `.ofsig` side by side. Replace the name for other platforms.

```sh
node omniforge-trust.mjs doctor
node omniforge-trust.mjs verify-release release.ofpub v1.4.3 omniforge-linux-x86_64-musl.tar.gz
```

To sign a certificate on a trusted computer, create a separate certificate key once. Keep the private directory out of the checkout. Send only the public record to verifiers through an independent channel.

```sh
node omniforge-trust.mjs init certificate "$HOME/.omniforge-certs"
node omniforge-trust.mjs sign-cert "$HOME/.omniforge-certs/certificate.key" scan.json
node omniforge-trust.mjs verify-cert "$HOME/.omniforge-certs/certificate.ofpub" scan.json
```

An optional `certificate-key-file` input signs fresh `emit-cert` output on trusted jobs. Never expose a signing key to pull requests or untrusted builds. A failing policy can still have an authentic certificate. Check the mathematics separately with `omniforge verify-cert scan.json scan.hgr`.

The [MIT license](LICENSE) applies to this wrapper. The downloaded executable has [separate terms](BINARY-NOTICE.txt). The [standalone verifier](https://github.com/OmniForge-Labs/omniforge-verifier) is available under MIT.

## Quickstart

For **free public CI**, save the following workflow as `.github/workflows/omniforge.yml` and change `k8s/` to your input path. It checks a committed manifest on push or manual dispatch. The [workflow generator](https://omniforge.biz/docs/#github-actions) includes a sample that runs without checking out your repository.

```yaml
name: OmniForge
on: [push, workflow_dispatch]
permissions: {}
jobs:
  scan:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      - uses: OmniForge-Labs/blast-radius-action/public-proof@v1.4.3
        id: proof
      - name: OmniForge ${{ steps.proof.outputs.commitment }}
        uses: OmniForge-Labs/blast-radius-action@v1.4.3
        with:
          plan: k8s/
          max-paths: '0'
          sarif-out: omniforge.sarif
```

**Upgrading from v1.4.2**. Replace the single scan with both steps and remove the identity permission from the public job. Keep the scan name exactly as shown. Each scan needs its own proof and unique step ID. Existing v1.4.2 workflows still require their original permissions.

The first step hashes a fresh random value together with the job identifiers, timestamp and commit hashes. Only the hash appears in the step name. The next step sends the one-time value and those fields to OmniForge, which checks the running step through GitHub’s public API. A signed grant covers one repository, run, attempt and commit for five minutes. No GitHub token, plan or report goes to OmniForge. If the job is unavailable or rate-limited, retry later or run locally. Never add cloud credentials to fix verification.

**Other inputs**

- Use `plan: template.yaml` for CloudFormation or a synthesised CDK template. To compare with an earlier version, add `base: baseline.yaml`.
- For Terraform, generate JSON with `terraform show -json tfplan` in a separate trusted environment. Only use sanitised fixtures in public CI. Keep sensitive plans out of Git.
- For trusted charts or overlays, replace `plan` with `helm-chart` and optional `helm-values`, or with `kustomize-dir`. Prefer pre-rendered manifests.
- To capture the current baseline, review the output of `omniforge init-baseline k8s/ -o .omniforge.toml` before committing it.

**Private offline CI**. Omit the proof step and dynamic name. Supply `license-key` from the repository’s OF3 secret on trusted changes. Use a verified preinstalled `binary-path` for offline operation. This job needs only read access. For optional private on-demand delivery, use the dashboard’s separate pinned workflow. Only that job needs `id-token: write`. Review applicable cloud trust policies before opting in.

**Reporting**. Use the job summary by default. Writing a SARIF file needs no GitHub write permission. Keep publishing in separate trusted jobs with only the required write permission for comments or Code Scanning. The legacy `comment` option is off by default and runs only for same-repository pull requests. Enabling it requires write permission on the scan itself.

---

## Reading the result

A finding is a match against the supported rules and the files supplied. Review the impact on deployed workloads before removing a grant. A minimum is proven only when the report says so. Scan certificates cover the number of minimal fixes for a supplied graph. They do not verify input extraction or the cost of a fix.

See [scanner coverage](https://omniforge.biz/reasoning#coverage) and [measured benchmarks](https://omniforge.biz/benchmarks).

## Pricing

All plans include unlimited seats. The GitHub Action runs the scanner. The private Terraform and CI containment engine is available to Business and Enterprise accounts through the [dashboard](https://omniforge.biz/dashboard/).

| Plan | Monthly | Annual | Private CI coverage |
|---|---:|---:|---|
| Free | $0 | $0 | Local scans and unlimited public GitHub repositories, including public CI SARIF and scan certificates |
| Team | $149 | $1,490 | 10 named repositories in one GitHub organization, private SARIF, PR checks and minimum-weight fixes |
| Business | $799 | $7,990 | 100 named repositories across up to 3 organizations, all Team features, scan certificates and containment |
| Enterprise | Custom | Custom | Unlimited repositories and organizations, custom models, solver SDK and air-gapped deployment |

[Compare plans](https://omniforge.biz/reasoning#pricing). Sign in to the [dashboard](https://omniforge.biz/dashboard/) to connect GitHub, select repositories and manage billing. For a private repository, choose either installation method.

- On a protected main branch, use the pinned workflow from the dashboard for GitHub-hosted checks of reviewed plan files. It verifies a signed release and downloads the engine on demand with a short-lived job licence. No installation or saved key is needed.
- For pull requests and exports, store the downloaded licence as an Actions secret. Use a trusted runner and keep private plans, licences and engines out of Git. Use the separate Business engine for custom containment models.

The v1.4 scanner accepts only OF3 licences. Regenerate your licence in the dashboard when upgrading and replace the GitHub Actions secret. Both Ed25519 and ML-DSA-65 must verify. The scanner checks licences locally without Node or a system crypto library. The separate archive and certificate tool uses Node 22+.

```sh
OMNIFORGE_LICENSE_KEY="$(cat omniforge.license)" omniforge license-status
```

Check for `valid` set to true and `license_format` set to OF3. Keep the licence file out of Git and logs.
