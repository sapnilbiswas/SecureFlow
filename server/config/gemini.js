const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

/**
 * Initialize the Google Generative AI client.
 * Must be called once on server startup.
 */
const initGemini = () => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn(
      '[Gemini] GEMINI_API_KEY not set. AI features will use fallback responses.'
    );
    return null;
  }

  genAI = new GoogleGenerativeAI(apiKey);

  model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      temperature: 0.2,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 2048,
    },
  });

  console.log('[Gemini] Initialized with model: gemini-1.5-flash');
  return model;
};

/**
 * Get the initialized Gemini model instance.
 * @returns {import('@google/generative-ai').GenerativeModel | null}
 */
const getGeminiModel = () => {
  if (!model) {
    console.warn('[Gemini] Model not initialized. Call initGemini() first.');
    return null;
  }
  return model;
};

module.exports = { initGemini, getGeminiModel };
