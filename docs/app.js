// Configure your live Stripe Payment Link URLs when ready (until replaced, buttons automatically
// route to a working GitHub Pro License / Instant Trial Request form so zero links are ever broken):
const CHECKOUT_URLS = {
  "pro-monthly": "https://buy.stripe.com/REPLACE_PRO_MONTHLY",
  "pro-annual": "https://buy.stripe.com/REPLACE_PRO_ANNUAL",
};

const FALLBACK_LICENSE_URLS = {
  "pro-monthly":
    "https://github.com/OmniForge-Labs/blast-radius-action/issues/new?title=OmniForge+Pro+Org+License+Request+(%24149%2Fmo)&body=GitHub+Org+Name%3A+%0ABilling+Email%3A+%0AStack+(Terraform+%2F+CDK+%2F+K8s+RBAC)%3A+%0A",
  "pro-annual":
    "https://github.com/OmniForge-Labs/blast-radius-action/issues/new?title=OmniForge+Pro+Org+Annual+License+Request+(%241%2C490%2Fyr)&body=GitHub+Org+Name%3A+%0ABilling+Email%3A+%0AStack+(Terraform+%2F+CDK+%2F+K8s+RBAC)%3A+%0A",
};

const DEMOS = {
  kyverno: {
    cmd: "omniforge blast-radius kyverno-install.yaml --no-config --markdown",
    title: "Kyverno 5.75 MB Official Manifest (Aggregated ClusterRoles)",
    summary:
      "Most YAML scanners miss Kyverno's cluster-wide permissions because they are assembled dynamically via aggregationRule.clusterRoleSelectors. OmniForge resolves label selectors to fixpoint in 0.404 ms.",
    bullets: [
      "Caught 3 hidden cluster-wide control-plane & RBAC escalations via aggregationRule",
      "Computed exact #MHS = 128 alternative minimal remediation sets",
      "Verified minimum-cost revocation set of 7 bindings (recommended_fix_verified: true)",
      "Freeze baseline in 1 command: omniforge init-baseline kyverno.yaml -o .omniforge.toml",
    ],
    badges: ["0.404 ms solve", "5.75 MB YAML", "7 paths", "#MHS = 128"],
    output: `## OmniForge Blast-Radius & Minimal Remediation Scan — PASS

| Metric | Value |
|---|---|
| Policy Graph | kyverno.yaml [kubernetes rbac yaml] (14 nodes, 7 escalation paths) |
| Reachable Critical Targets | k8s:control-plane-takeover, k8s:rbac-escalation, k8s:secrets-exfiltration |
| Minimum Remediation Cost | 7 (7 revocations, verified=true) |
| Exact Alternative Fixes (#MHS) | 128 (3 digits) |
| Total Scan Latency | 0.404 ms |

### Detected Escalation Paths (incl. Aggregated ClusterRoles)
- SA:kyverno/kyverno-admission-controller -> k8s:control-plane-takeover (webhook mutation)
- SA:kyverno/kyverno-background-controller -> k8s:rbac-escalation (clusterrolebindings)
- SA:kyverno/kyverno-cleanup-controller   -> k8s:control-plane-takeover (webhook mutation)
- SA:kyverno/* (4 controllers)            -> k8s:secrets-exfiltration`,
  },
  argocd: {
    cmd: "omniforge blast-radius argocd-install.yaml --sarif argo.sarif --emit-cert argo.cert.json",
    title: "ArgoCD 2.09 MB Official Install Manifest",
    summary:
      "Full multi-document YAML parse across CRDs, ConfigMaps, ClusterRoles, and RoleBindings with instant SARIF 2.1.0 + zero-trust proof bundle generation.",
    bullets: [
      "13 privilege-escalation paths across 5 critical targets (incl. cluster-admin)",
      "Exact #MHS = 512 minimal hitting sets via parallel-twin kernelization",
      "Verified minimum remediation set: 9 bindings in 0.418 ms",
      "Emits 4 KB offline-auditable omniforge_mhs_cert_v1 compliance certificate",
    ],
    badges: ["0.418 ms solve", "2.09 MB YAML", "13 paths", "#MHS = 512"],
    output: `{
  "task": "blast-radius",
  "policy_graph": "argocd-install.yaml [kubernetes rbac yaml]",
  "n_nodes": 18,
  "n_escalation_paths": 13,
  "reachable_targets": [
    "k8s:cluster-admin",
    "k8s:control-plane-takeover",
    "k8s:rbac-escalation",
    "k8s:secrets-exfiltration",
    "k8s:workload-exec-compromise"
  ],
  "exact_mhs_count": "512",
  "min_remediation_cost": 9,
  "recommended_fix_verified": true,
  "total_scan_ms": 0.418
}`,
  },
  terraform: {
    cmd: "omniforge blast-radius tfplan.json --fail-on-increase --sarif iam.sarif --emit-cert iam.cert.json",
    title: "AWS Terraform PR Diff (incl. terraform-aws-modules)",
    summary:
      "Single-file prior_state vs planned_values diffing handles (known after apply) ARNs, indexed child_modules ([0] / for_each), permissions_boundary, explicit Deny/NotAction, multi-hop AssumeRole, and group membership.",
    bullets: [
      "Blocks PR with exit code 2 when new IAM escalation paths appear",
      "Resolves (known after apply) policy attachments via configuration.expressions",
      "Zero AWS credentials or cloud API calls needed — runs offline on plan JSON",
      "Weighted minimum-cost remediation respects .omniforge.toml disruption weights",
    ],
    badges: ["0.036 ms PR gate", "Exit 2 on regression", "SARIF 2.1.0", "terraform-aws-modules"],
    output: `## OmniForge Blast-Radius & Minimal Remediation Scan — FAIL

| Metric | Value |
|---|---|
| Policy Graph | aws_real_pr_head_plan.json [terraform show -json] (5 escalation paths) |
| PR Delta vs Prior State | paths: 0 -> 5, min-fix cost: 0 -> 4, added: 5 |
| Minimum Remediation Cost | 4 (4 revocations, verified=true) |
| Exact Alternative Fixes (#MHS) | 12 |
| Total Scan Latency | 0.036 ms |

### Verified Minimum Remediation Set
- Revoke aws_iam_role_policy.analytics_metrics
- Revoke aws_iam_role_policy_attachment.ci_lambda_deploy_attach
- Revoke aws_iam_role_policy.ci_assume_breakglass
- Revoke aws_iam_role_policy_attachment.auditor_iam_full`,
  },
  flux: {
    cmd: "omniforge blast-radius flux2-install.yaml --no-config --markdown",
    title: "Flux v2 GitOps Manifest (Exact Minimal Cut)",
    summary:
      "9 escalation paths across multiple controllers collapse to just 2 exact revocations — demonstrating why exact Minimal Hitting Set optimization beats noisy flat vulnerability lists.",
    bullets: [
      "9 distinct escalation paths collapse to minimum remediation cost = 2",
      "Identifies shared ClusterRoleBinding/cluster-reconciler granting cluster-admin",
      "Exact #MHS = 2 verified in 0.311 ms",
    ],
    badges: ["0.311 ms solve", "9 paths -> 2 fixes", "Zero noise"],
    output: `## OmniForge Blast-Radius & Minimal Remediation Scan — PASS

| Metric | Value |
|---|---|
| Policy Graph | flux2.yaml [kubernetes rbac yaml] (9 escalation paths) |
| Reachable Critical Targets | k8s:cluster-admin, k8s:secrets-exfiltration |
| Minimum Remediation Cost | 2 (2 revocations, verified=true) |
| Exact Alternative Fixes (#MHS) | 2 |
| Total Scan Latency | 0.311 ms |

### Verified Minimum Remediation Set
- Revoke ClusterRoleBinding/cluster-reconciler
- Revoke ClusterRoleBinding/crd-controller`,
  },
  iso26262: {
    cmd: "omniforge fault-tree avionics_fault_tree.xml --importance --emit-cert ft.ddnnf.json",
    title: "ISO 26262 / Open-PSA MEF XML Exact BigRat Fault Tree",
    summary:
      "Turnkey Open-PSA MEF XML fault-tree analyzer (AND, OR, NOT, k-out-of-n TMR voting gates) computing exact arbitrary-precision rational (BigRat) Top-Event Probability, Birnbaum, RAW, and Fussell-Vesely importance in ONE pass — zero IEEE-754 underflow even at 10^-400.",
    bullets: [
      "Native Open-PSA MEF XML parser (<opsa-mef>, <atleast min=\"2\"> TMR voting gates)",
      "Exact reduced rationals (Stein GCD) — never underflows to 0.0 at 10^-400",
      "Independently auditable d-DNNF certificate via MIT-licensed omniforge-verifier",
      "Available via single static binary, C ABI (libomniforge_ffi), and offline Python SDK",
    ],
    badges: ["1.232 ms solve", "Open-PSA XML", "Zero underflow @ 10^-400", "d-DNNF cert"],
    output: `{
  "task": "fault-tree",
  "format": "openpsa_mef_xml",
  "fault_tree": "ASIL_D_FlightControl",
  "top_gate": "TOP_LOSS_OF_CONTROL",
  "n_basic_events": 7,
  "ddnnf_nodes": 65,
  "top_probability_approx": 1.005249995994746e-09,
  "top_prob_log10": -8.997726,
  "total_ms": 1.232,
  "components": [
    {
      "event": "BUS_MAIN",
      "prob_exact": "1/100000",
      "birnbaum_approx": 9.9999999999475e-05,
      "raw_exact": "100000005249471.../100524999599474..."
    }
  ]
}`,
  },
};

function selectTab(key) {
  const d = DEMOS[key];
  if (!d) return;
  document.querySelectorAll(".tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.tab === key);
  });
  document.getElementById("term-cmd").textContent = "$ " + d.cmd;
  document.getElementById("term-output").textContent = d.output;
  document.getElementById("demo-title").textContent = d.title;
  document.getElementById("demo-summary").textContent = d.summary;
  const ul = document.getElementById("demo-bullets");
  ul.innerHTML = d.bullets.map((b) => `<li>${b}</li>`).join("");
  const badges = document.getElementById("demo-badges");
  badges.innerHTML = d.badges.map((b) => `<span class="demo-badge">${b}</span>`).join("");
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => selectTab(btn.dataset.tab));
});

document.querySelectorAll("[data-checkout]").forEach((a) => {
  const k = a.dataset.checkout;
  const raw = CHECKOUT_URLS[k];
  const url = raw && !raw.includes("REPLACE_") ? raw : FALLBACK_LICENSE_URLS[k];
  if (url) a.setAttribute("href", url);
});

selectTab("kyverno");
