import { supabase } from "@/integrations/supabase/client";

export interface DailyRoomResponse {
  url: string;
  token: string;
  room_name?: string;
  is_moderator?: boolean;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(`Prayer room service returned an invalid response (${response.status}).`);
  }

  const data = await response.json() as Record<string, unknown>;
  if (!response.ok || typeof data.error === "string") {
    throw new Error(typeof data.error === "string" ? data.error : `Prayer room service failed (${response.status}).`);
  }
  return data;
}

function validateRoom(data: Record<string, unknown>): DailyRoomResponse {
  if (typeof data.url !== "string" || typeof data.token !== "string") {
    throw new Error("Prayer room service returned incomplete meeting details.");
  }
  return {
    url: data.url,
    token: data.token,
    room_name: typeof data.room_name === "string" ? data.room_name : undefined,
    is_moderator: data.is_moderator === true,
  };
}

export async function createDailyRoom(groupSlug: string, groupName: string): Promise<DailyRoomResponse> {
  let supabaseError: unknown = null;
  try {
    const { data, error } = await supabase.functions.invoke("daily-room", {
      body: { group_slug: groupSlug, group_name: groupName },
    });
    if (!error && data && !data.error) return validateRoom(data as Record<string, unknown>);
    supabaseError = error || data?.error;
  } catch (error) {
    supabaseError = error;
  }

  try {
    const response = await fetch("/api/daily-room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group_slug: groupSlug, group_name: groupName }),
    });
    return validateRoom(await parseResponse(response));
  } catch (fallbackError) {
    const primaryMessage = getErrorMessage(supabaseError, "Supabase room service unavailable.");
    const fallbackMessage = getErrorMessage(fallbackError, "Fallback room service unavailable.");
    throw new Error(`Unable to start the prayer room. ${primaryMessage} ${fallbackMessage}`);
  }
}
