import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { MinecraftColoredText } from "@/components/minecraft-colored-text";
import { PlanParts } from "@/components/plan-parts";
import { DEFAULT_FORGE_SETTINGS } from "@/lib/constants";
import { buildPlan } from "@/lib/craft-plan";
import { recipes } from "@/lib/data";

vi.mock("@/components/item-image", () => ({ ItemImage: () => null }));

function TestPlan() {
  const [manual, setManual] = useState<Record<string, number>>({});
  const plan = buildPlan(
    [{ itemId: "GOLDEN_PLATE", quantity: 1 }],
    recipes,
    DEFAULT_FORGE_SETTINGS,
    undefined,
    manual,
  );
  return (
    <>
      <PlanParts
        steps={plan.steps}
        manual={manual}
        edit={(id, n) => setManual(n === undefined ? {} : { [id]: n })}
      />
      <output>{plan.materials.DIAMOND ?? 0}</output>
    </>
  );
}
it("removes and restores raw requirements when a part is edited", () => {
  render(<TestPlan />);
  expect(screen.getByRole("status")).toHaveTextContent("51200");
  fireEvent.change(screen.getByLabelText("Owned Refined Diamond"), {
    target: { value: "1" },
  });
  expect(screen.getByRole("status").textContent).toBe("0");
  fireEvent.click(screen.getByLabelText("Reset Refined Diamond"));
  expect(screen.getByRole("status")).toHaveTextContent("51200");
});
it("replaces a private glyph with its bitmap and leaves a readable title", () => {
  render(<MinecraftColoredText text={"§9\ue015 Fine Amber Gemstone"} />);
  const name = screen.getByTitle("Fine Amber Gemstone");
  expect(name.textContent?.trim()).toBe("Fine Amber Gemstone");
  expect(
    name.querySelector("span[aria-hidden]")?.getAttribute("style"),
  ).toContain("data:image/png;base64");
});

const theme = vi.hoisted(() => ({ resolvedTheme: "dark" }));
vi.mock("next-themes", () => ({ useTheme: () => theme }));

it.each([
  ["dark", "#839BFF", "#FFAA00"],
  ["light", "#3333CC", "#B87700"],
] as const)("tints glyphs with each text segment in %s mode", (mode, blue, gold) => {
  theme.resolvedTheme = mode;
  const { container } = render(
    <MinecraftColoredText text={"§9\ue015 Amber §6\ue068 Belt"} />,
  );
  const icons = container.querySelectorAll<HTMLElement>("[aria-hidden]");
  expect(icons).toHaveLength(2);
  icons.forEach((icon, index) => {
    expect(icon.style.maskImage).toContain("data:image/png;base64");
    expect(icon.style.backgroundColor.toLowerCase()).toBe("currentcolor");
    expect(icon.parentElement).toHaveStyle({ color: index ? gold : blue });
  });
});
