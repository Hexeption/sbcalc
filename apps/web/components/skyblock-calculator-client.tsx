"use client";

import { SiGithub } from "@icons-pack/react-simple-icons";
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Hammer,
  Layers3,
  ListTree,
  PackageCheck,
  Plus,
  ShoppingBag,
  Timer,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useCalculatorResults } from "@/hooks/use-calculator-results";
import { useRecipeTreeExpansion } from "@/hooks/use-recipe-tree-expansion";
import { useSharedRecipe } from "@/hooks/use-shared-recipe";
import { useSharedRecipeLoader } from "@/hooks/use-shared-recipe-loader";
import { useCalculatorStore } from "@/lib/calculator-store";
import { formatForgeTime } from "@/lib/forge-time-utils";
import type { StorageSnapshot } from "@/lib/profile";
import { useRecipeData } from "@/lib/recipe-data-context";
import type { ItemListEntry } from "@/lib/types";
import { getDisplayName } from "@/lib/utils";
import { ChangelogDialog } from "./changelog-dialog";
import { CombinedMaterialsList } from "./combined-materials-list";
import { CraftingTreeSingle } from "./crafting-tree-single";
import { HeaderBar, Preferences, type View } from "./header-bar";
import { ItemImage } from "./item-image";
import { ItemListManager } from "./item-list-manager";
import { MinecraftColoredText } from "./minecraft-colored-text";
import { PlanParts } from "./plan-parts";
import { RecipeBrowser } from "./recipe-browser";
import { ShareRecipeDialog } from "./share-recipe-dialog";

const sections = [
  { key: "steps", name: "Steps", icon: Hammer },
  { key: "materials", name: "Materials", icon: ShoppingBag },
  { key: "tree", name: "Recipe tree", icon: ListTree },
] as const;
const savedKey = "sbcalc_favourites";

