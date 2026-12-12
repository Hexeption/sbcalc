"use client";

import {
  Anvil,
  ArrowDownAZ,
  ArrowRight,
  ChevronDown,
  Hammer,
  Layers3,
  Search,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatForgeTime } from "@/lib/forge-time-utils";
import { useRecipeData } from "@/lib/recipe-data-context";
import {
  aggregateIngredients,
  getIngredientsFromRecipe,
  getRecipe,
} from "@/lib/recipe-utils";
import { plainName } from "@/lib/skyblock-font";
import { getDisplayName } from "@/lib/utils";
import { ItemImage } from "./item-image";
import { MinecraftColoredText } from "./minecraft-colored-text";

const featured = [
  "HYPERION",
  "ASPECT_OF_THE_VOID",
  "GOLDEN_PLATE",
  "TERMINATOR",
  "DIVAN_HELMET",
  "JUJU_SHORTBOW",
  "ENCHANTED_DIAMOND_BLOCK",
  "GEMSTONE_GAUNTLET",
  "WARDEN_HELMET",
  "TREECAPITATOR_AXE",
  "TITANIUM_DRILL_4",
  "SUPER_COMPACTOR_3000",
  "PERFECT_JASPER_GEM",
  "ASPECT_OF_THE_END",
  "REFINED_DIAMOND",
  "POWER_WITHER_CHESTPLATE",
  "RANCHERS_BOOTS",
  "DRILL_ENGINE",
  "YETI_SWORD",
  "FLORID_ZOMBIE_SWORD",
];
const filters = [
  { name: "All", icon: Layers3 },
  { name: "Crafting", icon: Hammer },
  { name: "Forge", icon: Anvil },
] as const;
const pageSize = 20;

