import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export async function createDeploymentKey(clientId, clientSecret, fetchImpl = fetch) {
  if (!clientId?.trim() || !clientSecret?.trim()) {
    throw new Error("Tailscale OAuth Client ID and Client secret are required.");
  }
  async function request(url, options, stage) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...options,
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new Error(`Tailscale ${stage}: network request failed.`);
    }
    if (!response.ok) {
      throw new Error(`Tailscale ${stage} failed (HTTP ${response.status}). ${
        stage === "OAuth exchange"
          ? "Check the matching Client ID and Client secret."
          : "Check Auth Keys Write permission and authorization for tag:portfolio-deploy."
      }`);
    }
    const result = await response.json().catch(() => null);
    if (!result) throw new Error(`Tailscale ${stage}: invalid response.`);
    return result;
  }
  const token = await request("https://api.tailscale.com/api/v2/oauth/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId.trim(),
      client_secret: clientSecret.trim(),
    }),
  }, "OAuth exchange");
  if (typeof token.access_token !== "string" || !token.access_token) {
    throw new Error("Tailscale OAuth exchange returned no access token.");
  }
  const auth = await request("https://api.tailscale.com/api/v2/tailnet/-/keys", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      capabilities: {
        devices: {
          create: {
            reusable: false,
            ephemeral: true,
            preauthorized: true,
            tags: ["tag:portfolio-deploy"],
          },
        },
      },
      expirySeconds: 600,
      description: "GitHub Actions portfolio deployment",
    }),
  }, "auth-key creation");
  if (typeof auth.key !== "string" || !/^tskey-auth-[A-Za-z0-9_-]+$/.test(auth.key)) {
    throw new Error("Tailscale returned no valid device auth key.");
  }
  return auth.key;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.env.GITHUB_ENV || process.env.GITHUB_ACTIONS !== "true") {
      throw new Error("This helper must run inside GitHub Actions.");
    }
    const key = await createDeploymentKey(
      process.env.TS_OAUTH_CLIENT_ID,
      process.env.TS_OAUTH_SECRET,
    );
    // Register the mask before passing the key to the next step. Never log
    // API response bodies or store the OAuth access token in the environment.
    console.log(`::add-mask::${key}`);
    appendFileSync(process.env.GITHUB_ENV, `TAILSCALE_AUTHKEY=${key}\n`);
    console.log("Created a single-use, ephemeral, tagged auth key (expires in 10 minutes).");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
