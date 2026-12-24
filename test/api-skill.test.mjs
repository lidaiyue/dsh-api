import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { applySkill, createSkillProvider } from "../lib/skill.js";
import { sanitizeCollection, sanitizeEnvironments } from "../lib/api/store.js";

test("bundled skill provider lists and loads dsh-api SKILL.md without frontmatter", async () => {
  const provider = createSkillProvider();
  assert.equal(provider.name, "dsh-api");

  const candidates = await provider.list();
  assert.equal(candidates.length, 1);
  const candidate = candidates[0];
  assert.equal(candidate.name, "dsh-api");
  assert.equal(candidate.provider, "dsh-api");
  assert.equal(candidate.source, "bundled");
  assert.equal(candidate.rank, 600);
  assert.deepEqual(candidate.invocation, { modelInvocable: true, userInvocable: true });
  assert.equal(candidate.resourceBase.kind, "directory");
  assert.ok(candidate.description.length > 0);

  const loaded = await provider.get(candidate);
  assert.equal(loaded.name, "dsh-api");
  assert.equal(loaded.content.startsWith("---"), false);
  assert.match(loaded.content, /api\/collection\.json/);
  assert.match(loaded.content, /api\/environments\.json/);
  assert.match(loaded.content, /api\/environments\.local\.json/);
  assert.match(loaded.content, /sanitizeCollection/);

  const storePath = join(candidate.resourceBase.path, "../../lib/api/store.js");
  const mod = await import(storePath);
  assert.equal(typeof mod.sanitizeCollection, "function");
  assert.equal(typeof mod.sanitizeEnvironments, "function");
});

test("JSON examples inside SKILL.md pass store sanitization", async () => {
  const raw = await readFile(new URL("../assets/dsh-api/SKILL.md", import.meta.url), "utf8");
  const blocks = [...raw.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 2);

  const collection = sanitizeCollection(blocks[0]);
  assert.equal(collection.version, 1);
  assert.equal(collection.interfaces.length, 1);
  assert.equal(collection.cases.length, 1);
  assert.equal(collection.cases[0].assertions.length, 4);
  assert.equal(collection.cases[0].extract.length, 1);

  const envs = sanitizeEnvironments(blocks[1]);
  assert.equal(envs.version, 1);
  assert.equal(envs.environments.length, 1);
  assert.equal(envs.environments[0].id, "env_dev");
});

test("applySkill registers and disposes via ctx.inject(['skills'])", async () => {
  let registered = null;
  let disposed = false;
  let effectCleanup = null;

  const ctx = {
    inject(deps, fn) {
      assert.deepEqual(deps, ["skills"]);
      fn({
        skills: {
          registerProvider(factory) {
            registered = factory();
            return () => { disposed = true; };
          },
        },
        effect(fn2) {
          effectCleanup = fn2();
        },
      });
    },
  };

  applySkill(ctx);
  assert.ok(registered);
  assert.equal(registered.name, "dsh-api");
  assert.equal(disposed, false);

  effectCleanup();
  assert.equal(disposed, true);

  // Gracefully handles contexts without skills service or inject helper.
  applySkill({});
  applySkill({ inject(_deps, fn) { fn({}); } });
});
