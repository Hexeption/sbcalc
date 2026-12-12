"use client";

import type { DragEndEvent } from "@dnd-kit/core";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";

import { GripVertical, Trash2, X } from "lucide-react";
import { useMemo } from "react";
import { ItemImage } from "@/components/item-image";

import { MinecraftColoredText } from "@/components/minecraft-colored-text";
import { useRecipeData } from "@/lib/recipe-data-context";
import { plainName } from "@/lib/skyblock-font";
import type { ItemListEntry } from "@/lib/types";
import { getDisplayName } from "@/lib/utils";

interface SortableItemProps {
  item: ItemListEntry;
  index: number;
  isSelected: boolean;
  onItemClick?: (itemId: string) => void;
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemove: (index: number) => void;
}

function SortableItem({
  item,
  index,
  isSelected,
  onItemClick,
  onUpdateQuantity,
  onRemove,
}: SortableItemProps) {
  const { recipes, itemsData } = useRecipeData();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.itemId });

  const style = {
    transform: transform
      ? CSS.Transform.toString({ ...transform, x: 0 })
      : undefined,
    transition,
  };

  const entry = recipes[item.itemId];
  const displayName = getDisplayName(entry, item.itemId, itemsData);
  const plainDisplayName = plainName(displayName);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors text-sm ${
        isSelected
          ? "bg-primary/10 border border-primary/30"
          : "hover:bg-muted/50 border border-transparent"
      } ${isDragging ? "opacity-50 z-10" : ""} ${onItemClick ? "cursor-pointer" : ""}`}
    >
      <button
        type="button"
        className="flex items-center justify-center w-5 h-5 hover:bg-muted rounded cursor-grab active:cursor-grabbing flex-shrink-0 touch-none"
        onClick={(e) => e.stopPropagation()}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-3 h-3 text-muted-foreground/50" />
      </button>
      <div title={plainDisplayName} className="flex-shrink-0">
        <ItemImage
          entry={entry}
          internalname={item.itemId}
          alt={plainDisplayName}
          width={24}
          height={24}
        />
      </div>
      <button
        type="button"
        className="flex-1 min-w-0 text-left"
        aria-label={`Show tree for ${plainDisplayName}`}
        onClick={() => onItemClick?.(item.itemId)}
      >
        <MinecraftColoredText
          text={displayName}
          className="text-sm font-semibold block break-words"
          title={plainDisplayName}
        />
      </button>
      <div className="flex items-center gap-1 flex-shrink-0">
        <Input
          type="number"
          aria-label={`Quantity of ${plainDisplayName}`}
          min={1}
          value={item.quantity}
          onChange={(e) => onUpdateQuantity(index, Number(e.target.value))}
          className="w-16 h-7 text-xs"
        />
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Remove ${plainDisplayName}`}
          onClick={() => onRemove(index)}
          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

export interface ItemListManagerProps {
  items: ItemListEntry[];
  onItemsChange: (items: ItemListEntry[]) => void;
  selectedItemId?: string | null;
  onItemClick?: (itemId: string) => void;
}

export function ItemListManager({
  items,
  onItemsChange,
  selectedItemId,
  onItemClick,
}: ItemListManagerProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const itemIds = useMemo(() => items.map((i) => i.itemId), [items]);

  const handleUpdateQuantity = (index: number, quantity: number) => {
    onItemsChange(
      items.map((item, i) =>
        i === index
          ? {
              ...item,
              quantity: Math.min(
                999999,
                Math.max(1, Math.floor(quantity) || 1),
              ),
            }
          : item,
      ),
    );
  };
  const handleRemoveItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onItemsChange(newItems);
  };

  const handleClearAll = () => {
    onItemsChange([]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.itemId === active.id);
    const newIndex = items.findIndex((i) => i.itemId === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const newItems = [...items];
    const [moved] = newItems.splice(oldIndex, 1);
    if (moved) {
      newItems.splice(newIndex, 0, moved);
      onItemsChange(newItems);
    }
  };

  return (
    <div className="space-y-3">
      {items.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Crafting goals ({items.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="w-3 h-3 mr-1" />
              Clear
            </Button>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={itemIds}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1 max-h-[350px] overflow-y-auto overflow-x-hidden pr-1">
                {items.map((item, index) => (
                  <SortableItem
                    key={item.itemId}
                    item={item}
                    index={index}
                    isSelected={selectedItemId === item.itemId}
                    onItemClick={onItemClick}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemove={handleRemoveItem}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}
