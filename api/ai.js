// Server function: keeps the Gemini API key secret (set GEMINI_API_KEY in Vercel).
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is missing" });
  const { prompt, images } = req.body || {};
  if (typeof prompt !== "string" || !prompt || prompt.length > 8000)
    return res.status(400).json({ error: "Bad prompt" });
  const parts = [{ text: prompt }];
  for (const data of (images || []).slice(0, 1))
    parts.push({ inline_data: { mime_type: "image/jpeg", data } });
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    }
  );
  const out = await r.json();
  if (!r.ok) return res.status(502).json({ error: out.error?.message || "AI error" });
  try {
    const text = out.candidates[0].content.parts.map((p) => p.text || "").join("");
    return res.status(200).json(JSON.parse(text));
  } catch {
    return res.status(502).json({ error: "AI returned invalid JSON" });
  }
}