export function SkyblockCalculatorClient() {
  const {
    mode,
    setMode,
    selectedItem,
    setSelectedItem,
    multiplier,
    setMultiplier,
    itemList,
    setItemList,
    multiTreeSelectedItem,
    setMultiTreeSelectedItem,
    materialDepth,
    setMaterialDepth,
    settings,
    updateSettings,
    getRecipeState,
    hydrate,
    todoMode,
    checkedItems,
    toggleTodoMode,
    toggleChecked,
  } = useCalculatorStore();
  const { recipes, itemsData } = useRecipeData();
  const { sharedState } = useSharedRecipe();
  const [view, setView] = useState<View>("browse");
  const [section, setSection] =
    useState<(typeof sections)[number]["key"]>("steps");
  const [storage, setStorage] = useState<StorageSnapshot>();
  const [manual, setManual] = useState<Record<string, number>>({});
  const [favourites, setFavourites] = useState(new Set<string>());
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    hydrate();
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(savedKey) ?? "[]");
      if (Array.isArray(ids))
        setFavourites(new Set(ids.filter((id) => typeof id === "string")));
    } catch {}
  }, [hydrate]);
  const loaderActions = useMemo(
    () => ({
      setMode,
      setSelectedItem,
      setMultiplier,
      setItemList,
      updateSettings,
    }),
    [setMode, setSelectedItem, setMultiplier, setItemList, updateSettings],
  );
  useSharedRecipeLoader(sharedState, loaderActions);
  useEffect(() => {
    if (sharedState) setView("plan");
  }, [sharedState]);

  const targets = useMemo(
    () =>
      mode === "multi"
        ? itemList
        : selectedItem
          ? [{ itemId: selectedItem, quantity: multiplier }]
          : [],
    [mode, itemList, selectedItem, multiplier],
  );
  const active =
    targets.find((t) => t.itemId === multiTreeSelectedItem) ?? targets[0];
  const tree = useRecipeTreeExpansion(active?.itemId ?? null);
  const direct = Number.isFinite(materialDepth);
  const { materials, steps, totalForgeTime, cycles } = useCalculatorResults(
    targets,
    settings,
    storage,
    manual,
    todoMode ? checkedItems : undefined,
    direct,
  );
  const controls = {
    storage,
    manual,
    edit: (id: string, value?: number) =>
      setManual((prev) => {
        const next = { ...prev };
        if (value === undefined) delete next[id];
        else next[id] = value;
        return next;
      }),
  };

  function navigate(next: View) {
    setView(next);
    if (next === "plan") setAdding(false);
    window.scrollTo(0, 0);
  }
  function toggle(id: string) {
    const next = new Set(favourites);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavourites(next);
    try {
      localStorage.setItem(savedKey, JSON.stringify([...next]));
    } catch {
      toast.error("Favourites could only be saved for this session.");
    }
  }
  function changeGoals(items: ItemListEntry[]) {
    const first = items[0];
    if (items.length > 1) {
      setMode("multi");
      setItemList(items);
    } else {
      setMode("single");
      setSelectedItem(first?.itemId ?? null);
      setMultiplier(first?.quantity ?? 1);
    }
    if (!first && todoMode) toggleTodoMode();
  }
  function select(id: string) {
    const item = { itemId: id, quantity: 1 };
    if (adding) {
      const exists = targets.some((t) => t.itemId === id);
      changeGoals(
        exists
          ? targets.map((t) =>
              t.itemId === id
                ? { ...t, quantity: Math.min(999999, t.quantity + 1) }
                : t,
            )
          : [...targets, item],
      );
    } else if (!targets.some((t) => t.itemId === id)) {
      if (targets.length) {
        toast("Started a new plan", {
          action: {
            label: "Undo",
            onClick: () => {
              changeGoals(targets);
              navigate("plan");
            },
          },
        });
      }
      changeGoals([item]);
      if (todoMode) toggleTodoMode();
    }
    setMultiTreeSelectedItem(id);
    setSection("steps");
    navigate("plan");
  }
  const remainingSteps = steps.filter((s) => s.remaining).length;
  const reused = steps.reduce((n, s) => n + s.used, 0);
  const single = targets.length === 1 ? active?.itemId : null;

  return (
    <div className="workshop min-h-dvh flex flex-col">
      <HeaderBar
        view={view}
        navigate={navigate}
        count={targets.length}
        onStorage={(value) => {
          setStorage(value);
          setManual({});
        }}
      />
      <main className="workshop-width grow py-6 md:py-8">
        <div hidden={view === "plan"}>
          <RecipeBrowser
            key={view === "saved" ? "saved" : adding ? "adding" : "catalog"}
            saved={view === "saved"}
            favourites={favourites}
            toggle={toggle}
            select={select}
            adding={adding}
            cancel={() => navigate("plan")}
          />
        </div>
        {view === "plan" &&
          (!active ? (
            <section className="workshop-hero">
              <div className="hero-copy">
                <h1>
                  My <span>plan</span>
                </h1>
                <p>
                  Choose your first recipe to see materials and crafting steps.
                </p>
                <button
                  className="connect-btn"
                  type="button"
                  onClick={() => navigate("browse")}
                >
                  <BookOpen size={17} />
                  Browse recipes
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="flex items-center justify-between mb-5">
                <button
                  className="text-sm text-muted-foreground flex items-center gap-2 hover:text-primary"
                  type="button"
                  onClick={() => navigate("browse")}
                >
                  <ArrowLeft size={16} />
                  Recipe book
                </button>
                <ShareRecipeDialog
                  recipeState={{
                    recipes: getRecipeState(),
                    forgeSettings: settings,
                  }}
                />
              </div>
              <section className="plan-banner">
                <div className="flex items-center gap-4">
                  <div className="goal-icon">
                    {single ? (
                      <ItemImage
                        entry={recipes[single]}
                        internalname={single}
                        alt=""
                        width={48}
                        height={48}
                        style={{ background: "transparent" }}
                      />
                    ) : (
                      <Layers3 size={32} />
                    )}
                  </div>
                  <div>
                    <p className="eyebrow">My crafting plan</p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold">
                      {single ? (
                        <>
                          <MinecraftColoredText
                            text={getDisplayName(
                              recipes[single],
                              single,
                              itemsData,
                            )}
                          />{" "}
                          × {active.quantity.toLocaleString()}
                        </>
                      ) : (
                        `${targets.length} recipes`
                      )}
                    </h1>
                  </div>
                </div>
                <div className="plan-stats">
                  <span>
                    <ClipboardList />
                    {remainingSteps} {remainingSteps === 1 ? "step" : "steps"}{" "}
                    left
                  </span>
                  <span>
                    <PackageCheck />
                    {reused.toLocaleString()} {reused === 1 ? "part" : "parts"}{" "}
                    reused
                  </span>
                  <span>
                    <Timer />
                    {formatForgeTime(totalForgeTime)} forge time
                  </span>
                </div>
              </section>
              <div className="plan-layout">
                <aside className="min-w-0">
                  <section className="plan-panel">
                    <ItemListManager
                      items={targets}
                      onItemsChange={changeGoals}
                      selectedItemId={section === "tree" ? active.itemId : null}
                      onItemClick={(id) => {
                        setMultiTreeSelectedItem(id);
                        setSection("tree");
                      }}
                    />
                    <button
                      type="button"
                      className="connect-btn w-full justify-center mt-4"
                      onClick={() => {
                        setAdding(true);
                        navigate("browse");
                      }}
                    >
                      <Plus size={17} />
                      Add another item
                    </button>
                  </section>
                  <section className="plan-panel strategy-panel space-y-4">
                    <h2 className="font-semibold">Crafting strategy</h2>
                    <div className="segmented">
                      {["Make parts", "Buy parts"].map((label, i) => (
                        <button
                          type="button"
                          key={label}
                          className="flex-1 justify-center"
                          aria-pressed={direct === Boolean(i)}
                          onClick={() => setMaterialDepth(i ? 1 : Infinity)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {direct
                        ? "Buy the direct ingredients you’re missing and craft the final items."
                        : "Use parts you already own and craft the rest from raw materials."}{" "}
                      Quantities are new crafts.
                    </p>
                    <div className="flex items-center justify-between text-sm border-t pt-4">
                      <span>Storage</span>
                      <span className="text-primary font-medium">
                        {storage
                          ? Object.values(storage).includes(null)
                            ? "Partial profile"
                            : "Profile connected"
                          : "Manual entry"}
                      </span>
                    </div>
                    {Object.keys(manual).length > 0 && (
                      <button
                        type="button"
                        className="block text-xs underline text-primary"
                        onClick={() => setManual({})}
                      >
                        Reset manual quantities ({Object.keys(manual).length})
                      </button>
                    )}
                    <Preferences />
                  </section>
                </aside>
                <div className="min-w-0 space-y-4">
                  <div className="plan-tabs">
                    {sections.map(({ key, name, icon: Icon }) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={section === key}
                        onClick={() => setSection(key)}
                      >
                        <Icon size={17} />
                        {name}
                      </button>
                    ))}
                  </div>
                  {cycles.length > 0 && (
                    <p className="text-sm">
                      Circular recipe detected. Check {cycles.join(", ")}{" "}
                      manually.
                    </p>
                  )}
                  {todoMode && (
                    <div className="text-sm flex justify-between gap-2">
                      Checklist active · {checkedItems.size} marked complete
                      <button
                        type="button"
                        className="text-primary"
                        onClick={toggleTodoMode}
                      >
                        Clear checklist
                      </button>
                    </div>
                  )}
                  <div hidden={section !== "steps"}>
                    <PlanParts steps={steps} {...controls} />
                  </div>
                  <div hidden={section !== "materials"}>
                    <CombinedMaterialsList
                      baseRequirements={materials}
                      {...controls}
                      singleItem={single ?? null}
                      multiplier={active.quantity}
                    />
                  </div>
                  {section === "tree" && (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Full recipe before storage deductions.{" "}
                        {targets.length > 1 && "Select a goal to switch trees."}
                      </p>
                      <CraftingTreeSingle
                        selectedItem={active.itemId}
                        multiplier={active.quantity}
                        expandedItems={tree.expandedItems}
                        onToggleExpanded={tree.handleToggleExpanded}
                        onCollapseAll={tree.handleCollapseAll}
                        onExpandAll={tree.handleExpandAll}
                        forgeSettings={settings}
                        todoMode={todoMode}
                        onToggleTodoMode={toggleTodoMode}
                        checkedItems={checkedItems}
                        onToggleChecked={toggleChecked}
                      />
                    </>
                  )}
                </div>
              </div>
            </>
          ))}
      </main>
      <footer className="workshop-width flex flex-wrap items-center gap-4 text-xs text-muted-foreground border-t py-5 mt-8">
        <span className="mr-auto">SkyBlockCalc by hexeption</span>
        <a href="/cookie-policy">Cookies</a>
        <ChangelogDialog />
        <a href="https://github.com/Hexeption/sbcalc" aria-label="GitHub">
          <SiGithub size={17} />
        </a>
        <p className="basis-full leading-relaxed">
          SkyBlockCalc is not affiliated with or endorsed by Hypixel, Mojang or
          Microsoft. Banner adapted from island renders on the{" "}
          <a
            className="underline underline-offset-2"
            href="https://hypixelskyblock.minecraft.wiki"
          >
            Hypixel SkyBlock Wiki
          </a>
          , used and shared under{" "}
          <a
            className="underline underline-offset-2"
            href="https://creativecommons.org/licenses/by-nc-sa/3.0/"
          >
            CC BY-NC-SA 3.0
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
