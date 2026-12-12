"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import {
  BookOpen,
  ClipboardList,
  Moon,
  Settings2,
  Star,
  Sun,
} from "lucide-react";
import Image from "next/image";
import { useTheme } from "next-themes";
import type { StorageSnapshot } from "@/lib/profile";
import { ForgeSettings } from "./forge-settings";
import { ProfilePanel } from "./profile-panel";
import { TexturePackSettings } from "./texture-pack-settings";

const nav = [
  { key: "browse", name: "Recipes", icon: BookOpen },
  { key: "plan", name: "My plan", icon: ClipboardList },
  { key: "saved", name: "Favourites", icon: Star },
] as const;
export type View = (typeof nav)[number]["key"];

export function Preferences({ compact = false }: { compact?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={compact ? "Settings" : "Forge settings"}
          title="Settings"
          className={compact ? "icon-btn" : "soft-action"}
        >
          <Settings2 size={19} />
          {!compact && "Forge settings"}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-card rounded-2xl">
        <DialogTitle>Calculator settings</DialogTitle>
        <DialogDescription>
          Applies to all recipes on this device.
        </DialogDescription>
        <h3 className="font-semibold border-t pt-4">Forge</h3>
        <ForgeSettings />
        <h3 className="font-semibold border-t pt-4">Item textures</h3>
        <TexturePackSettings />
      </DialogContent>
    </Dialog>
  );
}

export function HeaderBar({
  view,
  navigate,
  count,
  onStorage,
}: {
  view: View;
  navigate: (view: View) => void;
  count: number;
  onStorage: (storage?: StorageSnapshot) => void;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <header className="site-bar">
      <div className="workshop-width bar-inner">
        <button
          type="button"
          className="brand"
          onClick={() => navigate("browse")}
        >
          <Image src="/crystal.svg" width="35" height="35" alt="" />
          <span>
            SkyBlock<span className="text-primary">Calc</span>
          </span>
        </button>
        <nav aria-label="Calculator">
          {nav.map(({ key, name, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={key === view ? "page" : undefined}
              onClick={() => navigate(key)}
            >
              <Icon size={17} />
              {name}
              {key === "plan" && count > 0 && (
                <span className="plan-count">{count}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            className="icon-btn"
            aria-label="Switch theme"
            title="Switch theme"
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Moon size={18} className="dark:hidden" />
            <Sun size={18} className="hidden dark:block" />
          </button>
          <Preferences compact />
          <ProfilePanel onChange={onStorage} />
        </div>
      </div>
    </header>
  );
}
