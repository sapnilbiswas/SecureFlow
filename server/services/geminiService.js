const { getGeminiModel } = require('../config/gemini');
const { RISK_LEVELS, RISK_THRESHOLDS } = require('@secureflow/shared/constants');

// ─── Fallback response when Gemini is unavailable ─
const GEMINI_FALLBACK_SCORE = {
  riskScore: 50,
  riskLevel: RISK_LEVELS.MEDIUM,
  explanation: 'AI scoring unavailable — manual review required.',
  reasoning: ['Gemini API is currently unavailable or not configured.'],
  flags: [],
};

/**
 * Parse a Gemini text response that is supposed to be JSON.
 * Extracts JSON from code fences if present.
 * @param {string} text
 * @returns {Object|null}
 */
const parseGeminiJSON = (text) => {
  try {
    // Try direct parse first
    return JSON.parse(text);
  } catch {
    // Extract from markdown code fence
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) {
      try {
        return JSON.parse(match[1].trim());
      } catch {
        return null;
      }
    }
    return null;
  }
};

/**
 * Determine risk level from score.
 * @param {number} score
 * @returns {string}
 */
const getRiskLevelFromScore = (score) => {
  if (score <= RISK_THRESHOLDS.LOW_MAX) return RISK_LEVELS.LOW;
  if (score <= RISK_THRESHOLDS.MEDIUM_MAX) return RISK_LEVELS.MEDIUM;
  if (score <= RISK_THRESHOLDS.HIGH_MAX) return RISK_LEVELS.HIGH;
  return RISK_LEVELS.CRITICAL;
};

// ─────────────────────────────────────────────────────────
//  1. scoreFraudTransaction
// ─────────────────────────────────────────────────────────
/**
 * Use Gemini to score a transaction for fraud risk.
 * @param {Object} transactionData - Full transaction document
 * @returns {Promise<import('@secureflow/shared/types').GeminiScoreResult>}
 */
const scoreFraudTransaction = async (transactionData) => {
  const model = getGeminiModel();
  if (!model) return GEMINI_FALLBACK_SCORE;

  const prompt = `
You are a financial fraud detection AI. Analyze the following transaction and return a JSON risk assessment.

Transaction Data:
${JSON.stringify(transactionData, null, 2)}

Evaluate these risk factors:
- Transaction amount (large amounts > $10,000 are higher risk)
- Location (foreign countries, unusual locations)
- Time of day (transactions at 0:00–6:00 AM are suspicious)
- Device fingerprint (new/unknown devices)
- Merchant category (gambling, crypto, wire transfers are higher risk)
- Pre-check flags already triggered: ${JSON.stringify(transactionData.flags || [])}

Return ONLY valid JSON (no markdown, no explanation outside JSON):
{
  "riskScore": <integer 0-100>,
  "riskLevel": <"low"|"medium"|"high"|"critical">,
  "explanation": "<one-sentence human-readable explanation>",
  "reasoning": ["<reason 1>", "<reason 2>", "<reason 3>"],
  "flags": ["<flag1>", "<flag2>"]
}

Risk score guidelines:
- 0–30: low risk, normal transaction
- 31–60: medium risk, some suspicious patterns
- 61–85: high risk, flagged for review
- 86–100: critical risk, likely fraud, block immediately
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseGeminiJSON(text);

    if (!parsed || typeof parsed.riskScore !== 'number') {
      console.error('[Gemini] Invalid response structure, using fallback');
      return GEMINI_FALLBACK_SCORE;
    }

    // Clamp score to 0–100
    const riskScore = Math.min(100, Math.max(0, Math.round(parsed.riskScore)));

    return {
      riskScore,
      riskLevel: parsed.riskLevel || getRiskLevelFromScore(riskScore),
      explanation: parsed.explanation || 'No explanation provided.',
      reasoning: Array.isArray(parsed.reasoning) ? parsed.reasoning : [],
      flags: Array.isArray(parsed.flags) ? parsed.flags : [],
    };
  } catch (err) {
    console.error('[Gemini] scoreFraudTransaction error:', err.message);
    return GEMINI_FALLBACK_SCORE;
  }
};

// ─────────────────────────────────────────────────────────
//  2. explainAnomaly
// ─────────────────────────────────────────────────────────
/**
 * Use Gemini to explain why a transaction is anomalous vs. user history.
 * @param {string} transactionId
 * @param {Object} transactionData - The flagged transaction
 * @param {Object[]} similarTransactions - Last 10 transactions for this user
 * @returns {Promise<import('@secureflow/shared/types').GeminiAnomalyResult>}
 */
const explainAnomaly = async (transactionId, transactionData, similarTransactions) => {
  const model = getGeminiModel();
  if (!model) {
    return {
      summary: 'AI anomaly explanation unavailable — manual review required.',
      anomalies: [],
      recommendation: 'Escalate to senior analyst for manual review.',
    };
  }

  const avgAmount =
    similarTransactions.length > 0
      ? similarTransactions.reduce((sum, t) => sum + t.amount, 0) / similarTransactions.length
      : 0;

  const prompt = `
You are a financial fraud analyst AI. A transaction has been flagged as potentially fraudulent.

FLAGGED TRANSACTION (ID: ${transactionId}):
${JSON.stringify(transactionData, null, 2)}

USER'S RECENT TRANSACTION HISTORY (last ${similarTransactions.length} transactions):
${JSON.stringify(
  similarTransactions.map((t) => ({
    amount: t.amount,
    currency: t.currency,
    merchantName: t.merchantName,
    merchantCategory: t.merchantCategory,
    location: t.location,
    timestamp: t.timestamp,
    status: t.status,
  })),
  null,
  2
)}

User's average transaction amount: $${avgAmount.toFixed(2)}

Analyze what makes this transaction anomalous compared to the user's normal behavior.

Return ONLY valid JSON:
{
  "summary": "<2-3 sentence summary of why this transaction is anomalous>",
  "anomalies": ["<specific anomaly 1>", "<specific anomaly 2>", "<specific anomaly 3>"],
  "recommendation": "<recommended action: approve|flag|block|escalate with reasoning>"
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseGeminiJSON(text);

    if (!parsed || !parsed.summary) {
      return {
        summary: 'Could not generate anomaly explanation.',
        anomalies: [],
        recommendation: 'Manual review recommended.',
      };
    }

    return {
      summary: parsed.summary || '',
      anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : [],
      recommendation: parsed.recommendation || 'Manual review recommended.',
    };
  } catch (err) {
    console.error('[Gemini] explainAnomaly error:', err.message);
    return {
      summary: 'AI explanation unavailable due to an error.',
      anomalies: [],
      recommendation: 'Escalate to senior analyst for manual review.',
    };
  }
};