export function RecipeBrowser({
  saved,
  favourites,
  toggle,
  select,
  adding,
  cancel,
}: {
  saved: boolean;
  favourites: Set<string>;
  toggle: (id: string) => void;
  select: (id: string) => void;
  adding: boolean;
  cancel: () => void;
}) {
  const { recipes, itemsData } = useRecipeData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("All");
  const [order, setOrder] = useState("Featured");
  const [limit, setLimit] = useState(pageSize);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        input.current?.closest("[hidden]") ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.querySelector('[role="dialog"]') ||
        event.target instanceof HTMLInputElement
      )
        return;
      event.preventDefault();
      input.current?.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const catalog = useMemo(
    () =>
      Object.entries(recipes)
        .map(([id, entry]) => {
          const label = getDisplayName(entry, id, itemsData);
          const name = plainName(label);
          const rank = featured.indexOf(id);
          const recipe = getRecipe(entry);
          const forge = recipe?.type === "forge";
          return {
            id,
            label,
            name,
            rank: rank < 0 ? featured.length : rank,
            method: forge ? "Forge" : "Crafting",
            seconds: forge ? Number(recipe.forge_time) : 0,
            search: `${name} ${id.replaceAll("_", " ")}`.toLowerCase(),
          };
        })
        .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)),
    [recipes, itemsData],
  );

  const tokens = query.trim().toLowerCase().split(/[ _]+/);
  const results = catalog.filter(
    (item) =>
      (!saved || favourites.has(item.id)) &&
      (filter === "All" || filter === item.method) &&
      tokens.every((t) => item.search.includes(t)),
  );
  if (order === "Name") results.sort((a, b) => a.name.localeCompare(b.name));
  if (order === "Time") results.sort((a, b) => b.seconds - a.seconds);
  const first = results[0];

  return (
    <>
      <section className="workshop-hero">
        <div className="hero-copy">
          <h1>
            {adding ? (
              "Add to your plan"
            ) : saved ? (
              "Favourite recipes"
            ) : (
              <>
                Plan your next <span>craft</span>
              </>
            )}
          </h1>
          <p>
            {adding
              ? "Choose a recipe to combine its materials with your plan."
              : saved
                ? "Your starred recipes, saved on this device."
                : "Calculate materials, check your storage and plan forge time."}
          </p>
          <div className="recipe-search">
            <Search size={21} />
            <input
              ref={input}
              aria-label="Search recipes"
              placeholder={
                saved
                  ? "Search favourites…"
                  : `Search ${catalog.length.toLocaleString("en-US")} recipes…`
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(pageSize);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && first && !e.nativeEvent.isComposing)
                  select(first.id);
                if (e.key === "Escape") {
                  setQuery("");
                  input.current?.blur();
                }
              }}
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  input.current?.focus();
                }}
              >
                <X size={18} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          {adding && (
            <button
              className="mt-3 text-sm underline"
              type="button"
              onClick={cancel}
            >
              Back to plan
            </button>
          )}
        </div>
      </section>
      <section className="mt-8">
        <div className="catalog-tools">
          <h2 className="section-title">
            {query ? "Search results" : saved ? "Favourites" : "Recipe book"}{" "}
            <span aria-live="polite">
              {results.length.toLocaleString("en-US")}
            </span>
          </h2>
          <div className="segmented">
            {filters.map(({ name, icon: Icon }) => (
              <button
                type="button"
                key={name}
                aria-pressed={filter === name}
                onClick={() => {
                  setFilter(name);
                  setLimit(pageSize);
                }}
              >
                <Icon size={15} />
                {name}
              </button>
            ))}
          </div>
          <label className="order-select">
            <ArrowDownAZ size={16} />
            <select
              aria-label="Sort recipes"
              value={order}
              onChange={(e) => {
                setOrder(e.target.value);
                setLimit(pageSize);
              }}
            >
              <option value="Featured">Featured</option>
              <option value="Name">Name A–Z</option>
              <option value="Time">Forge time</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className="recipe-grid">
          {results
            .slice(0, limit)
            .map(({ id, label, name, seconds, method }) => {
              const entry = recipes[id];
              const recipe = entry && getRecipe(entry);
              const count = recipe
                ? Object.keys(
                    aggregateIngredients(getIngredientsFromRecipe(recipe)),
                  ).length
                : 0;
              const isSaved = favourites.has(id);
              const ForgeIcon = method === "Forge" ? Anvil : Hammer;
              return (
                <article className="recipe-tile" key={id}>
                  <button
                    type="button"
                    className="tile-main"
                    onClick={() => select(id)}
                    aria-label={`${adding ? "Add" : "Plan"} ${name}`}
                  >
                    <span className="tile-art" data-rarity={label.slice(1, 2)}>
                      <ItemImage
                        entry={entry}
                        internalname={id}
                        alt=""
                        width={42}
                        height={42}
                        style={{ background: "transparent" }}
                      />
                    </span>
                    <span className="min-w-0">
                      <MinecraftColoredText
                        text={label}
                        className="tile-name"
                      />
                      <span className="tile-caption">
                        <ForgeIcon size={13} />
                        {method}
                        <span>·</span>
                        {seconds
                          ? formatForgeTime(seconds).replace(/ 0[hm]$/, "")
                          : `${count} ${count === 1 ? "part" : "parts"}`}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="tile-star"
                    aria-label={`${isSaved ? "Unstar" : "Star"} ${name}`}
                    aria-pressed={isSaved}
                    onClick={() => toggle(id)}
                  >
                    <Star size={16} fill={isSaved ? "currentColor" : "none"} />
                  </button>
                </article>
              );
            })}
        </div>
        {!results.length && (
          <div className="py-16 text-center text-muted-foreground text-sm">
            {saved && !favourites.size ? (
              <>
                <Star className="mx-auto mb-3" />
                Star a recipe in the recipe book to keep it here.
              </>
            ) : (
              <>
                No matching recipes.{" "}
                <button
                  type="button"
                  className="text-primary underline"
                  onClick={() => {
                    setFilter("All");
                    setQuery("");
                  }}
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        )}
        {limit < results.length && (
          <button
            className="soft-action mx-auto mt-6"
            type="button"
            onClick={() => setLimit(limit + pageSize)}
          >
            Show more recipes <ArrowRight size={15} />
          </button>
        )}
      </section>
    </>
  );
}
