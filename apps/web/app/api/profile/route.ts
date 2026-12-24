import { type PlayerProfiles, type Profile, readStorage } from "@/lib/profile";

// Avoid 502 and 504: Cloudflare replaces their bodies, hiding the message.
function error(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name")?.trim();
  if (!name || !/^[a-z0-9_]{1,16}$/i.test(name))
    return error("Enter a valid Minecraft username.", 400);
  const key = process.env.HYPIXEL_API_KEY;
  if (!key)
    return error("Profile lookup needs a Hypixel API key on the server.", 503);
  try {
    const player = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${name.toLowerCase()}`,
      { signal: AbortSignal.timeout(6000), next: { revalidate: 3600 } },
    );
    if (player.status === 404 || player.status === 204)
      return error("Minecraft player not found.", 404);
    if (!player.ok)
      return error("Minecraft lookup is busy. Try again later.", 503);
    const { id, name: playerName } = await player.json();
    if (!/^[a-f0-9]{32}$/i.test(id))
      return error("Invalid Minecraft player response.", 503);
    const response = await fetch(
      `https://api.hypixel.net/v2/skyblock/profiles?uuid=${id}`,
      {
        headers: { "API-Key": key },
        signal: AbortSignal.timeout(10000),
        next: { revalidate: 60 },
      },
    );
    if (response.status === 429)
      return error("Hypixel is busy. Try again in a minute.", 429);
    if (response.status === 403)
      return error(
        "Profile lookup is waiting for Hypixel to approve our API key.",
        503,
      );
    if (!response.ok)
      return error("Hypixel could not load profiles. Try again later.", 503);
    const { profiles }: { profiles: Profile[] | null } = await response.json();
    const available = profiles
      ?.filter((p) => p.members[id])
      .map((p) => ({
        name: p.cute_name,
        selected: p.selected,
        storage: readStorage(p.members[id]?.inventory),
      }));
    if (!available?.length)
      return error("No SkyBlock profiles found for this player.", 404);
    return Response.json(
      { player: playerName, profiles: available } satisfies PlayerProfiles,
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return error("Could not reach the profile service. Try again later.", 503);
  }
}
