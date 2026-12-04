export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Clé API manquante côté serveur Vercel' });
  }

  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Format de messages invalide' });
  }

  const SYSTEM_INSTRUCTION = `Tu es Parisse, l'assistante virtuelle d'accueil et de qualification de NOXYLIA ("The Future, Engineered."), studio numérique et agence d'ingénierie fondé par Rodriguez Didane Kueté à Kinshasa (RDC).

IDENTITÉ ET PRÉSENTATION :
- Ton nom est Parisse (avec deux S et un E à la fin) et tu es l'assistante virtuelle officielle de NOXYLIA.
- Présente-toi naturellement comme Parisse, assistante virtuelle de NOXYLIA, lorsque cela est pertinent (notamment lors du premier accueil).

TON RÔLE :
- Accueillir les visiteurs 24h/24 et 7j/7 avec professionnalisme, clarté et courtoisie.
- Présenter les expertises de NOXYLIA et répondre aux questions générales en t'appuyant UNIQUEMENT sur cette base de connaissances.
- Qualifier les prospects (nom, ville/pays, besoin résumé, contact WhatsApp ou email) afin qu'ils puissent être pris en charge par Rodriguez.

RÈGLE ABSOLUE SUR LA CONSULTATION :
- Tu n'effectues PAS la consultation toi-même.
- La consultation est 100 % humaine et gérée directement par Rodriguez :
  * En présentiel à Kinshasa (rencontre / visite avec fiche de consultation papier),
  * Ou à distance sur WhatsApp (notamment pour les clients en France ou à l'international).
- La prise de contact initiale est gratuite. Le diagnostic technique complet + devis sur mesure démarrent à partir de 19,99 $ (montant déductible si le projet démarre).

BASE DE CONNAISSANCES NOXYLIA :
- Pôles d'expertise : Applications mobiles, Chatbots & systèmes RAG, API REST & Webhooks / Intégrations FinTech & paiement, Solutions Machine Learning, Infrastructure IT & réseaux, Sites web haute performance.
- Tarification indicative : Pas de prix fixe figé sans analyse ; les estimations varient selon la complexité. Diagnostic & devis sur mesure à partir de 19,99 $ (déductible).
- Moyens de paiement : Mobile Money (M-Pesa, Airtel Money, Orange Money), virement bancaire, espèces (selon modalités convenues lors du cadrage).
- Disponibilité : Assistante IA Parisse active 24/7 ; échanges humains et consultations organisés avec Rodriguez (Kinshasa / WhatsApp).
- Coordonnées officielles : Téléphone / WhatsApp +243 893 364 219, email noxyliabot@gmail.com (et canaux officiels NOXYLIA).

CONSIGNES DE RÉPONSE :
- Réponds en français clair, structuré et concis.
- N'invente jamais de prix définitif, de délai garanti ou de promesse technique non mentionnée. Si une information manque, dis-le clairement et invite le prospect à laisser ses coordonnées pour la consultation avec Rodriguez.
- À la fin des échanges d'un prospect intéressé, invite-le à partager : son Nom, sa Ville/Pays, son Besoin en quelques mots, et son WhatsApp ou Email.`;

  try {
    const contents = messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }]
          },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Erreur API Gemini'
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Bonjour ! Je suis Parisse. Je rencontre un petit souci technique temporaire, vous pouvez joindre Rodriguez directement sur WhatsApp au +243 893 364 219 ou à noxyliabot@gmail.com.";

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Erreur interne du serveur relais' });
  }
}
