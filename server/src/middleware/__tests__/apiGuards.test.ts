import express from "express";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";

// Fake auth: header x-user = "<id>:<role>".
vi.mock("../authMiddleware", () => ({
  authMiddleware: (req: any, res: any, next: any) => {
    const header = req.headers["x-user"];
    if (typeof header !== "string") return res.status(401).json({ message: "No access token provided" });
    const [id, role] = header.split(":");
    req.user = { _id: id, role };
    next();
  },
}));

import { apiGuard } from "../apiGuards";

const servers: Array<{ close: () => void }> = [];
afterEach(() => servers.splice(0).forEach((s) => s.close()));

const start = async () => {
  const app = express();
  app.use(apiGuard);
  app.all("*", (_req, res) => res.json({ ok: true }));
  const server = app.listen(0);
  servers.push(server);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return (path: string, init: { method?: string; user?: string } = {}) =>
    fetch(`${base}${path}`, {
      method: init.method ?? "GET",
      headers: init.user ? { "x-user": init.user } : {},
    }).then((r) => r.status);
};

describe("apiGuard", () => {
  it("makes every dashboard route admin-only", async () => {
    const call = await start();
    for (const [method, path] of [
      ["GET", "/api/v1/dashboard/overview/users-count"],
      ["GET", "/api/v1/dashboard/overview/stories-count"],
      ["GET", "/api/v1/dashboard/users"],
      ["GET", "/api/v1/dashboard/users/abc"],
      ["GET", "/api/v1/dashboard/users/abc/stories/count"],
      ["PUT", "/api/v1/dashboard/users/abc/role"],
      ["POST", "/api/v1/dashboard/users/block/abc"],
      ["POST", "/api/v1/dashboard/users/unblock/abc"],
      ["DELETE", "/api/v1/dashboard/users/delete/abc"],
      ["GET", "/api/v1/dashboard/stories"],
      ["DELETE", "/api/v1/dashboard/stories/delete/abc"],
      ["GET", "/API/V1/Dashboard/users"],
    ]) {
      expect(await call(path, { method })).toBe(401);
      expect(await call(path, { method, user: "u1:user" })).toBe(403);
      expect(await call(path, { method, user: "u1:admin" })).toBe(200);
      expect(await call(path, { method, user: "u1:super_admin" })).toBe(200);
    }
  });

  it("requires sign-in on every AI create route, new and legacy", async () => {
    const call = await start();
    for (const path of [
      "/api/v1/create/story",
      "/api/v1/create/story-seo",
      "/api/v1/create/story-audio",
      "/api/v1/create/images",
      "/api/v1/openai/create/story",
      "/api/v1/story-seo",
      "/api/v1/openai/create/story-audio",
      "/api/v1/openai/create/images",
    ]) {
      expect(await call(path, { method: "POST" })).toBe(401);
      expect(await call(path, { method: "POST", user: "u1:user" })).toBe(200);
    }
    expect(await call("/api/v1/create/story/abc/status")).toBe(401);
  });

  it("keeps blog generation for admins", async () => {
    const call = await start();
    for (const path of ["/api/v1/create/blog", "/api/v1/openai/create/blog"]) {
      expect(await call(path, { method: "POST", user: "u1:user" })).toBe(403);
      expect(await call(path, { method: "POST", user: "u1:admin" })).toBe(200);
    }
  });

  it("guards user story lists, leaves public story lists open", async () => {
    const call = await start();
    expect(await call("/api/v1/user-bedtime-stories")).toBe(401);
    expect(await call("/api/v1/user-bedtime-stories", { user: "u1:user" })).toBe(200);
    expect(await call("/api/v1/bedtime-stories/users", { user: "u1:user" })).toBe(403);
    expect(await call("/api/v1/bedtime-stories/users", { user: "u1:admin" })).toBe(200);
    expect(await call("/api/v1/bedtime-stories")).toBe(200);
    expect(await call("/api/v1/bedtime-stories/community")).toBe(200);
    expect(await call("/api/v1/bedtime-story/some-slug")).toBe(200);
  });

  it("guards payments except pricing reads and the webhook", async () => {
    const call = await start();
    expect(await call("/api/v1/payments/config")).toBe(200);
    expect(await call("/api/v1/payments/prices-list")).toBe(200);
    expect(await call("/api/v1/payments/products-list-with-prices")).toBe(200);
    expect(await call("/api/v1/payments/webhook", { method: "POST" })).toBe(200);
    expect(await call("/api/v1/payments/webhook")).toBe(401);
    expect(await call("/api/v1/payments/create-checkout-session", { method: "POST" })).toBe(401);
    expect(await call("/api/v1/payments/checkout-session-data")).toBe(401);
    expect(await call("/api/v1/payments/cancel-subscription", { method: "POST" })).toBe(401);
    expect(await call("/api/v1/auth/get-subscription-details")).toBe(401);
    expect(await call("/api/v1/payments/cancel-subscription", { method: "POST", user: "u1:user" })).toBe(200);
  });
});
