import { BASE_MATERIALS } from "./constants";
import { calculateOptimalForgeTime } from "./forge-time-utils";
import type { StorageSnapshot } from "./profile";
import {
  aggregateIngredients,
  getIngredientsFromRecipe,
  getRecipe,
} from "./recipe-utils";
import type { ForgeSettings, ItemListEntry, RecipesData } from "./types";

export function stockFor(id: string, storage?: StorageSnapshot) {
  const sources = Object.entries(storage ?? {})
    .map(([label, items]) => ({ label, amount: items?.[id] ?? 0 }))
    .filter((s) => s.amount > 0);
  return { sources, total: sources.reduce((sum, s) => sum + s.amount, 0) };
}

export function buildPlan(
  targets: ItemListEntry[],
  recipes: RecipesData,
  settings: ForgeSettings,
  storage?: StorageSnapshot,
  manual: Record<string, number> = {},
  checked?: Set<string>,
  direct = false,
) {
  const goals = new Map<string, number>();
  for (const { itemId, quantity } of targets)
    goals.set(itemId, (goals.get(itemId) ?? 0) + quantity);
  // Parents must contribute all demand before we round a shared ingredient to batches.
  const order: string[] = [];
  const visiting = new Set<string>();
  const graph = new Map<
    string,
    { inputs: Record<string, number>; yieldSize: number; seconds: number }
  >();
  const cycles = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id)) {
      cycles.add(id);
      return;
    }
    if (graph.has(id)) return;
    visiting.add(id);
    const entry = recipes[id];
    const recipe =
      entry && (goals.has(id) || (!direct && !BASE_MATERIALS.has(id)))
        ? getRecipe(entry)
        : undefined;
    const inputs = recipe
      ? aggregateIngredients(getIngredientsFromRecipe(recipe))
      : {};
    const seconds = recipe?.type === "forge" ? Number(recipe.forge_time) : 0;
    const yieldSize = Math.max(1, Number(recipe?.count) || 1);
    graph.set(id, { inputs, yieldSize, seconds });
    if (!direct) for (const child of Object.keys(inputs)) visit(child);
    visiting.delete(id);
    order.push(id);
  }
  for (const id of goals.keys()) visit(id);
  const demand = new Map<string, number>();
  const materials: Record<string, number> = {};
  const steps = [];
  let totalForgeTime = 0;
  for (const id of order.reverse()) {
    const node = graph.get(id);
    if (!node || checked?.has(id)) continue;
    const goal = goals.get(id) ?? 0;
    const required = direct ? 0 : (demand.get(id) ?? 0);
    if (!goal && !required) continue;
    // Goals mean new crafts. Only ingredients can be supplied from stock.
    const owned = manual[id] ?? stockFor(id, storage).total;
    const used = Math.min(required, owned);
    const remaining = goal + required - used;
    if (!Object.keys(node.inputs).length || cycles.has(id)) {
      materials[id] = goal + required;
      continue;
    }
    const batches = Math.ceil(remaining / node.yieldSize);
    const duration =
      batches && node.seconds
        ? calculateOptimalForgeTime(node.seconds, batches, settings)
        : 0;
    totalForgeTime += duration;
    steps.push({
      id,
      goal,
      required,
      used,
      owned,
      remaining,
      batches,
      duration,
      yieldSize: node.yieldSize,
    });
    if (!batches) continue;
    for (const [child, amount] of Object.entries(node.inputs)) {
      if (direct) {
        if (!checked?.has(child))
          materials[child] = (materials[child] ?? 0) + batches * amount;
      } else demand.set(child, (demand.get(child) ?? 0) + batches * amount);
    }
  }
  return {
    materials,
    steps: steps.reverse(),
    totalForgeTime,
    cycles: [...cycles],
  };
}
