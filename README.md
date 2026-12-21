# Blastwall for GitHub Actions

Review Terraform, CloudFormation and Kubernetes RBAC changes before merging. Blastwall shows which permissions open new paths, which grants you can change and when the recommended fix has the lowest possible cost. Your files stay on your runner.

[Try a sample](https://omniforge.biz/#reproduce) · [Build a workflow](https://omniforge.biz/docs/#github-actions) · [Compare plans](https://omniforge.biz/reasoning/#pricing)

## Quickstart

For a **public GitHub repository**, save this workflow as `.github/workflows/omniforge.yml` and replace `k8s/` with your manifest path. It runs on push or manual dispatch with read-only checkout. The Action downloads the signed `omniforge` binary and adds the report to the job summary.

```yaml
name: Blastwall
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
      - uses: OmniForge-Labs/blast-radius-action/public-proof@v1.5.0
        id: proof
      - name: OmniForge ${{ steps.proof.outputs.commitment }}
        uses: OmniForge-Labs/blast-radius-action@v1.5.0
        with:
          plan: k8s/
          max-paths: '0'
          sarif-out: omniforge.sarif
```

Keep the scan step name, `OmniForge ${{ steps.proof.outputs.commitment }}`, exactly as shown. This example flags any path outside your baseline and writes a SARIF file. The [sample workflow](https://omniforge.biz/docs/#github-actions) runs with empty repository permissions and checks a small example for you.

### Upgrading to v1.5.0

Copy both steps, including the scan name, before removing `id-token: write` from the public job. For multiple scans, give each proof step a unique ID and use that ID in the following scan name. Keep the existing permissions on workflows pinned to v1.4.2.

The first step creates a one-time value and puts its hash in the next step’s name. The second sends the value, job identifiers, commit hashes and timestamp to OmniForge. OmniForge checks the running step through GitHub’s public API and issues a five-minute grant scoped to the repository, run, attempt and commit. Your GitHub token, plan and report stay on the runner. If GitHub delays verification, retry the job or [run locally](https://omniforge.biz/docs/#install).

### Choose the right check

For Kubernetes or CloudFormation, use `base` with `fail-on-increase` to compare two versions. A Terraform plan can supply its own prior state. To check a single file or directory, set `max-paths` as in the example.

- Use `plan: template.yaml` for CloudFormation or a synthesised CDK template. To compare with an earlier version, add `base: baseline.yaml`.
- For Terraform, generate JSON with `terraform show -json tfplan` in a separate trusted environment. Only use sanitised fixtures in public CI. Keep sensitive plans out of Git.
- For trusted charts or overlays, replace `plan` with `helm-chart` and optional `helm-values`, or with `kustomize-dir`. Prefer pre-rendered manifests.
- To capture the current baseline, review the output of `omniforge init-baseline k8s/ -o .omniforge.toml` before committing it.

## Reading the result

Open the job summary for the policy decision, changed paths and suggested fixes. The JSON report separates three useful checks.

| Report field | What it tells you |
|---|---|
| `recommended_fix_verified` | When true, the suggested changes cover every modelled path and each change is needed. |
| `min_cost_proven_optimal` | When true, the verified fix meets the lower bound and has the lowest cost under your weights. |
| `exact_mhs_count` | The number of minimal fixes for the extracted graph. A scan certificate lets a reviewer verify this count independently. |

Review the [supported rules](https://omniforge.biz/reasoning/#coverage) and confirm the proposed changes preserve the access your workloads need. See the [Action reference](https://omniforge.biz/docs/#github-actions) for every input and output and the [benchmarks](https://omniforge.biz/benchmarks/) for measured timings.

### Reporting

Job summaries and SARIF files use read-only permissions. To publish results to GitHub Code Scanning or post a PR comment, use a separate trusted reporting job with the permission it needs. The optional built-in `comment` input defaults to `false`. Enabling it on a same-repository pull request requires `pull-requests: write` on the scan job.

## Pricing

All plans include unlimited seats. The GitHub Action runs the Blastwall check. The private engine for Terraform and Blastwall CI containment is available to Business and Enterprise accounts through the [dashboard](https://omniforge.biz/dashboard/).

| Plan | Monthly | Annual | Private CI coverage |
|---|---:|---:|---|
| Free | $0 | $0 | Local scans and unlimited public GitHub repositories, including public CI SARIF and scan certificates |
| Team | $149 | $1,490 | 10 named repositories in one GitHub organization, private SARIF, PR checks and weighted fix recommendations |
| Business | $799 | $7,990 | 100 named repositories across up to 3 organizations, all Team features, scan certificates and containment |
| Enterprise | Custom | Custom | Unlimited repositories and organizations, custom models, solver SDK and air-gapped deployment |

[Compare plans](https://omniforge.biz/reasoning#pricing). Sign in to the [dashboard](https://omniforge.biz/dashboard/) to connect GitHub, select repositories and manage billing. Choose how to run private checks.

- On a protected main branch, use the pinned workflow from the dashboard for GitHub-hosted checks of reviewed plan files. It verifies a signed release and downloads the engine on demand with a short-lived job licence. No installation or saved key is needed.
- For trusted pull requests and exports, store the downloaded licence as an Actions secret. Use a trusted runner and keep private plans, licences and engines out of Git. Use the separate Business engine for custom containment models.

### Private offline CI

Use read-only checkout. Replace the two public steps with the Blastwall Action alone. Supply `license-key` from your OF3 secret and set `binary-path` to a verified executable on the runner. Only the optional private on-demand workflow requests `id-token: write` in a dedicated job. Review applicable cloud trust policies before enabling it.

For [GitLab CI, Jenkins and other CI providers](https://omniforge.biz/docs/#other-ci), configure a protected `OMNIFORGE_LICENSE_KEY` and set `OMNIFORGE_REPOSITORY` to the covered GitHub repository in `owner/repository` form.

From v1.4, the `omniforge` binary verifies both OF3 signatures locally. When upgrading from v1.3, generate an OF3 licence in the dashboard and update your CI secret. To check a downloaded licence with `omniforge` on your path, run the following command.

```sh
OMNIFORGE_LICENSE_KEY="$(cat omniforge.license)" omniforge license-status
```

Look for `valid` set to true and `license_format` set to OF3. Keep the licence file out of Git and logs.

## Verify downloads and certificates

The Action checks the archive and checksum file against the public key pinned in this wrapper. It requires both Ed25519 and ML-DSA-65 signatures for the exact release and filename before extraction. Use Node 22 or later on self-hosted runners. The bundled verifier works without npm or system OpenSSL upgrades. Pin the Action to an independently reviewed commit. With `binary-path`, you supply and verify the executable yourself.

### Offline checks

Obtain `omniforge-trust.mjs` and `release.ofpub` from a trusted checkout. Place the archive and matching `.ofsig` side by side. Replace the name for other platforms.

```sh
node omniforge-trust.mjs doctor
node omniforge-trust.mjs verify-release release.ofpub v1.5.0 omniforge-linux-x86_64-musl.tar.gz
```

To sign a certificate on a trusted computer, create a separate certificate key once. Keep the private directory out of the checkout. Send only the public record to verifiers through an independent channel.

```sh
node omniforge-trust.mjs init certificate "$HOME/.omniforge-certs"
node omniforge-trust.mjs sign-cert "$HOME/.omniforge-certs/certificate.key" scan.json
node omniforge-trust.mjs verify-cert "$HOME/.omniforge-certs/certificate.ofpub" scan.json
```

The optional `certificate-key-file` input signs fresh `emit-cert` output. Keep the key on a trusted signing runner, separate from pull requests. The signature authenticates the certificate. To verify the count itself, save the matching graph with `--emit-hgr scan.hgr` during the scan and run `omniforge verify-cert scan.json scan.hgr`. The policy decision appears in the scan report.

The [MIT license](LICENSE) applies to this wrapper. The downloaded executable has [separate terms](BINARY-NOTICE.txt). The [standalone verifier](https://github.com/OmniForge-Labs/omniforge-verifier) is available under MIT.
