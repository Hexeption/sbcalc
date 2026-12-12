import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RecipeBrowser } from "@/components/recipe-browser";

vi.mock("@/components/item-image", () => ({ ItemImage: () => null }));
vi.mock("@/lib/recipe-data-context", () => ({
  useRecipeData: () => ({
    itemsData: {},
    recipes: {
      PLATE: {
        internalname: "PLATE",
        displayname: "§9Golden Plate",
        recipes: [{ type: "forge", duration: 21600, inputs: ["GOLD:2"] }],
      },
      GEM: {
        internalname: "GEM",
        displayname: "§9\ue015 Fine Amber Gemstone",
        recipe: { A1: "ROUGH:80" },
      },
    },
  }),
}));
function props() {
  return {
    saved: false,
    adding: false,
    select: vi.fn(),
    cancel: vi.fn(),
    toggle: vi.fn(),
    favourites: new Set<string>(),
  };
}

it("filters by method and opens the first matching result using the keyboard", () => {
  const options = props();
  render(<RecipeBrowser {...options} />);
  fireEvent.click(screen.getByRole("button", { name: "Forge" }));
  expect(screen.queryByText("Fine Amber Gemstone")).toBeNull();
  expect(screen.getByText("6h", { exact: false })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "All" }));
  fireEvent.keyDown(window, { key: "/" });
  const search = screen.getByLabelText("Search recipes");
  expect(search).toHaveFocus();
  fireEvent.change(search, { target: { value: "amber fine" } });
  fireEvent.keyDown(search, { key: "Enter" });
  expect(options.select).toHaveBeenCalledWith("GEM");
});
it("keeps starring separate from adding an item to a plan", () => {
  const options = props();
  const { rerender } = render(<RecipeBrowser {...options} />);
  fireEvent.click(screen.getByRole("button", { name: "Star Golden Plate" }));
  expect(options.toggle).toHaveBeenCalledWith("PLATE");
  expect(options.select).not.toHaveBeenCalled();
  rerender(
    <RecipeBrowser {...options} adding saved favourites={new Set(["PLATE"])} />,
  );
  expect(screen.getAllByRole("article")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Add Golden Plate" }));
  expect(options.select).toHaveBeenCalledWith("PLATE");
});