// ─────────────────────────────────────────────────────────
//  3. naturalLanguageQuery
// ─────────────────────────────────────────────────────────
/**
 * Answer an analyst's natural language question using aggregated DB stats.
 * @param {string} userQuestion
 * @param {Object} aggregatedStats - Current DB statistics snapshot
 * @returns {Promise<import('@secureflow/shared/types').GeminiQueryResult>}
 */
const naturalLanguageQuery = async (userQuestion, aggregatedStats) => {
  const model = getGeminiModel();
  if (!model) {
    return {
      answer: 'AI query service is currently unavailable. Please try again later.',
      dataPoints: [],
      confidence: 'low',
    };
  }

  const prompt = `
You are SecureFlow AI, an intelligent fraud analytics assistant. An analyst has asked you a question about the fraud detection system.

CURRENT SYSTEM STATISTICS:
${JSON.stringify(aggregatedStats, null, 2)}

ANALYST QUESTION:
"${userQuestion}"

Answer the question based on the provided statistics. Be specific, cite numbers where relevant, and provide actionable insights.

Return ONLY valid JSON:
{
  "answer": "<comprehensive answer to the analyst's question>",
  "dataPoints": ["<specific data point 1>", "<specific data point 2>", "<specific data point 3>"],
  "confidence": "<high|medium|low — how confident you are based on available data>"
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseGeminiJSON(text);

    if (!parsed || !parsed.answer) {
      return {
        answer: 'Unable to generate a response. Please rephrase your question.',
        dataPoints: [],
        confidence: 'low',
      };
    }

    return {
      answer: parsed.answer || '',
      dataPoints: Array.isArray(parsed.dataPoints) ? parsed.dataPoints : [],
      confidence: parsed.confidence || 'medium',
    };
  } catch (err) {
    console.error('[Gemini] naturalLanguageQuery error:', err.message);
    return {
      answer: 'An error occurred while processing your query. Please try again.',
      dataPoints: [],
      confidence: 'low',
    };
  }
};

module.exports = {
  scoreFraudTransaction,
  explainAnomaly,
  naturalLanguageQuery,
};
