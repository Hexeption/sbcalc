"use client";

import { Heart, Layers, PackageCheck, Timer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CombinedMaterialsList } from "@/components/combined-materials-list";

import { CraftingTreeMulti } from "@/components/crafting-tree-multi";
import { CraftingTreeSingle } from "@/components/crafting-tree-single";
import { HeaderBar } from "@/components/header-bar";
import { ModeSwitcher } from "@/components/mode-switcher";
import { MultiItemPanel } from "@/components/multi-item-panel";

import { SingleItemPanel } from "@/components/single-item-panel";
import { useCalculatorResults } from "@/hooks/use-calculator-results";
import { useRecipeTreeExpansion } from "@/hooks/use-recipe-tree-expansion";
import { useSharedRecipe } from "@/hooks/use-shared-recipe";
import { useSharedRecipeLoader } from "@/hooks/use-shared-recipe-loader";
import { useCalculatorStore } from "@/lib/calculator-store";
import { formatForgeTime } from "@/lib/forge-time-utils";
import type { StorageSnapshot } from "@/lib/profile";
import { useRecipeData } from "@/lib/recipe-data-context";
import { plainName } from "@/lib/skyblock-font";
import { getDisplayName } from "@/lib/utils";
import { ItemImage } from "./item-image";
import { MinecraftColoredText } from "./minecraft-colored-text";
import { PlanParts } from "./plan-parts";
import { ProfilePanel } from "./profile-panel";

