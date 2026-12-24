import { apply as applyApi } from "./api/index.js";
import { applySkill } from "./skill.js";
import { createWorkspaceGate } from "./trust.js";

const name = "dsh-api";

function apply(ctx) {
  const gate = createWorkspaceGate(ctx, (message) => {
    try { ctx.logger?.warn?.(`dsh-api: ${message}`); } catch {}
  });
  applySkill(ctx);
  return applyApi(ctx, gate);
}

export { apply, name };
