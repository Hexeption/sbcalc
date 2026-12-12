import { expect, it } from "vitest";
import { DEFAULT_FORGE_SETTINGS as settings } from "@/lib/constants";
import { buildPlan } from "@/lib/craft-plan";
import { itemsData, recipes } from "@/lib/data";
import { readStorage } from "@/lib/profile";
import { glyphs, plainName } from "@/lib/skyblock-font";

const goals = [{ itemId: "GOLDEN_PLATE", quantity: 1 }];

it("removes finished forge branches and their time", () => {
  const full = buildPlan(goals, recipes, settings);
  const plan = buildPlan(
    goals,
    recipes,
    settings,
    readStorage({ sacks_counts: { REFINED_DIAMOND: 1 } }),
  );
  expect(full.materials.DIAMOND).toBe(51200);
  expect(plan.materials.DIAMOND).toBeUndefined();
  expect(full.totalForgeTime - plan.totalForgeTime).toBe(8 * 3600);
  expect(plan.steps.at(-1)?.id).toBe("GOLDEN_PLATE");
});
it("applies partial stock at each depth and overrides profile totals", () => {
  const plan = buildPlan(
    goals,
    recipes,
    settings,
    readStorage({
      sacks_counts: { ENCHANTED_DIAMOND_BLOCK: 2, ENCHANTED_DIAMOND: 10 },
    }),
    { ENCHANTED_DIAMOND_BLOCK: 1 },
  );
  expect(plan.materials.DIAMOND).toBe(150 * 160);
});
it("buys direct ingredients without forging intermediate items", () => {
  const plan = buildPlan(
    goals,
    recipes,
    settings,
    undefined,
    {},
    undefined,
    true,
  );
  expect(plan.materials.REFINED_DIAMOND).toBe(1);
  expect(plan.totalForgeTime).toBe(21600);
});
it("pools shared ingredients before spending stock and rounding batches", () => {
  const targets = ["A", "B"].map((itemId) => ({ itemId, quantity: 1 }));
  const graph = {
    A: { internalname: "A", recipe: { A1: "PART:3" } },
    B: { internalname: "B", recipe: { A1: "PART:3" } },
    PART: { internalname: "PART", recipe: { A1: "RAW:2", count: 4 } },
  };
  const plan = buildPlan(targets, graph, settings, undefined, { PART: 1 });
  expect(plan.materials.RAW).toBe(4);
  expect(plan.steps[0]).toMatchObject({ required: 6, used: 1, batches: 2 });
  expect(
    buildPlan(targets, graph, settings, undefined, { PART: 2 }).materials.RAW,
  ).toBe(2);
  expect(
    buildPlan(targets, graph, settings, undefined, {}, new Set(["A"])).materials
      .RAW,
  ).toBe(2);
});
it("renders every private-use character in item names and strips them from search", () => {
  const symbols = new Set(
    Object.values(itemsData).flatMap(
      (entry) => entry.displayname?.match(/[\ue000-\uf8ff]/gu) ?? [],
    ),
  );
  expect([...symbols].filter((char) => !glyphs.has(char))).toEqual([]);
  expect(plainName("§9\ue015 Fine Amber Gemstone")).toBe("Fine Amber Gemstone");
});
it("keeps goals separate from purchased parts in direct mode", () => {
  const plan = buildPlan(
    [...goals, { itemId: "REFINED_DIAMOND", quantity: 1 }],
    recipes,
    settings,
    undefined,
    {},
    undefined,
    true,
  );
  expect(plan.materials.REFINED_DIAMOND).toBe(1);
  expect(plan.materials.ENCHANTED_DIAMOND_BLOCK).toBe(2);
});
