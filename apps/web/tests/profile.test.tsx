import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CombinedMaterialsList } from "@/components/combined-materials-list";
import { readStorage } from "@/lib/profile";

vi.mock("@/lib/recipe-data-context", () => ({
  useRecipeData: () => ({ recipes: {}, itemsData: {} }),
}));
vi.mock("@/components/item-image", () => ({ ItemImage: () => null }));
vi.mock("@/lib/analytics", () => ({ trackBaseRequirementsView: vi.fn() }));

// Two six-diamond stacks and an empty slot, gzip-compressed NBT.
const bag = {
  data: "H4sIAAAAAAAAE+NiYOBkYMzkYmBgYGZkYHXOL80rYeNiYC5JTOdi4HetKClKdCwpKcpMKi1JLeZgYMpMYWB38XT09fdzYWBgIF0HAwMAzAHaLXIAAAA=",
};
it("keeps private and unreadable containers separate from empty storage", () => {
  expect(
    readStorage({
      inv_contents: { data: "bad" },
      backpack_contents: {},
      sacks_counts: {},
    }),
  ).toEqual({ Inventory: null, "Ender chest": null, Backpacks: {}, Sacks: {} });
});
it("combines all storage and filters completed materials", () => {
  const storage = readStorage({
    inv_contents: bag,
    ender_chest_contents: bag,
    backpack_contents: { 0: bag, 4: bag },
    sacks_counts: { DIAMOND: 2, COAL: 8 },
  });
  expect(storage.Backpacks?.DIAMOND).toBe(24);
  render(
    <CombinedMaterialsList
      singleItem={null}
      multiplier={1}
      storage={storage}
      baseRequirements={{ DIAMOND: 60, COAL: 4 }}
      manual={{}}
      edit={vi.fn()}
    />,
  );
  expect(screen.getByText("Ready")).toBeVisible();
  fireEvent.click(screen.getByLabelText("Missing only"));
  expect(screen.queryByText("Ready")).toBeNull();
  expect(screen.getByText("10 left")).toBeVisible();
});
