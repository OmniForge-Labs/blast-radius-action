# OmniForge IAM & Kubernetes RBAC Blast-Radius Gate

**Sub-millisecond, mathematically verified privilege-escalation PR gates for AWS Terraform (`terraform show -json`), AWS CloudFormation / CDK / SAM (`.yaml`/`.yml`/`.json`), and Kubernetes RBAC (`.yaml`/`.yml`/`.json`/directories).**

- **Zero LLM tokens. Zero hallucinations.** Exact graph + Minimal Hitting Set (`#MHS`) solver compiled to a single ~1.5 MB static binary.
- **Zero data custody.** Runs 100% inside your GitHub Actions runner — your Terraform plans, AWS ARNs, and K8s manifests never leave your CI.
- **Verified minimum-cost fixes.** Doesn't just scream "overprivileged" — computes the exact smallest/cheapest set of bindings or policy attachments to revoke, verified before reporting.
- **Zero-trust audit proof bundles.** Emits offline-verifiable `omniforge_mhs_cert_v1` mathematical certificates (independently auditable with the MIT-licensed [`omniforge-verifier`](https://github.com/OmniForge-Labs/omniforge-verifier)) + native **SARIF 2.1.0** for GitHub Code Scanning.

---

## 10-Second Quickstart

### Step 1 (Optional for brownfield repos): Freeze Your Current Baseline
Already running Argo CD, Kyverno, or legacy Terraform IAM? Freeze pre-existing paths in 1 command so CI blocks only **net-new** escalations:
```bash
omniforge init-baseline k8s/manifests/ -o .omniforge.toml
```

### Step 2: Add the GitHub Action

#### AWS Terraform (`terraform show -json`, incl. `terraform-aws-modules`)
```yaml
name: IAM Blast-Radius Gate
on: [pull_request]
permissions:
  contents: read
  pull-requests: write
  security-events: write

jobs:
  iam-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      # Generate tfplan.json via: terraform show -json tfplan > tfplan.json
      - uses: OmniForge-Labs/blast-radius-action@v1
        with:
          plan: tfplan.json
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-iam.sarif
          emit-cert: omniforge-iam.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }} # omit for free public repos

      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: omniforge-iam.sarif
```

#### AWS CloudFormation / CDK / SAM (`template.yaml` or `cdk synth` JSON)
```yaml
      - uses: OmniForge-Labs/blast-radius-action@v1
        with:
          plan: cdk.out/MyStack.template.json   # or template.yaml / infra-cfn/
          base: infra/baseline-template.yaml    # optional PR diff baseline
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-cfn.sarif
          emit-cert: omniforge-cfn.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }}
```

#### Kubernetes RBAC (Direct Multi-Doc YAML or Manifest Directory)
```yaml
      - uses: OmniForge-Labs/blast-radius-action@v1
        with:
          plan: k8s/manifests/          # single .yaml/.yml/.json OR entire directory
          base: k8s/baseline.yaml       # optional PR diff baseline
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-k8s.sarif
          emit-cert: omniforge-k8s.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }}
```

---

## Real-World Scan Benchmarks (11 Popular CNCF & OSS Manifests — 19.6 MB)

Measured directly on official production install manifests (`omniforge blast-radius <manifest.yaml> --no-config`), including Kubernetes `ClusterRole` `aggregationRule` resolution:

| Project | Manifest Size | Escalation Paths | Min Fix Cost | Exact `#MHS` Alternatives | Solve Time | Critical Targets |
|---|---:|---:|---:|---:|---:|---|
| **`argoproj/argo-cd`** | 2.09 MB | 13 | 9 | `512` | **0.342 ms** | `cluster-admin`, `control-plane-takeover`, `rbac-escalation`, `secrets`, `workload-exec` |
| **`kyverno/kyverno`** *(incl. 4 `aggregationRule` ClusterRoles)* | 5.75 MB | 7 | 7 | `128` | **0.294 ms** | `control-plane-takeover`, `rbac-escalation`, `secrets` |
| **`cert-manager/cert-manager`** | 1.01 MB | 9 | 7 | `128` | **0.282 ms** | `control-plane-takeover`, `secrets`, `workload-exec` |
| **`fluxcd/flux2`** | 375 KB | 9 | 2 | `2` | **0.254 ms** | `cluster-admin`, `secrets` |
| **`tektoncd/pipeline`** | 1.55 MB | 7 | 5 | `32` | **0.311 ms** | `control-plane-takeover`, `secrets`, `workload-exec` |
| **`envoyproxy/gateway`** | 4.19 MB | 5 | 4 | `16` | **0.356 ms** | `control-plane-takeover`, `secrets`, `workload-exec` |
| **`kubernetes/ingress-nginx`** | 16 KB | 4 | 4 | `16` | **0.194 ms** | `control-plane-takeover`, `secrets` |
| **`metallb/metallb`** | 91 KB | 4 | 3 | `8` | **0.294 ms** | `control-plane-takeover`, `secrets` |
| **`prometheus-operator`** | 4.54 MB | 2 | 1 | `2` | **0.332 ms** | `secrets`, `workload-exec` |
| **`bitnami-labs/sealed-secrets`** | 11 KB | 2 | 6 | `4` | **0.275 ms** | `secrets` |
| **`kubernetes-sigs/metrics-server`** | 1.7 KB | **0** | 0 | `1` | **0.214 ms** | *(0 false positives — clean baseline)* |

---

## Pricing (Zero-Ops Offline Licensing)

| Tier | Price | What's Included |
|---|---:|---|
| **Open Source / Public Repos** | **$0** | Unlimited runs on public GitHub repositories, Markdown PR comments, SARIF, and offline `verify-cert` auditing. |
| **Pro Org (Private CI)** | **$149 / org / mo** | Unlimited private repositories, native SARIF 2.1.0 Security tab integration, `.omniforge.toml` allowlists & cost overrides, downloadable `omniforge_mhs_cert_v1` SOC2/ISO 27001 proof bundles. Instant offline RSA-2048 license key via Stripe Payment Link. |
| **Enterprise / Offline SDK** | **Custom ($5k–$25k/yr)** | Air-gapped binaries, Python/C FFI SDK, ISO 26262 exact `BigRat` fault-tree Birnbaum importance & BNN robustness certificates. |

Verify your license offline anytime: `omniforge license-status`.
