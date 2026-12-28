// Máy chủ nhỏ gọi Gemini cho Góc học Kaeru.
// Secrets cần đặt trong Supabase > Edge Functions > Secrets:
//   GEMINI_API_KEY   key lấy từ Google AI Studio
//   ALLOWED_EMAILS   email được dùng AI, cách nhau bằng dấu phẩy
//   GEMINI_MODEL     không bắt buộc, mặc định gemini-3.8-flash
//   GEMINI_FALLBACK  không bắt buộc, model dùng khi model chính quá tải, mặc định gemini-3.6-flash

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string) => (Deno.env.get(k) ?? "").trim();

function publicKey(req: Request) {
  try {
    const k = JSON.parse(env("SUPABASE_PUBLISHABLE_KEYS"))["default"];
    if (k) return k;
  } catch { /* dự án cũ không có biến này */ }
  return env("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "";
}

// Hỏi Supabase Auth xem token này có thật không
async function getUser(req: Request) {
  const token = req.headers.get("Authorization") ?? "";
  if (!token.startsWith("Bearer ")) return null;
  const r = await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, {
    headers: { Authorization: token, apikey: publicKey(req) },
  });
  return r.ok ? await r.json() : null;
}

type Msg = { role: string; content: string };

// Gemini cần các lượt user và model xen kẽ, bắt đầu và kết thúc bằng user
function toContents(messages: unknown) {
  if (!Array.isArray(messages) || !messages.length || messages.length > 40) return null;
  const out: { role: string; parts: { text: string }[] }[] = [];
  let size = 0;
  for (const m of messages as Msg[]) {
    if (!m || typeof m.content !== "string" || !m.content || !["user", "assistant"].includes(m.role)) return null;
    size += m.content.length;
    const role = m.role === "user" ? "user" : "model";
    const last = out[out.length - 1];
    if (last?.role === role) last.parts.push({ text: m.content });
    else out.push({ role, parts: [{ text: m.content }] });
  }
  if (size > 80000 || out[0].role !== "user" || out[out.length - 1].role !== "user") return null;
  return out;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Model chính thử 2 lần, rồi tới model dự phòng 2 lần. Tổng cộng tối đa khoảng 110 giây.
// deno-lint-ignore no-explicit-any
async function askGemini(key: string, contents: unknown, json: boolean): Promise<any> {
  const main = env("GEMINI_MODEL") || "gemini-3.8-flash";
  const models = [...new Set([main, env("GEMINI_FALLBACK") || "gemini-3.6-flash"])];
  const end = Date.now() + 110000;
  let fail = { status: 502, code: "upstream_error" };
  for (const model of models) {
    for (let turn = 0; turn < 2; turn++) {
      if (turn) await wait(1500);
      const left = end - Date.now();
      if (left < 3000) return { fail };
      let status = 0;
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({
              contents,
              generationConfig: {
                maxOutputTokens: 8192,
                ...(json ? { responseMimeType: "application/json" } : {}),
              },
            }),
            signal: AbortSignal.timeout(Math.min(left, 55000)),
          },
        );
        if (r.ok) return await r.json();
        status = r.status;
        // Ghi vào Logs của function để dễ tìm lỗi, không ghi nội dung câu hỏi
        console.error("Gemini", model, status, (await r.text()).slice(0, 500));
      } catch (e) {
        console.error("Gemini", model, e instanceof Error ? e.name : "error");
      }
      if ([400, 401, 403].includes(status)) return { fail: { status: 502, code: "bad_setup" } };
      // Model dự phòng không có thì giữ lại lỗi của model chính
      if (status === 404) {
        if (model === main) fail = { status: 502, code: "bad_setup" };
        break;
      }
      if (status === 429) {
        fail = { status: 429, code: "rate_limited" };
        break; // hạn mức tính riêng từng model, thử model khác
      }
      fail = { status: 503, code: "overloaded" };
      if (!status) break; // chờ quá lâu, không thử lại cùng model
    }
  }
  return { fail };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply(405, { code: "invalid_request" });
  try {
    const user = await getUser(req);
    if (!user?.id) return reply(401, { code: "session_expired" });

    const allowed = env("ALLOWED_EMAILS").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
    const key = env("GEMINI_API_KEY");
    if (!key || !allowed.length) return reply(503, { code: "not_configured" });
    if (!allowed.includes(String(user.email ?? "").toLowerCase())) return reply(403, { code: "not_allowed" });

    const body = await req.json().catch(() => null);
    if (body?.ping) return reply(200, { ok: true });
    const contents = toContents(body?.messages);
    if (!contents) return reply(400, { code: "invalid_request" });

    const data = await askGemini(key, contents, !!body.json);
    if (data.fail) return reply(data.fail.status, { code: data.fail.code });
    const c = data.candidates?.[0];
    const text = (c?.content?.parts ?? [])
      .filter((p: { thought?: boolean; text?: string }) => !p.thought && p.text)
      .map((p: { text: string }) => p.text).join("").trim();
    if (!text) {
      const blocked = data.promptFeedback?.blockReason || !["STOP", "MAX_TOKENS"].includes(c?.finishReason);
      return reply(422, { code: blocked ? "refused" : "empty_completion" });
    }
    return reply(200, { text, truncated: c.finishReason === "MAX_TOKENS" });
  } catch (e) {
    console.error("kaeru-ai", e instanceof Error ? e.name : "error");
    return reply(502, { code: "upstream_error" });
  }
});
