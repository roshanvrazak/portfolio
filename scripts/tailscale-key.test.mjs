import assert from "node:assert/strict";
import test from "node:test";
import { createDeploymentKey } from "./tailscale-key.mjs";

test("exchanges the explicit OAuth pair and creates a narrowly configured ephemeral key", async () => {
  const calls = [];
  const key = await createDeploymentKey(" client-id\n", " client-secret\n", async (url, options) => {
    calls.push({ url, options });
    return Response.json(calls.length === 1
      ? { access_token: "private-access-token" }
      : { key: "tskey-auth-test-value" });
  });
  assert.equal(key, "tskey-auth-test-value");
  assert.equal(calls[0].options.body.get("client_id"), "client-id");
  assert.equal(calls[0].options.body.get("client_secret"), "client-secret");
  assert.equal(calls[1].options.headers.Authorization, "Bearer private-access-token");
  assert.equal(calls[1].url, "https://api.tailscale.com/api/v2/tailnet/-/keys");
  const body = JSON.parse(calls[1].options.body);
  assert.deepEqual(body.capabilities.devices.create, {
    reusable: false, ephemeral: true, preauthorized: true, tags: ["tag:portfolio-deploy"],
  });
  assert.equal(body.expirySeconds, 600);
});

test("separates OAuth rejection from auth-key authorization failure without leaking response bodies", async () => {
  await assert.rejects(
    createDeploymentKey("id", "secret", async () => new Response("sensitive-server-message", { status: 401 })),
    error => {
      assert.match(error.message, /OAuth exchange failed \(HTTP 401\)/);
      assert(!error.message.includes("sensitive-server-message"));
      return true;
    },
  );
  let requests = 0;
  await assert.rejects(
    createDeploymentKey("id", "secret", async () => ++requests === 1
      ? Response.json({ access_token: "token" })
      : new Response("sensitive-server-message", { status: 403 })),
    /auth-key creation failed \(HTTP 403\)/,
  );
});

test("rejects missing credentials, missing tokens and unsafe auth-key values", async () => {
  await assert.rejects(createDeploymentKey("", "secret"), /required/);
  await assert.rejects(createDeploymentKey("id", "secret", async () => Response.json({})), /no access token/);
  let requests = 0;
  await assert.rejects(
    createDeploymentKey("id", "secret", async () => Response.json(++requests === 1
      ? { access_token: "token" }
      : { key: "tskey-auth-test\nINJECTED=value" })),
    /no valid device auth key/,
  );
});
