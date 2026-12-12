# OmniForge IAM & Kubernetes RBAC Blast-Radius Gate

Review permission changes in Terraform plans, AWS CloudFormation templates and Kubernetes manifests. The scanner reports which paths changed and recommends grants to review. It never applies changes.

The Action downloads a scanner and checks the archive against the release's SHA-256 manifest. It stops if the matching checksum is missing, ambiguous or incorrect. A checksum from the same release detects file corruption. For reproducibility, pin both the Action commit and its `version` input to reviewed releases. With `binary-path`, you supply and verify the executable yourself.

The [MIT license](LICENSE) applies to this wrapper. The downloaded executable has [separate terms](BINARY-NOTICE.txt). The [standalone verifier](https://github.com/OmniForge-Labs/omniforge-verifier) is available under MIT.

## Quickstart

The examples pin both the wrapper and scanner to v1.3.0. For private repositories, set the license key in GitHub Actions secrets. Remove the SARIF and certificate options and upload step if your plan excludes private exports.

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
  pull-requests: write
  security-events: write

jobs:
  iam-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      # Generate tfplan.json via: terraform show -json tfplan > tfplan.json
      - uses: OmniForge-Labs/blast-radius-action@v1.3.0
        with:
          version: v1.3.0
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
      - uses: OmniForge-Labs/blast-radius-action@v1.3.0
        with:
          version: v1.3.0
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
      - uses: OmniForge-Labs/blast-radius-action@v1.3.0
        with:
          version: v1.3.0
          plan: k8s/manifests/          # single .yaml/.yml/.json OR entire directory
          base: k8s/baseline.yaml       # optional PR diff baseline
          fail-on-increase: 'true'
          comment: 'true'
          sarif-out: omniforge-k8s.sarif
          emit-cert: omniforge-k8s.cert.json
          license-key: ${{ secrets.OMNIFORGE_LICENSE_KEY }}

      # Option B: Auto-render a Helm chart directly
      - uses: OmniForge-Labs/blast-radius-action@v1.3.0
        with:
          version: v1.3.0
          helm-chart: ./charts/my-service
          helm-values: ./charts/my-service/values-prod.yaml
          fail-on-increase: 'true'
          comment: 'true'

      # Option C: Auto-render a Kustomize overlay directly
      - uses: OmniForge-Labs/blast-radius-action@v1.3.0
        with:
          version: v1.3.0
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
| Team | $149 | $1,490 | 10 named repositories in one GitHub organization, PR checks and minimum-weight fixes |
| Business | $799 | $7,990 | 100 named repositories across up to 3 organizations, private SARIF, scan certificates and containment |
| Enterprise | Custom | Custom | Unlimited repositories and organizations, custom models, solver SDK and air-gapped deployment |

[Compare plans](https://omniforge.biz/reasoning#pricing). Sign in to the [dashboard](https://omniforge.biz/dashboard/) to connect GitHub, select repositories and manage billing. For a private repository, choose either installation method.

- On a protected main branch, use the pinned workflow from the dashboard for GitHub-hosted checks of reviewed plan files. It verifies a signed release and downloads the engine on demand with a short-lived job licence. No installation or saved key is needed.
- For pull requests and exports, store the downloaded licence as an Actions secret. Use a trusted runner and keep private plans, licences and engines out of Git. Use the separate Business engine for custom containment models.

Verify your license offline anytime: `omniforge license-status`.
