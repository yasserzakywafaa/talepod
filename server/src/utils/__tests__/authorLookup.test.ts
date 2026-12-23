import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../models/mongoDb", () => ({ DBCollectionsEnum: { users: "users" } }));

import { authorLookup } from "../authorLookup";

const publicFields = { $project: { _id: 1, name: 1, picture: 1, isPaidUser: 1 } };

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) return name === "__tests__" ? [] : sourceFiles(file);
    return file.endsWith(".ts") ? [file] : [];
  });

describe("author shown with a story", () => {
  it("reads only public fields of the user", () => {
    expect(authorLookup().$lookup.pipeline).toEqual([publicFields]);
  });

  it("can leave out authors who are not active", () => {
    expect(authorLookup({ activeOnly: true }).$lookup.pipeline).toEqual([
      { $match: { status: "active" } },
      publicFields,
    ]);
  });

  it("is the only way the server joins users into a response", () => {
    const raw = sourceFiles(path.resolve(__dirname, "../..")).filter((file) =>
      /from:\s*(DBCollectionsEnum\.users|["']users["'])/.test(readFileSync(file, "utf8")),
    );
    expect(raw.map((file) => path.basename(file))).toEqual(["authorLookup.ts"]);
  });
});
