# OmniForge IAM & Kubernetes RBAC Blast-Radius Gate

Review permission changes in Terraform plans, AWS CloudFormation templates and Kubernetes manifests. The scanner reports which paths changed and recommends grants to review. It never applies changes.

The Action checks the archive and checksum file against the public key pinned in this wrapper. It requires both Ed25519 and ML-DSA-65 signatures for the exact release and filename before extraction. Use Node 22 or later on self-hosted runners. The bundled verifier works without npm or system OpenSSL upgrades. Pin the Action to an independently reviewed commit. With `binary-path`, you supply and verify the executable yourself.

## Offline checks

Obtain `omniforge-trust.mjs` and `release.ofpub` from a trusted checkout. Place the archive and matching `.ofsig` side by side. Replace the name for other platforms.

```sh
node omniforge-trust.mjs doctor
node omniforge-trust.mjs verify-release release.ofpub v1.4.2 omniforge-linux-x86_64-musl.tar.gz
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

The examples pin both the wrapper and scanner to v1.4.2. For private repositories, set the license key in GitHub Actions secrets. Team includes private SARIF. Omit `emit-cert` on Team. Private certificates require Business or Enterprise. Upload to GitHub code scanning also requires GitHub Code Security on private repositories.

For **free public CI**, add `id-token: write` only to your trusted scan job. The Action sends a short-lived GitHub identity token to the OmniForge API. It receives a signed five-minute grant scoped to the public repository and run. No manifests, reports or cloud credentials are sent. Jobs without OIDC, including some fork pull requests, cannot obtain this grant. Do not run untrusted code or use privileged PR triggers to work around this restriction. Local scans remain offline. Paid jobs using a valid OF3 key need no public grant.

### Step 1 (Optional for brownfield repos): Freeze Your Current Baseline
Already running Argo CD, Kyverno, or legacy Terraform IAM? Freeze pre-existing paths in 1 command so CI blocks only **net-new** escalations:
```bash
omniforge init-baseline k8s/manifests/ -o .omniforge.toml
```

### Step 2: Add the GitHub Action

#### Multi-Cloud Terraform (`terraform show -json`: AWS IAM, GCP IAM & Azure RBAC)
```yaml
name: IAM Blast-Radius Gate
on: [pull_request]
permissions:
  contents: read
  id-token: write  # for public CI
  pull-requests: write
  security-events: write

jobs:
  iam-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      # Generate tfplan.json via: terraform show -json tfplan > tfplan.json
      - uses: OmniForge-Labs/blast-radius-action@v1.4.2
        with:
          version: v1.4.2
          plan: tfplan.json
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-iam.sarif
          emit-cert: omniforge-iam.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }} # omit for free public repos

      - uses: github/codeql-action/upload-sarif@819595899d1cfe1cc8699600736abce75d59edb3
        if: always()
        with:
          sarif_file: omniforge-iam.sarif
```

#### AWS CloudFormation / CDK / SAM (`template.yaml` or `cdk synth` JSON)
```yaml
      - uses: OmniForge-Labs/blast-radius-action@v1.4.2
        with:
          version: v1.4.2
          plan: cdk.out/MyStack.template.json   # or template.yaml / infra-cfn/
          base: infra/baseline-template.yaml    # optional PR diff baseline
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-cfn.sarif
          emit-cert: omniforge-cfn.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }}
```

#### Kubernetes RBAC (Direct Multi-Doc YAML, Manifest Directory, Helm, or Kustomize)
```yaml
      # Option A: Raw YAML or manifest directory
      - uses: OmniForge-Labs/blast-radius-action@v1.4.2
        with:
          version: v1.4.2
          plan: k8s/manifests/          # single .yaml/.yml/.json OR entire directory
          base: k8s/baseline.yaml       # optional PR diff baseline
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-k8s.sarif
          emit-cert: omniforge-k8s.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }}

      # Option B: Auto-render a Helm chart directly
      - uses: OmniForge-Labs/blast-radius-action@v1.4.2
        with:
          version: v1.4.2
          helm-chart: ./charts/my-service
          helm-values: ./charts/my-service/values-prod.yaml
          fail-on-increase: 'true'
          comment: 'true'

      # Option C: Auto-render a Kustomize overlay directly
      - uses: OmniForge-Labs/blast-radius-action@v1.4.2
        with:
          version: v1.4.2
          kustomize-dir: ./k8s/overlays/production
          fail-on-increase: 'true'
          comment: 'true'
```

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
