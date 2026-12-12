import { gunzipSync } from "node:zlib";
import { parseUncompressed, simplify } from "prismarine-nbt";

type Container = { data: string };
type Inventory = {
  inv_contents?: Container;
  ender_chest_contents?: Container;
  backpack_contents?: Record<string, Container>;
  sacks_counts?: Record<string, number>;
};
export type Profile = {
  cute_name: string;
  selected: boolean;
  members: Record<string, { inventory?: Inventory }>;
};
export type StorageSnapshot = ReturnType<typeof readStorage>;
export type PlayerProfiles = {
  player: string;
  profiles: { name: string; selected: boolean; storage: StorageSnapshot }[];
};

function unpack(containers: Container[] | undefined) {
  if (!containers) return null;
  const counts: Record<string, number> = Object.create(null);
  try {
    for (const container of containers) {
      const raw = gunzipSync(Buffer.from(container.data, "base64"), {
        maxOutputLength: 8 * 1024 * 1024,
      });
      const { i } = simplify(parseUncompressed(raw, "big"));
      if (!Array.isArray(i)) return null;
      for (const item of i) {
        const id = item.tag?.ExtraAttributes?.id;
        if (
          typeof id === "string" &&
          Number.isSafeInteger(item.Count) &&
          item.Count > 0
        )
          counts[id] = (counts[id] ?? 0) + item.Count;
      }
    }
    return counts;
  } catch {
    return null;
  }
}

export function readStorage(inv: Inventory = {}) {
  return {
    Inventory: unpack(inv.inv_contents && [inv.inv_contents]),
    "Ender chest": unpack(
      inv.ender_chest_contents && [inv.ender_chest_contents],
    ),
    Backpacks: unpack(
      inv.backpack_contents && Object.values(inv.backpack_contents),
    ),
    Sacks: inv.sacks_counts ?? null,
  };
}
