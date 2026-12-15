import { pathToFileURL } from "node:url";

export function deploymentPayload(sha) {
  if (!/^[a-f0-9]{40}$/.test(sha ?? "")) {
    throw new Error("A full Git commit SHA is required.");
  }
  return {
    ref: "refs/heads/main",
    head_commit: { id: sha, message: `GitHub Actions deployment: ${sha}` },
    commits: [],
  };
}

export async function requestDeployment(webhook, payload) {
  let url;
  try {
    url = new URL(webhook);
  } catch {
    throw new Error("DOKPLOY_WEBHOOK_URL is missing or invalid.");
  }
  if (!["http:", "https:"].includes(url.protocol) ||
      !/^\/api\/deploy\/[A-Za-z0-9_-]+$/.test(url.pathname) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error("DOKPLOY_WEBHOOK_URL must be a Dokploy deployment webhook.");
  }
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-GitHub-Event": "push" },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    // Never include the secret-bearing URL in errors. Do not retry a request
    // that may already have queued a deployment.
    throw new Error("Cannot reach the Dokploy webhook. Check Tailscale connectivity.");
  }
  if (response.status !== 200) {
    throw new Error(`Dokploy rejected the deployment (HTTP ${response.status}).`);
  }
  const result = await response.json().catch(() => null);
  if (result?.message !== "Application deployed successfully") {
    throw new Error("Dokploy did not confirm the deployment request.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    // The payload is intentionally static apart from the SHA; no commit message
    // or other untrusted GitHub event text is interpolated into a shell.
    const payload = deploymentPayload(process.env.GITHUB_SHA);
    await requestDeployment(process.env.DOKPLOY_WEBHOOK_URL, payload);
    const summary = "Dokploy queued the deployment of main. Check Dokploy Deployments for build/rollout completion.\n";
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY) {
      const { appendFileSync } = await import("node:fs");
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
