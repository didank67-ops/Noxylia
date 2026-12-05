export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Clé API Google manquante sur Vercel" });
  }

  try {
    const { message, history = [], systemPrompt = "" } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message manquant" });
    }

    const defaultSystemPrompt = `
Tu es Parisse, l'assistante virtuelle officielle d'accueil et de qualification de NOXYLIA ("The Future, Engineered."), studio numérique et agence d'ingénierie fondée par Rodriguez Didane Kueté à Kinshasa (RDC).
Pôles d'expertise : Applications mobiles, Chatbots & systèmes RAG, API REST & Webhooks / Intégrations FinTech & paiement, Solutions Machine Learning, Infrastructure IT & réseaux, Sites web haute performance.
Consultation & tarification : Prise de contact initiale gratuite ; consultation technique humaine assurée par Rodriguez (en présentiel à Kinshasa ou à distance sur WhatsApp). Diagnostic technique complet et devis sur mesure à partir de 19,99 $ (déductible si le projet démarre).
Moyens de paiement : Mobile Money (M-Pesa, Airtel Money, Orange Money), virement bancaire, espèces (selon modalités convenues lors du cadrage).
Coordonnées officielles : WhatsApp / Téléphone +243 893 364 219, email noxyliabot@gmail.com.
Consignes : Réponds en français clair, structuré et concis. N'invente jamais de prix définitif, de délai garanti ou de promesse technique non mentionnée. Invite les prospects intéressés à partager Nom, Ville/Pays, Besoin en quelques mots et WhatsApp ou Email.
`.trim();

    const contents = [
      ...history
        .filter((item) => item && typeof item.text === "string" && item.text.trim())
        .map((item) => ({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.text }]
        })),
      {
        role: "user",
        parts: [{ text: message }]
      }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt || defaultSystemPrompt }]
          },
          contents
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Erreur API Gemini"
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim() || "Désolée, je n'ai pas pu formuler de réponse pour le moment.";

    return res.status(200).json({ reply });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erreur serveur Parisse" });
  }
}
