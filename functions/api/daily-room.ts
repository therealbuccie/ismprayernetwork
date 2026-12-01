interface Env {
  DAILY_API_KEY: string;
}

interface DailyRoomData {
  url?: string;
  token?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    if (!env.DAILY_API_KEY) {
      return new Response(JSON.stringify({ error: "Daily API key is not configured on the server." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await request.json().catch(() => ({})) as { group_slug?: string };
    const { group_slug } = body;

    if (!group_slug) {
      return new Response(JSON.stringify({ error: "group_slug is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const roomName = `prayer-${group_slug}`;
    const apiKey = env.DAILY_API_KEY;
    const tokenProperties = {
      room_name: roomName,
      exp: Math.floor(Date.now() / 1000) + 3600 * 4, // 4 hours
    };

    // Check if room already exists
    const checkRes = await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (checkRes.ok) {
      const existingRoom = await checkRes.json() as DailyRoomData;
      const updateRes = await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ properties: { start_video_off: false } }),
      });
      if (!updateRes.ok) {
        const err = await updateRes.text();
        return new Response(JSON.stringify({ error: `Failed to enable camera for Daily room: ${err}` }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const tokenRes = await fetch("https://api.daily.co/v1/meeting-tokens", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ properties: tokenProperties }),
      });
      if (!tokenRes.ok) {
        const err = await tokenRes.text();
        return new Response(JSON.stringify({ error: `Failed to create Daily meeting token: ${err}` }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const tokenData = await tokenRes.json() as DailyRoomData;
      if (!existingRoom.url || !tokenData.token) {
        return new Response(JSON.stringify({ error: "Daily returned incomplete meeting details." }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(
        JSON.stringify({
          url: existingRoom.url,
          token: tokenData.token,
          room_name: roomName,
          is_moderator: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create new room if not found
    const createRes = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: roomName,
        properties: {
          enable_chat: true,
          enable_screenshare: true,
          enable_knocking: false,
          start_video_off: false,
          start_audio_off: false,
          exp: Math.floor(Date.now() / 1000) + 3600 * 24, // 24 hours
        },
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      return new Response(JSON.stringify({ error: `Failed to create Daily room: ${err}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const room = await createRes.json() as DailyRoomData;

    const tokenRes = await fetch("https://api.daily.co/v1/meeting-tokens", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ properties: tokenProperties }),
    });
    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      return new Response(JSON.stringify({ error: `Failed to create Daily meeting token: ${err}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const tokenData = await tokenRes.json() as DailyRoomData;
    if (!room.url || !tokenData.token) {
      return new Response(JSON.stringify({ error: "Daily returned incomplete meeting details." }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        url: room.url,
        token: tokenData.token,
        room_name: roomName,
        is_moderator: false,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}
