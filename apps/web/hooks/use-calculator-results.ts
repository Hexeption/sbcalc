import { useMemo } from "react";
import { buildPlan } from "@/lib/craft-plan";
import type { StorageSnapshot } from "@/lib/profile";
import { useRecipeData } from "@/lib/recipe-data-context";
import type { ForgeSettings, ItemListEntry } from "@/lib/types";

export function useCalculatorResults(
  targets: ItemListEntry[],
  settings: ForgeSettings,
  storage: StorageSnapshot | undefined,
  manual: Record<string, number>,
  checked: Set<string> | undefined,
  direct: boolean,
) {
  const { recipes } = useRecipeData();
  return useMemo(
    () =>
      buildPlan(targets, recipes, settings, storage, manual, checked, direct),
    [targets, recipes, settings, storage, manual, checked, direct],
  );
}
