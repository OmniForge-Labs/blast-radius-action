// Only the commitment is public. No GitHub credentials or checkout data are read.
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, closeSync, constants, fstatSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

function file(env) {
  if (![env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT].every(value => /^[1-9][0-9]{0,15}$/.test(value)))
    throw Error('Missing job identifiers');
  return join(env.RUNNER_TEMP, 'omniforge-public-' + env.GITHUB_RUN_ID + '-' + env.GITHUB_RUN_ATTEMPT);
}
const api = 'https://omniforge.biz/api/ci/public';

export function prepare(env) {
  if (env.PUBLIC_REPO !== 'true' || env.GITHUB_SERVER_URL !== 'https://github.com' ||
      !['push', 'workflow_dispatch', 'pull_request'].includes(env.GITHUB_EVENT_NAME))
    throw Error('Expected a public GitHub job');
  const proof = {
    repository_id: env.GITHUB_REPOSITORY_ID, run_id: env.GITHUB_RUN_ID, run_attempt: env.GITHUB_RUN_ATTEMPT,
    sha: env.GITHUB_SHA, head: env.HEAD_SHA, issued: Math.floor(Date.now() / 1000),
    nonce: randomBytes(32).toString('hex'),
  };
  const commitment = createHash('sha256').update(['omniforge-job-v1', proof.repository_id,
    proof.run_id, proof.run_attempt, proof.sha, proof.head, proof.issued, proof.nonce].join(':')).digest('hex');
  writeFileSync(file(env), JSON.stringify(proof), { mode: 0o600, flag: 'wx' });
  appendFileSync(env.GITHUB_OUTPUT, 'commitment=' + commitment + '\n');
}

export async function redeem(env, send = fetch, wait = sleep) {
  // Do not forward a symlink, arbitrary file or unexpected field from the runner.
  const path = file(env);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let proof;
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || st.size > 512 || (st.mode & 0o077) || st.nlink !== 1) throw Error('Invalid proof file');
    unlinkSync(path);
    proof = JSON.parse(readFileSync(fd, 'utf8'));
  } finally { closeSync(fd); }
  const { repository_id, run_id, run_attempt, sha, head, issued, nonce } = proof;
  if (repository_id !== env.GITHUB_REPOSITORY_ID || run_id !== env.GITHUB_RUN_ID ||
      run_attempt !== env.GITHUB_RUN_ATTEMPT || sha !== env.GITHUB_SHA || !Number.isSafeInteger(issued) ||
      typeof head !== 'string' || !/^[0-9a-f]{40}$/.test(head) ||
      typeof nonce !== 'string' || !/^[0-9a-f]{64}$/.test(nonce)) throw Error('Invalid proof');
  const body = JSON.stringify({ repository_id, run_id, run_attempt, sha, head, issued, nonce });
  // GitHub may take a few seconds to display a running step. Retry only that case.
  for (const delay of [0, 5000, 10000]) {
    if (delay) await wait(delay);
    const response = await send(api, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: { 'Content-Type': 'application/json' }, body,
    });
    if (response.status === 425) continue;
    if (!response.ok) break;
    const { license } = await response.json();
    if (typeof license !== 'string' || !/^OF3\.[\w-]+\.[\w-]{86}\.[\w-]{4412}$/.test(license)) break;
    return license;
  }
  throw Error('Public job unavailable');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === 'prepare') prepare(process.env);
    else if (process.argv[2] === 'redeem') process.stdout.write(await redeem(process.env));
    else throw Error('Invalid mode');
  } catch {
    console.error('::error::Cannot verify this public run. Check the public-proof step and scan name, then retry. See https://omniforge.biz/docs/#github-actions');
    process.exitCode = 3;
  }
}
