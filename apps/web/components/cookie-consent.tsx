"use client";

import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { Cookie } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieConsent() {
  const [choice, setChoice] = useState<"loading" | "ask" | "true" | "false">(
    "loading",
  );
  useEffect(() => {
    const saved = document.cookie
      .split("; ")
      .find((part) => part.startsWith("cookieConsent="))
      ?.split("=")[1];
    setChoice(saved === "true" || saved === "false" ? saved : "ask");
  }, []);
  function choose(value: "true" | "false") {
    document.cookie = `cookieConsent=${value}; Max-Age=31536000; Path=/; SameSite=Lax`;
    setChoice(value);
  }
  if (choice === "true")
    return (
      <>
        <GoogleAnalytics gaId="G-Y6TX20JW9F" />
        <GoogleTagManager gtmId="GT-MK5DGL8J" />
      </>
    );
  if (choice !== "ask") return null;
  return (
    <aside aria-label="Cookie preferences" className="border-b bg-card">
      <div className="workshop-width flex flex-wrap items-center gap-x-3 gap-y-2 py-2 text-xs">
        <Cookie size={16} className="text-primary hidden sm:block" />
        <p className="text-muted-foreground mr-auto">
          Allow analytics cookies to help improve the calculator?{" "}
          <Link className="underline underline-offset-2" href="/cookie-policy">
            Cookie policy
          </Link>
        </p>
        <button
          type="button"
          className="font-medium rounded-lg border px-3 py-1.5 hover:bg-muted"
          onClick={() => choose("false")}
        >
          Decline
        </button>
        <button
          type="button"
          className="font-medium rounded-lg bg-accent text-accent-foreground px-3 py-1.5 hover:opacity-80"
          onClick={() => choose("true")}
        >
          Accept
        </button>
      </div>
    </aside>
  );
}
