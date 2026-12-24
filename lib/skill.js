import { readFile } from "node:fs/promises";
import { sep } from "node:path";
import { fileURLToPath } from "node:url";

const PROVIDER_NAME = "dsh-api";
const SKILL_NAME = "dsh-api";
// Match @deepseek-ai/dsh-skill's BUNDLED_SKILL_RANK without adding a runtime dependency.
const BUNDLED_SKILL_RANK = 600;
const SKILL_DESCRIPTION =
  "Generate, update, or add test cases to dsh-api workspace files (api/collection.json and api/environments.json) so the DeepSeek Harness API panel loads them cleanly. Use when asked to create or edit API definitions, request examples, environments, assertions, or variable extractions for dsh-api.";

const SKILL_DIR_URL = new URL("../assets/dsh-api/", import.meta.url);
const SKILL_BODY_URL = new URL("../assets/dsh-api/SKILL.md", import.meta.url);

const RESOURCE_BASE = {
  kind: "directory",
  path: fileURLToPath(SKILL_DIR_URL).split(sep).join("/").replace(/\/+$/, ""),
};

const CANDIDATE = {
  name: SKILL_NAME,
  description: SKILL_DESCRIPTION,
  invocation: {
    modelInvocable: true,
    userInvocable: true,
  },
  provider: PROVIDER_NAME,
  source: "bundled",
  resourceBase: RESOURCE_BASE,
  rank: BUNDLED_SKILL_RANK,
  locator: SKILL_BODY_URL,
};

function stripFrontmatter(raw) {
  const match = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(raw);
  return match ? raw.slice(match[0].length).trim() : raw.trim();
}

export function createSkillProvider() {
  return {
    name: PROVIDER_NAME,
    list: () => Promise.resolve([CANDIDATE]),
    async get(_candidate) {
      const raw = await readFile(SKILL_BODY_URL, "utf8");
      return {
        name: CANDIDATE.name,
        description: CANDIDATE.description,
        invocation: CANDIDATE.invocation,
        provider: CANDIDATE.provider,
        source: CANDIDATE.source,
        resourceBase: RESOURCE_BASE,
        content: stripFrontmatter(raw),
      };
    },
  };
}

export function applySkill(ctx) {
  if (!ctx || typeof ctx.inject !== "function") return;
  ctx.inject(["skills"], (skillCtx) => {
    const registry = skillCtx && skillCtx.skills;
    if (!registry || typeof registry.registerProvider !== "function") return;
    skillCtx.effect(() => {
      const provider = createSkillProvider();
      const dispose = registry.registerProvider(() => provider);
      return () => {
        try { dispose?.(); } catch {}
      };
    }, "dsh-api: bundled skill");
  });
}
