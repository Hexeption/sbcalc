"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { glyphs, plainName } from "@/lib/skyblock-font";
import { parseMinecraftColors } from "@/lib/utils";

interface MinecraftColoredTextProps {
  text: string;
  className?: string;
  title?: string;
}

export function MinecraftColoredText({
  text,
  className,
  title,
}: MinecraftColoredTextProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = !mounted || resolvedTheme === "dark";
  const plain = plainName(title ?? text);
  const segments = parseMinecraftColors(text, isDark);

  return (
    <span className={className} title={plain}>
      {segments.map((segment, idx) => (
        <span key={idx} style={{ color: segment.color }}>
          {segment.text.split(/([\ue000-\uf8ff])/u).map((part, i) => {
            const icon = glyphs.get(part);
            if (!icon) return /[\ue000-\uf8ff]/u.test(part) ? null : part;
            const { src, columns, rows, x, y } = icon;
            return (
              <span
                key={i}
                aria-hidden="true"
                className="inline-block size-[1em] align-[-0.12em]"
                style={{
                  imageRendering: "pixelated",
                  backgroundColor: "currentColor",
                  maskRepeat: "no-repeat",
                  maskImage: `url(${src})`,
                  maskSize: `${columns * 100}% ${rows * 100}%`,
                  maskPosition: `${-x}em ${-y}em`,
                }}
              />
            );
          })}
        </span>
      ))}
    </span>
  );
}
