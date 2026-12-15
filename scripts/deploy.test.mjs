import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { deploymentPayload, requestDeployment } from "./deploy.mjs";

test("payload always targets main and uses a validated full SHA", () => {
  const sha = "a".repeat(40);
  assert.deepEqual(deploymentPayload(sha), {
    ref: "refs/heads/main",
    head_commit: { id: sha, message: `GitHub Actions deployment: ${sha}` },
    commits: [],
  });
  assert.throws(() => deploymentPayload("$(echo unsafe)"));
});

test("posts a GitHub push payload and requires explicit Dokploy acknowledgement", async () => {
  let status = 200;
  let message = "Application deployed successfully";
  let requests = 0;
  const server = createServer(async (req, res) => {
    requests++;
    assert.equal(req.method, "POST");
    assert.equal(req.headers["x-github-event"], "push");
    let body = "";
    for await (const chunk of req) body += chunk;
    assert.equal(JSON.parse(body).ref, "refs/heads/main");
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/deploy/test-secret`;
  const payload = deploymentPayload("b".repeat(40));
  try {
    await requestDeployment(url, payload);
    message = "Not actually queued";
    await assert.rejects(requestDeployment(url, payload), /did not confirm/);
    for (status of [400, 404, 500]) {
      await assert.rejects(requestDeployment(url, payload), new RegExp(`HTTP ${status}`));
    }
    status = 301;
    await assert.rejects(requestDeployment(url, payload), /Cannot reach|HTTP 301/);
    assert.equal(requests, 6, "each invocation sends once; no duplicate-trigger retries");
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test("invalid webhooks fail without leaking their values", async () => {
  for (const url of [undefined, "secret-value", "ftp://example.com/api/deploy/secret", "https://example.com/?secret=value"]) {
    await assert.rejects(requestDeployment(url, {}), error => {
      assert(!error.message.includes("secret-value"));
      assert(!error.message.includes("secret=value"));
      return true;
    });
  }
});
