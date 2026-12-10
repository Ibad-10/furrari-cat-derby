import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return (client = null);
  try {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
  } catch {
    client = null;
  }
  return client;
}

export type LeaderboardRow = {
  nickname: string;
  cat_id: string | null;
  cat_image_url: string | null;
  top_speed: number | null;
  wins: number | null;
  races: number | null;
};

export async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb
      .from("leaderboard")
      .select("*")
      .order("top_speed", { ascending: false })
      .limit(10);
    if (error) return [];
    return (data ?? []) as LeaderboardRow[];
  } catch {
    return [];
  }
}

export type RaceResult = {
  nickname: string;
  cat_id: string;
  cat_image_url: string | null;
  mode: string;
  finish_position: number;
  total_shakes: number;
  top_speed: number;
  finish_time_ms: number;
};

export async function saveRaceResult(r: RaceResult): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  try {
    const { error } = await sb.from("race_results").insert(r);
    return !error;
  } catch {
    return false;
  }
}

export async function uploadCatPhoto(file: File): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "jpg"}`;
    const { error } = await sb.storage.from("cats").upload(path, file, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });
    if (error) return null;
    return sb.storage.from("cats").getPublicUrl(path).data.publicUrl;
  } catch {
    return null;
  }
}
