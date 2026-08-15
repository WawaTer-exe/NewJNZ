// worker.js
// Cloudflare Worker backend - Manages raw multi-user network connections and APIs

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Enable CORS requests from your Cloudflare Pages dashboard URL safely
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response("OK", { headers: corsHeaders });
    }

    // 1. Process real-time WebSockets from custom game clients or devices
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      await handleSession(server);

      return new Response(null, { 
        status: 101, 
        webSocket: client,
        headers: corsHeaders
      });
    }

    // 2. Receive compilation alerts pushed directly from your dashboard
    if (request.method === "POST" && url.pathname === "/api/broadcast") {
      const body = await request.json();
      globalBroadcast({ type: "dashboard_alert", msg: body.message });
      return new Response(JSON.stringify({ status: "Dispatched to room array" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    return new Response("jnz Live Network Runtime Layer Engine Online", { 
      status: 200, 
      headers: corsHeaders 
    });
  }
};

const activeConnections = new Set();

async function handleSession(ws) {
  ws.accept();
  activeConnections.add(ws);
  
  globalBroadcast({ event: "player_join", msg: "A live user established connection!" });

  ws.addEventListener("message", async (msg) => {
    try {
      const data = JSON.parse(msg.data);
      // Synchronize player moving vector metrics or parameters seamlessly
      globalBroadcast(data, ws);
    } catch (e) {
      globalBroadcast({ type: "raw_packet", data: msg.data }, ws);
    }
  });

  ws.addEventListener("close", () => {
    activeConnections.delete(ws);
    globalBroadcast({ event: "player_leave", msg: "A live user left the room cluster." });
  });
}

function globalBroadcast(message, senderWs) {
  const payload = JSON.stringify(message);
  for (const client of activeConnections) {
    if (client !== senderWs && client.readyState === 1) { 
      client.send(payload);
    }
  }
}
