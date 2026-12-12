"use client";
import { LoaderCircle, UserRound, X } from "lucide-react";
import { useState } from "react";
import type { PlayerProfiles, StorageSnapshot } from "@/lib/profile";

export function ProfilePanel({
  onChange,
}: {
  onChange: (storage?: StorageSnapshot) => void;
}) {
  const [data, setData] = useState<PlayerProfiles>();
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const current = data?.profiles[index];
  function select(player: PlayerProfiles, i: number) {
    setData(player);
    setIndex(i);
    const storage = player.profiles[i]?.storage;
    onChange(
      storage && Object.values(storage).some(Boolean) ? storage : undefined,
    );
  }
  function clear() {
    setData(undefined);
    onChange(undefined);
    setError("");
  }
  return (
    <section className="rounded-xl border bg-card p-4 space-y-3 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <UserRound className="size-4 text-primary" />
        SkyBlock profile
        {data && (
          <button
            type="button"
            aria-label="Disconnect profile"
            className="ml-auto"
            onClick={clear}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("name")).trim();
          clear();
          setLoading(true);
          try {
            const response = await fetch(
              `/api/profile?name=${encodeURIComponent(name)}`,
            );
            const body = await response.json();
            if (!response.ok) {
              setError(body.message);
              return;
            }
            const player: PlayerProfiles = body;
            select(
              player,
              Math.max(
                0,
                player.profiles.findIndex((p) => p.selected),
              ),
            );
          } catch {
            setError("Lookup failed. Please try again.");
          } finally {
            setLoading(false);
          }
        }}
      >
        <input
          className="min-w-0 flex-1 text-sm border rounded-md px-2.5 h-9 bg-background"
          placeholder="Minecraft username"
          aria-label="Minecraft username"
          name="name"
          maxLength={16}
          required
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md px-3 text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90"
        >
          {loading ? (
            <LoaderCircle
              aria-label="Loading"
              className="size-4 animate-spin"
            />
          ) : (
            "Check"
          )}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {current && data ? (
        <>
          <div className="flex items-center justify-between gap-2 text-sm">
            <strong>{data.player}</strong>
            <select
              className="rounded-md border bg-background p-1 text-xs"
              aria-label="SkyBlock profile"
              value={index}
              onChange={(e) => select(data, Number(e.target.value))}
            >
              {data.profiles.map((p, i) => (
                <option key={p.name} value={i}>
                  {p.name}
                  {p.selected ? " · Active" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(current.storage).map(([label, items]) => (
              <div key={label} className="rounded-lg bg-muted/60 p-2 text-xs">
                {label}
                <div className="text-muted-foreground">
                  {items
                    ? Object.values(items).filter((n) => n > 0).length +
                      " types"
                    : "Unavailable"}
                </div>
              </div>
            ))}
          </div>
          {Object.values(current.storage).includes(null) && (
            <p className="text-xs text-muted-foreground">
              Only available storage is counted. Check Inventory API access in
              your SkyBlock settings.
            </p>
          )}
        </>
      ) : (
        !error && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Compare materials with your inventory, Ender chest, backpacks and
            sacks.
          </p>
        )
      )}
    </section>
  );
}