export function SkyblockCalculatorClient() {
  const {
    mode,
    setMode,
    selectedItem,
    setSelectedItem,
    multiplier,
    setMultiplier,
    searchValue,
    setSearchValue,
    itemList,
    setItemList,
    multiTreeSelectedItem,
    setMultiTreeSelectedItem,
    materialDepth,
    setMaterialDepth,
    settings,
    updateSettings,
    handleModeSwitch,
    getRecipeState,
    hydrate,
    todoMode,
    checkedItems,
    toggleTodoMode,
    toggleChecked,
  } = useCalculatorStore();

  const { recipes, itemsData } = useRecipeData();
  const { sharedState } = useSharedRecipe();

  useEffect(() => {
    hydrate();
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
    if (selectedItem && mode === "single") {
      const item = recipes[selectedItem];
      if (item) {
        const displayNameColored = getDisplayName(
          item,
          selectedItem,
          itemsData,
        );
        setSearchValue(plainName(displayNameColored));
      }
    }
  }, [selectedItem, mode, recipes, itemsData, setSearchValue]);

  const {
    expandedItems,
    handleToggleExpanded,
    handleExpandAll,
    handleCollapseAll,
  } = useRecipeTreeExpansion(selectedItem);

  const {
    expandedItems: multiExpandedItems,
    handleToggleExpanded: handleMultiToggleExpanded,
    handleExpandAll: handleMultiExpandAll,
    handleCollapseAll: handleMultiCollapseAll,
  } = useRecipeTreeExpansion(multiTreeSelectedItem);

  const forgeSettings = useMemo(
    () => ({
      forgeSlots: settings.forgeSlots,
      useMultipleSlots: settings.useMultipleSlots,
      quickForgeLevel: settings.quickForgeLevel,
    }),
    [settings.forgeSlots, settings.useMultipleSlots, settings.quickForgeLevel],
  );

  const [storage, setStorage] = useState<StorageSnapshot>();
  const [manual, setManual] = useState<Record<string, number>>({});
  const targets = useMemo(
    () =>
      mode === "multi"
        ? itemList
        : selectedItem
          ? [{ itemId: selectedItem, quantity: multiplier }]
          : [],
    [mode, itemList, selectedItem, multiplier],
  );
  const direct = Number.isFinite(materialDepth);
  const { materials, steps, totalForgeTime, cycles } = useCalculatorResults(
    targets,
    forgeSettings,
    storage,
    manual,
    todoMode ? checkedItems : undefined,
    direct,
  );
  const hasResults = targets.length > 0;
  const controls = {
    manual,
    storage,
    edit: (id: string, value?: number) =>
      setManual((prev) => {
        const next = { ...prev };
        if (value === undefined) delete next[id];
        else next[id] = value;
        return next;
      }),
  };

  const title =
    mode === "single" && selectedItem
      ? getDisplayName(recipes[selectedItem], selectedItem, itemsData)
      : `${itemList.length} recipes`;
  const reused = steps.reduce((n, s) => n + s.used, 0);
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const isResizing = useRef(false);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isResizing.current = true;
      const startX = e.clientX;
      const startWidth = sidebarWidth;

      const onMouseMove = (ev: MouseEvent) => {
        if (!isResizing.current) return;
        const newWidth = Math.min(
          Math.max(startWidth + ev.clientX - startX, 260),
          600,
        );
        setSidebarWidth(newWidth);
      };

      const onMouseUp = () => {
        isResizing.current = false;
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    },
    [sidebarWidth],
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-hidden">
      <HeaderBar />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar */}
        <aside
          className="sidebar-panel shrink-0 border-b md:border-b-0 md:border-r border-border/60 bg-card/30 overflow-y-auto overflow-x-hidden"
          style={{ "--sidebar-w": `${sidebarWidth}px` } as React.CSSProperties}
        >
          <div className="p-4 space-y-4">
            <ProfilePanel
              onChange={(value) => {
                setStorage(value);
                setManual({});
              }}
            />
            <h2 className="font-display font-semibold text-lg tracking-tight">
              Recipe setup
            </h2>
            <ModeSwitcher mode={mode} onSwitch={handleModeSwitch} />

            {mode === "single" && (
              <SingleItemPanel
                selectedItem={selectedItem}
                searchValue={searchValue}
                multiplier={multiplier}
                onSearchChange={setSearchValue}
                onSelectItem={setSelectedItem}
                onMultiplierChange={setMultiplier}
                onClear={() => {
                  setSelectedItem(null);
                  setMultiplier(1);
                  setSearchValue("");
                }}
                recipeState={{
                  recipes: getRecipeState(),
                  forgeSettings,
                }}
              />
            )}

            {mode === "multi" && (
              <MultiItemPanel
                itemList={itemList}
                onItemsChange={setItemList}
                selectedItemId={multiTreeSelectedItem}
                onItemClick={setMultiTreeSelectedItem}
                recipeState={{
                  recipes: getRecipeState(),
                  forgeSettings,
                }}
              />
            )}
          </div>
        </aside>

        {/* Resize handle */}
        <div
          className="hidden md:flex w-1.5 cursor-col-resize items-center justify-center hover:bg-border/40 active:bg-border/60 transition-colors shrink-0"
          onMouseDown={handleResizeStart}
        >
          <div className="w-px h-8 bg-border/60 rounded-full" />
        </div>

        {/* Main content */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
          {hasResults ? (
            <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-5">
              <section className="rounded-2xl border border-primary/20 bg-linear-to-br from-primary/10 via-card to-card p-5 md:p-7">
                <div className="flex items-center gap-4 flex-wrap">
                  {mode === "single" && selectedItem && (
                    <div className="p-3 border rounded-2xl bg-background/70">
                      <ItemImage
                        entry={recipes[selectedItem]}
                        internalname={selectedItem}
                        alt=""
                        width={48}
                        height={48}
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-36">
                    <p className="text-primary uppercase tracking-[.18em] text-[11px] font-semibold">
                      Crafting plan
                    </p>
                    <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                      <MinecraftColoredText text={title} />
                      {mode === "single" && ` × ${multiplier.toLocaleString()}`}
                    </h2>
                  </div>
                  <div className="flex bg-background/80 border rounded-xl p-1">
                    {["Make parts", "Buy parts"].map((label, i) => (
                      <button
                        type="button"
                        key={label}
                        aria-pressed={direct === Boolean(i)}
                        className="rounded-lg px-3 py-2 text-xs font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                        onClick={() => setMaterialDepth(i ? 1 : Infinity)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Layers className="size-4 text-primary" />
                    {steps.filter((s) => s.remaining).length} steps left
                  </span>
                  <span className="flex items-center gap-2">
                    <PackageCheck className="size-4 text-primary" />
                    {reused.toLocaleString()} parts reused
                  </span>
                  <span className="flex items-center gap-2">
                    <Timer className="size-4 text-primary" />
                    {formatForgeTime(totalForgeTime)} forge time
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {direct
                    ? "Buy missing direct ingredients and craft the final items."
                    : "Use finished parts first, then make the rest from raw materials."}{" "}
                  Goals are new crafts.
                </p>
                {Object.keys(manual).length > 0 && (
                  <button
                    type="button"
                    className="mt-3 text-xs underline text-primary"
                    onClick={() => setManual({})}
                  >
                    Reset manual quantities ({Object.keys(manual).length})
                  </button>
                )}
                {cycles.length > 0 && (
                  <p className="text-xs mt-2">
                    Circular recipe detected. Check these items manually —{" "}
                    {cycles.join(", ")}
                  </p>
                )}
              </section>
              <PlanParts steps={steps} {...controls} />
              <CombinedMaterialsList
                baseRequirements={materials}
                {...controls}
                singleItem={mode === "single" ? selectedItem : null}
                multiplier={multiplier}
              />
              {(mode === "single" || multiTreeSelectedItem) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-medium text-muted-foreground">
                    Full recipe reference · Quantities before storage deductions
                  </h3>
                  {mode === "single" && selectedItem && (
                    <CraftingTreeSingle
                      selectedItem={selectedItem}
                      expandedItems={expandedItems}
                      onExpandAll={handleExpandAll}
                      onCollapseAll={handleCollapseAll}
                      onToggleExpanded={handleToggleExpanded}
                      multiplier={multiplier}
                      forgeSettings={forgeSettings}
                      todoMode={todoMode}
                      onToggleTodoMode={toggleTodoMode}
                      checkedItems={checkedItems}
                      onToggleChecked={toggleChecked}
                    />
                  )}

                  {mode === "multi" && multiTreeSelectedItem && (
                    <CraftingTreeMulti
                      selectedItemId={multiTreeSelectedItem}
                      itemList={itemList}
                      expandedItems={multiExpandedItems}
                      onExpandAll={handleMultiExpandAll}
                      onCollapseAll={handleMultiCollapseAll}
                      onToggleExpanded={handleMultiToggleExpanded}
                      onClose={() => setMultiTreeSelectedItem(null)}
                      forgeSettings={forgeSettings}
                      todoMode={todoMode}
                      onToggleTodoMode={toggleTodoMode}
                      checkedItems={checkedItems}
                      onToggleChecked={toggleChecked}
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[65vh] bg-[radial-gradient(ellipse_at_top,var(--accent),transparent_70%)] p-6">
              <div className="text-center max-w-3xl">
                <p className="uppercase tracking-[.2em] text-xs font-semibold text-primary mb-3">
                  SkyBlock crafting
                </p>
                <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight mb-4">
                  Plan your next craft
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Choose a recipe to plan your crafts. Connect a profile or
                  enter what you own to skip finished parts.
                </p>
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    "ENCHANTED_DIAMOND_BLOCK",
                    "ASPECT_OF_THE_END",
                    "GOLDEN_PLATE",
                  ].map((id) => {
                    const entry = recipes[id];
                    if (!entry) return null;
                    return (
                      <button
                        type="button"
                        key={id}
                        onClick={() =>
                          mode === "single"
                            ? setSelectedItem(id)
                            : setItemList([{ itemId: id, quantity: 1 }])
                        }
                        className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-card border px-5 py-7 shadow-sm hover:border-primary hover:-translate-y-1 transition-all text-sm font-semibold"
                      >
                        <ItemImage
                          entry={entry}
                          internalname={id}
                          alt=""
                          width={48}
                          height={48}
                        />
                        <MinecraftColoredText
                          text={getDisplayName(entry, id, itemsData)}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-border/40 bg-card/40 backdrop-blur-sm py-3">
        <p className="text-muted-foreground text-xs text-center">
          made with{" "}
          <Heart className="w-3 h-3 inline text-red-500 fill-current" /> by{" "}
          <span className="font-medium text-foreground">hexeption</span>
        </p>
      </footer>
    </div>
  );
}
