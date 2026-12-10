import { GoogleGenAI } from '@google/genai'
import { createOpenAiCompletion, getGeminiModelCandidates, resolveAiProvider } from '@/lib/feedback/ai'
import { buildFallbackNarrative, type NarrativeInput } from './validation-report'

export type Narrative = { summary: string; priorities: string[]; source: 'ai' | 'fallback' }

const SYSTEM = `Tu aides un créateur de SaaS à lire les résultats d'une campagne de test. Réponds en français, en JSON strict : {"summary": string, "priorities": string[]}.
"summary" : 3 phrases maximum, factuelles, sans promesse. "priorities" : 3 éléments maximum, du plus important au moins important, chacun une action concrète.
N'invente aucun chiffre : utilise uniquement les données fournies. Si le nombre de rapports est faible, dis-le.`

function parse(text: string | null | undefined): { summary: string; priorities: string[] } | null {
  if (!text) return null
  try {
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    const value = JSON.parse(cleaned) as { summary?: unknown; priorities?: unknown }
    if (typeof value.summary !== 'string' || !value.summary.trim()) return null
    const priorities = Array.isArray(value.priorities) ? value.priorities.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, 3).map((p) => p.trim().slice(0, 300)) : []
    return { summary: value.summary.trim().slice(0, 900), priorities }
  } catch {
    return null
  }
}

/** Synthèse rédigée par l'IA ; toute erreur (clé absente, quota, réponse invalide) retombe sur le texte déterministe. */
export async function generateCampaignNarrative(input: NarrativeInput): Promise<Narrative> {
  const fallback = { ...buildFallbackNarrative(input), source: 'fallback' as const }
  if (input.summary.reportsCount === 0) return fallback
  const payload = JSON.stringify({
    campagne: input.campaignName,
    rapports: input.summary.reportsCount,
    reussite_globale_pct: input.summary.overallSuccessRate,
    note_moyenne: input.summary.avgRating,
    parcours: input.summary.taskStats.map((t) => ({ titre: t.title, reussite_pct: t.successRate, impossibles: t.impossible, difficiles: t.difficult, problemes: t.issues.slice(0, 3), suggestions: t.suggestions.slice(0, 2) })),
    points_apprecies: input.summary.liked.slice(0, 4),
  })
  try {
    if (resolveAiProvider() === 'gemini') {
      if (!process.env.GEMINI_API_KEY) return fallback
      for (const model of getGeminiModelCandidates(process.env.GEMINI_FEEDBACK_MODEL).slice(0, 2)) {
        try {
          const response = await new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: payload }] }],
            config: { systemInstruction: SYSTEM, temperature: 0.2, responseMimeType: 'application/json' },
          })
          const parsed = parse(response.text)
          if (parsed) return { ...parsed, source: 'ai' }
        } catch {
          // essai suivant
        }
      }
      return fallback
    }
    if (!process.env.OPENAI_API_KEY) return fallback
    const response = await createOpenAiCompletion({
      model: process.env.OPENAI_FEEDBACK_MODEL || 'gpt-5.6-luna',
      temperature: 0.2,
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: payload }],
      response_format: { type: 'json_object' },
    })
    const parsed = parse(response.choices[0]?.message?.content)
    return parsed ? { ...parsed, source: 'ai' } : fallback
  } catch (error) {
    console.error('[Campaign narrative] fallback utilisé', error instanceof Error ? error.message : error)
    return fallback
  }
}
