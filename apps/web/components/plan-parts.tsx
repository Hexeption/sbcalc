"use client";
import { Anvil, Check, Hammer, RotateCcw } from "lucide-react";
import type { buildPlan } from "@/lib/craft-plan";
import { stockFor } from "@/lib/craft-plan";
import { formatForgeTime } from "@/lib/forge-time-utils";
import type { StorageSnapshot } from "@/lib/profile";
import { useRecipeData } from "@/lib/recipe-data-context";
import { plainName } from "@/lib/skyblock-font";
import { getDisplayName } from "@/lib/utils";
import { ItemImage } from "./item-image";
import { MinecraftColoredText } from "./minecraft-colored-text";

export type StockControls = {
  storage?: StorageSnapshot;
  manual: Record<string, number>;
  edit: (id: string, value?: number) => void;
};

export function OwnedInput({
  id,
  name,
  storage,
  manual,
  edit,
}: StockControls & { id: string; name: string }) {
  const { total } = stockFor(id, storage);
  return (
    <div className="owned-control flex gap-1.5 items-center text-xs text-muted-foreground">
      Owned
      <input
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        aria-label={`Owned ${plainName(name)}`}
        placeholder={String(total)}
        value={manual[id] ?? ""}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          if (e.target.value === "") edit(id);
          else if (Number.isSafeInteger(n) && n >= 0) edit(id, n);
        }}
        className="w-24 border rounded-md bg-background text-foreground placeholder:text-muted-foreground px-2 py-1.5 text-right tabular-nums"
      />
      {manual[id] != null && (
        <button
          type="button"
          aria-label={`Reset ${plainName(name)}`}
          onClick={() => edit(id)}
        >
          <RotateCcw className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function PlanParts({
  steps,
  ...controls
}: StockControls & { steps: ReturnType<typeof buildPlan>["steps"] }) {
  const { recipes, itemsData } = useRecipeData();
  return (
    <section className="border rounded-2xl bg-card overflow-hidden">
      <div className="px-5 py-4 border-b">
        <h3 className="font-semibold">Crafting order</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Work from top to bottom. Enter the total you own to skip finished
          parts and their ingredients.
        </p>
      </div>
      <ol className="divide-y divide-border/60">
        {steps.map(
          (
            {
              id,
              goal,
              required,
              used,
              remaining,
              duration,
              batches,
              yieldSize,
            },
            i,
          ) => {
            const name = getDisplayName(recipes[id], id, itemsData);
            const Icon = remaining ? (duration ? Anvil : Hammer) : Check;
            const { sources } = stockFor(id, controls.storage);
            return (
              <li
                key={id}
                className="craft-step flex items-center flex-wrap gap-3 px-5 py-3"
              >
                <span className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <ItemImage
                  internalname={id}
                  entry={recipes[id]}
                  alt=""
                  width={32}
                  height={32}
                />
                <div className="step-info flex-1 min-w-36">
                  <MinecraftColoredText
                    text={name}
                    className="text-sm font-semibold"
                  />
                  <p className="text-xs text-muted-foreground">
                    {(required + goal).toLocaleString()} needed ·{" "}
                    {used.toLocaleString()} supplied
                    {goal > 0 ? ` · ${goal} new` : ""}
                  </p>
                  {required > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {controls.manual[id] != null
                        ? "Manual total"
                        : sources
                            .map(
                              (s) => `${s.label} ${s.amount.toLocaleString()}`,
                            )
                            .join(" · ")}
                    </p>
                  )}
                </div>
                {required > 0 && (
                  <OwnedInput id={id} name={name} {...controls} />
                )}
                <div className="step-total min-w-28 text-right">
                  <div className="flex items-center justify-end gap-1.5 text-sm font-semibold text-primary">
                    <Icon className="size-4" />
                    {remaining
                      ? (duration ? "Forge " : "Craft ") +
                        (batches * yieldSize).toLocaleString()
                      : "Ready"}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {duration
                      ? formatForgeTime(duration)
                      : yieldSize > 1 && batches
                        ? `${batches} batches`
                        : ""}
                  </span>
                </div>
              </li>
            );
          },
        )}
      </ol>
      {!steps.length && (
        <p className="p-5 text-sm text-muted-foreground">
          No crafting steps remaining.
        </p>
      )}
    </section>
  );
}
