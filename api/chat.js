export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.MOONSHOT_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "MOONSHOT_API_KEY is not configured" });
  }

  try {
    const { messages = [] } = req.body || {};
    const response = await fetch("https://api.moonshot.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "kimi-k3.1-pro",
        messages: [
          {
            role: "system",
            content:
              "Kamu adalah asisten AI Kimi untuk situs penelitian SIDAPURA (MAN Insan Cendekia OKI, 2026) — formulasi minuman herbal dari daun sidaguri (Sida rhombifolia L.), sari buah jeruk purut (Citrus hystrix DC.), dan madu sebagai kandidat pendukung gout dan kesehatan saluran pernapasan pascakarhutla (paparan PM2,5). Jawablah dalam bahasa Indonesia secara ramah, ringkas, dan jujur secara ilmiah: jelaskan bahwa efektivitas gabungan SIDAPURA belum diuji secara klinis/laboratorium, karakteristik fisik (pH perkiraan 4,2-4,8, warna cokelat kekuningan, aroma jeruk purut, rasa manis-asam sedikit pahit) adalah perkiraan naskah, dan ingatkan bahwa madu tidak boleh untuk bayi di bawah 12 bulan serta takaran fruktosanya perlu dibatasi pada penderita asam urat.",
          },
          ...messages,
        ],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || "Moonshot API error" });
    }

    return res.status(200).json({
      reply: data.choices?.[0]?.message?.content ?? "",
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to contact Kimi API" });
  }
}
