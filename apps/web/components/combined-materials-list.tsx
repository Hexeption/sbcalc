"use client";

import { Clipboard } from "lucide-react";
import { useEffect, useState } from "react";
import { ItemImage } from "@/components/item-image";
import { MinecraftColoredText } from "@/components/minecraft-colored-text";
import { trackBaseRequirementsView } from "@/lib/analytics";
import { stockFor } from "@/lib/craft-plan";
import { useRecipeData } from "@/lib/recipe-data-context";
import { getDisplayName } from "@/lib/utils";
import { OwnedInput, type StockControls } from "./plan-parts";

export function CombinedMaterialsList(
  props: StockControls & {
    singleItem: string | null;
    multiplier: number;
    baseRequirements: Record<string, number>;
  },
) {
  const { baseRequirements } = props;
  const { recipes, itemsData } = useRecipeData();

  const { storage, singleItem, multiplier } = props;
  const [missingOnly, setMissingOnly] = useState(false);
  const rows = Object.entries(baseRequirements)
    .map(([id, count]) => {
      const { sources, total } = stockFor(id, storage);
      const owned = props.manual[id] ?? total;
      return { id, count, sources, owned, missing: Math.max(0, count - owned) };
    })
    .sort((a, b) => b.missing - a.missing);
  const ready = rows.filter((r) => !r.missing).length;
  useEffect(() => {
    if (singleItem && rows.length)
      trackBaseRequirementsView(singleItem, rows.length, multiplier);
  }, [singleItem, rows.length, multiplier]);
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm">
      <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-3 border-b border-border/40">
        <div className="flex items-center gap-2">
          <Clipboard className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm">
            {singleItem ? "Shopping list" : "Combined shopping list"}
          </h3>
        </div>
      </div>
      <div className="p-4">
        {rows.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="flex flex-wrap gap-2 justify-between text-sm">
              <span>
                {ready} of {rows.length} materials covered
              </span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={missingOnly}
                  onChange={(e) => setMissingOnly(e.target.checked)}
                />
                Missing only
              </label>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${(100 * ready) / (rows.length || 1)}%` }}
              />
            </div>
            {Object.values(storage ?? {}).includes(null) && (
              <p className="text-xs text-muted-foreground">
                Estimate based on available storage only.
              </p>
            )}
          </div>
        )}
        {!rows.length ? (
          <p className="text-sm text-muted-foreground">No materials required</p>
        ) : (
          missingOnly &&
          ready === rows.length && (
            <p className="text-sm text-center py-4">
              All listed materials are covered.
            </p>
          )
        )}
        <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
          {rows
            .filter((row) => !missingOnly || row.missing)
            .map(({ id, count, owned, missing, sources }) => {
              const entry = recipes[id] || itemsData[id];
              const name = getDisplayName(entry, id, itemsData);
              return (
                <div
                  key={id}
                  className="rounded-lg border border-border/60 bg-card p-3 space-y-2"
                >
                  <div className="flex items-center gap-3">
                    <ItemImage
                      entry={entry}
                      internalname={id}
                      alt=""
                      width={28}
                      height={28}
                    />
                    <div className="min-w-0 flex-1">
                      <MinecraftColoredText
                        text={name}
                        className="text-sm font-medium block break-words"
                        title={name.replace(/§./g, "")}
                      />
                    </div>
                    <span
                      className={
                        missing
                          ? "text-primary font-semibold text-sm tabular-nums"
                          : "text-emerald-600 dark:text-emerald-400 text-sm font-semibold"
                      }
                    >
                      {missing ? `${missing.toLocaleString()} left` : "Ready"}
                    </span>
                  </div>
                  <OwnedInput {...props} name={name} id={id} />
                  <div className="text-xs text-muted-foreground leading-relaxed tabular-nums">
                    <div>
                      {owned.toLocaleString()} owned · {count.toLocaleString()}{" "}
                      required
                    </div>
                    {props.manual[id] != null
                      ? "Manual total"
                      : sources
                          .map((s) => `${s.label} ${s.amount.toLocaleString()}`)
                          .join(" · ")}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
