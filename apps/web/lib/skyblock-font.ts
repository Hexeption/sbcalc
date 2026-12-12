import sheets from "@/data/skyblock-font.json";

export const glyphs = new Map<
  string,
  { src: string; columns: number; rows: number; x: number; y: number }
>();
for (const { chars, src } of sheets) {
  chars.forEach((row, y) => {
    const cells = Array.from(row);
    cells.forEach((char, x) => {
      if (/[\ue000-\uf8ff]/u.test(char))
        glyphs.set(char, {
          src,
          columns: cells.length,
          rows: chars.length,
          x,
          y,
        });
    });
  });
}

export function plainName(text: string) {
  return text.replace(/§.|[\ue000-\uf8ff]/gu, "").trim();
}
