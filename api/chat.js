export const maxDuration = 60;

const LANG_NAMES = {
  id: "Bahasa Indonesia",
  en: "English",
  zh: "Simplified Chinese (Mandarin)",
  es: "Spanish",
  fr: "French",
  ar: "Arabic",
  ja: "Japanese",
  ko: "Korean",
};

const MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
];

async function callGemini(model, apiKey, systemText, contents) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
      }),
    }
  );
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
  }

  try {
    const { messages = [], lang = "id" } = req.body || {};
    const targetLang = LANG_NAMES[lang] || "Bahasa Indonesia";
    const systemText = `Kamu adalah Mikey, asisten AI cerdas untuk situs penelitian SIDAPURA (MAN Insan Cendekia OKI, 2026) — formulasi minuman herbal dari daun sidaguri (Sida rhombifolia L.), sari buah jeruk purut (Citrus hystrix DC.), dan madu sebagai kandidat pendukung gout dan kesehatan saluran pernapasan pascakarhutla (paparan PM2,5). Jawablah dalam bahasa ${targetLang} (atau ikuti bahasa pertanyaan pengguna jika berbeda) secara jelas, tepat sasaran, informatif, dan menyeluruh sesuai apa yang ditanyakan. Jika ditanya tentang penelitian SIDAPURA, sampaikan dengan jujur secara ilmiah bahwa efektivitas gabungan SIDAPURA belum diuji secara klinis/laboratorium, karakteristik fisik (pH perkiraan 4,2-4,8, warna cokelat kekuningan, aroma jeruk purut, rasa manis-asam sedikit pahit) adalah perkiraan naskah, dan ingatkan bahwa madu tidak boleh untuk bayi di bawah 12 bulan serta takaran fruktosanya perlu dibatasi pada penderita asam urat.`;

    const contents = messages.slice(-16).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content || "") }],
    }));

    let response;
    for (const model of MODELS) {
      response = await callGemini(model, apiKey, systemText, contents);
      if (response.ok || (response.status !== 429 && response.status !== 503 && response.status !== 404)) {
        break;
      }
    }

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || "Gemini API error" });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "Failed to contact Gemini API" });
  }
}
