// server/services/aiAdvisorService.js
// Unit I (fs/path JSON corpus) + Unit VI (OpenAI API, Gemini API, Vector Embeddings RAG & Prompt Engineering)
const fs = require('fs');
const path = require('path');
const https = require('https');

const CORPUS_PATH = path.resolve(__dirname, '../data/hydrologyCorpus.json');

// Load grounded hydrogeology corpus via Node fs module
function loadCorpus() {
  try {
    const raw = fs.readFileSync(CORPUS_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[AIAdvisor] Failed to load hydrologyCorpus.json:', err.message);
    return [];
  }
}

const CORPUS_DOCS = loadCorpus();

// Tokenize & stem light stop-words for deterministic TF-IDF vector embeddings
const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'of', 'to', 'in', 'for',
  'with', 'by', 'as', 'from', 'or', 'that', 'this', 'are', 'be', 'it', 'into',
  'what', 'why', 'how', 'when', 'where', 'can', 'does', 'do', 'my', 'your'
]);

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// Build IDF vocabulary across corpus once at startup
const VOCAB_IDF = (() => {
  const docFreq = new Map();
  const N = CORPUS_DOCS.length || 1;
  CORPUS_DOCS.forEach((doc) => {
    const uniq = new Set(tokenize(`${doc.title} ${doc.category} ${doc.content}`));
    uniq.forEach((tok) => docFreq.set(tok, (docFreq.get(tok) || 0) + 1));
  });
  const idf = new Map();
  docFreq.forEach((df, tok) => {
    idf.set(tok, Math.log((N + 1) / (df + 0.5)) + 1);
  });
  return idf;
})();

function computeTfIdfVector(text) {
  const tokens = tokenize(text);
  const tf = new Map();
  tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
  const vec = new Map();
  let normSq = 0;
  tf.forEach((count, tok) => {
    const weight = (1 + Math.log(count)) * (VOCAB_IDF.get(tok) || 1.2);
    vec.set(tok, weight);
    normSq += weight * weight;
  });
  return { vec, norm: Math.sqrt(normSq) || 1 };
}

function cosineSimilarity(a, b) {
  let dot = 0;
  a.vec.forEach((val, key) => {
    if (b.vec.has(key)) {
      dot += val * b.vec.get(key);
    }
  });
  return dot / (a.norm * b.norm);
}

function cosineArraySimilarity(arrA, arrB) {
  if (!arrA || !arrB || arrA.length !== arrB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < arrA.length; i++) {
    dot += arrA[i] * arrB[i];
    normA += arrA[i] * arrA[i];
    normB += arrB[i] * arrB[i];
  }
  return dot / ((Math.sqrt(normA) || 1) * (Math.sqrt(normB) || 1));
}

// Precompute offline TF-IDF document vectors
const PRECOMPUTED_CORPUS_VECTORS = CORPUS_DOCS.map((doc) => ({
  doc,
  vector: computeTfIdfVector(`${doc.title} ${doc.title} ${doc.category} ${doc.content}`)
}));

// Cache OpenAI embeddings if OPENAI_API_KEY is enabled
let openAiCorpusEmbeddings = null;
let openAiCooldownUntil = 0;

function isOpenAiUsable() {
  return Date.now() >= openAiCooldownUntil;
}

function httpsJsonPost(hostname, reqPath, headers, bodyObj, timeoutMs = 8000) {
  const payload = JSON.stringify(bodyObj);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname,
        path: reqPath,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          ...headers
        },
        timeout: timeoutMs
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, data: null });
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('External LLM request timeout'));
    });
    req.write(payload);
    req.end();
  });
}

function isNonEmptyKey(val) {
  return Boolean(val && String(val).trim().length > 8);
}

class AIAdvisorService {
  static getProviderStatus() {
    const openaiConfigured = isNonEmptyKey(process.env.OPENAI_API_KEY);
    const geminiConfigured = isNonEmptyKey(process.env.GEMINI_API_KEY);
    const geminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    const openaiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
    return {
      openaiConfigured,
      openaiModel,
      openaiEmbeddingModel: 'text-embedding-3-small',
      geminiConfigured,
      geminiModel,
      ragVectorEngine: openaiConfigured && isOpenAiUsable() ? 'OPENAI_TEXT_EMBEDDING_3_SMALL' : 'LOCAL_TFIDF_COSINE_VECTOR',
      activeEngine: geminiConfigured
        ? 'GEMINI_RAG_PIPELINE'
        : openaiConfigured && isOpenAiUsable()
        ? 'OPENAI_RAG_PIPELINE'
        : 'RAG_VECTOR_EXPERT_ENGINE',
      externalLlmAvailable: openaiConfigured || geminiConfigured
    };
  }

  static async callGeminiWithFallback(
    promptText,
    { temperature = 0.45, maxOutputTokens = 550, responseMimeType = null } = {}
  ) {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    const primaryModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    const candidateModels = [...new Set([primaryModel, 'gemini-flash-lite-latest'])];
    const errors = [];

    for (const model of candidateModels) {
      const generationConfig = { temperature, maxOutputTokens };
      if (responseMimeType) {
        generationConfig.responseMimeType = responseMimeType;
      }
      const res = await httpsJsonPost(
        'generativelanguage.googleapis.com',
        `/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        { 'x-goog-api-key': apiKey },
        {
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig
        },
        process.env.NODE_ENV === 'test' ? 4000 : 7500
      );
      const parts = res.data?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter((p) => !p.thought && typeof p.text === 'string' && p.text.trim())
        .map((p) => p.text)
        .join('\n')
        .trim();
      if (res.status >= 200 && res.status < 300 && text) {
        return { text, model };
      }
      errors.push(`${model}: ${res.data?.error?.message || `HTTP ${res.status || 'ERR'}`}`);
    }
    throw new Error(errors[0] || 'Gemini models unavailable');
  }

  /**
   * Vector Embeddings + Cosine Similarity Semantic Retrieval (RAG)
   */
  static async retrieveRelevantChunks(query, topK = 3) {
    // 1. Live OpenAI Embeddings path when OPENAI_API_KEY is configured and not in quota cooldown
    if (isNonEmptyKey(process.env.OPENAI_API_KEY) && isOpenAiUsable() && CORPUS_DOCS.length > 0) {
      try {
        if (!openAiCorpusEmbeddings) {
          const corpusRes = await httpsJsonPost(
            'api.openai.com',
            '/v1/embeddings',
            { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` },
            {
              model: 'text-embedding-3-small',
              input: CORPUS_DOCS.map((d) => `${d.title}: ${d.content}`)
            }
          );
          if (corpusRes.status === 200 && Array.isArray(corpusRes.data?.data)) {
            openAiCorpusEmbeddings = corpusRes.data.data.map((d) => d.embedding);
          } else if (corpusRes.status === 401 || corpusRes.status === 429) {
            openAiCooldownUntil = Date.now() + 5 * 60 * 1000;
          }
        }

        if (openAiCorpusEmbeddings) {
          const qRes = await httpsJsonPost(
            'api.openai.com',
            '/v1/embeddings',
            { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` },
            { model: 'text-embedding-3-small', input: query }
          );
          const qEmb = qRes.data?.data?.[0]?.embedding;
          if (qEmb) {
            return CORPUS_DOCS.map((doc, idx) => ({
              ...doc,
              similarity: Number(cosineArraySimilarity(qEmb, openAiCorpusEmbeddings[idx]).toFixed(3)),
              embeddingEngine: 'OPENAI_TEXT_EMBEDDING_3_SMALL'
            }))
              .sort((a, b) => b.similarity - a.similarity)
              .slice(0, topK);
          }
        }
      } catch (err) {
        console.warn('[AIAdvisor] OpenAI Embeddings fallback to TF-IDF vectors:', err.message);
      }
    }

    // 2. Deterministic TF-IDF Vector Cosine Similarity Engine (Always available, zero external dependency)
    const qVec = computeTfIdfVector(query);
    return PRECOMPUTED_CORPUS_VECTORS.map(({ doc, vector }) => ({
      ...doc,
      similarity: Number(cosineSimilarity(qVec, vector).toFixed(3)),
      embeddingEngine: 'LOCAL_TFIDF_COSINE_VECTOR'
    }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  /**
   * Main RAG Question Answering Endpoint
   * Supports mode: 'detailed' (comprehensive tutor) or 'socratic' (Dr. Jal 2-3 sentence + guiding question)
   */
  static async askQuestion({ question, context = {}, mode = 'detailed', preferredProvider = 'auto' }) {
    const isSocratic = mode === 'socratic';
    const providerChoice = ['auto', 'gemini', 'openai', 'local'].includes(preferredProvider)
      ? preferredProvider
      : 'auto';
    const retrieved = await this.retrieveRelevantChunks(question, 3);
    const strongMatches = retrieved.filter((c) => c.similarity > 0.05);
    const evidenceChunks = strongMatches.length > 0 ? strongMatches : retrieved.slice(0, 2);

    const scenarioReview =
      context.currentWaterTable !== undefined && context.stageOfExtraction !== undefined
        ? this.generateDiagnosticReview(context)
        : '';

    const evidenceBlock = evidenceChunks
      .map((c, i) => `[${i + 1}] ${c.title} (${c.source}): ${c.content}`)
      .join('\n\n');

    const systemPersona = isSocratic
      ? 'You are Dr. Jal, an encouraging Socratic hydrogeology mentor inside AquaQuest. Answer strictly from the evidence in 2-3 clear sentences naming exact hydrological mechanisms, then end on a new line with "*Guiding Question:* " followed by one short thought-provoking Socratic question.'
      : 'You are Neer / AquaMentor, a scientific hydrogeology tutor. Ground your answer strictly in the provided RAG evidence chunks and simulation state. Never fabricate real-time field sensor measurements.';

    const providerStatus = this.getProviderStatus();
    const fallbackNotices = [];

    const tryGemini = async () => {
      if (!providerStatus.geminiConfigured) {
        if (providerChoice === 'gemini') fallbackNotices.push('Gemini key is not configured; using grounded local RAG.');
        return null;
      }
      try {
        const promptText = `${systemPersona}\n\nUse the retrieved evidence below:\n${evidenceBlock}\n\nContext: ${JSON.stringify(context)}\n\nQuestion: ${question}`;
        const gem = await this.callGeminiWithFallback(promptText, {
          temperature: 0.45,
          maxOutputTokens: isSocratic ? 260 : 550
        });
        return {
          source: 'GEMINI_RAG_PIPELINE',
          mode: isSocratic ? 'socratic' : 'detailed',
          mentorPersona: isSocratic ? 'Dr. Jal (Socratic Mentor)' : 'Neer AI / AquaMentor',
          topic: evidenceChunks[0]?.title || 'Hydrogeology Guidance',
          answer: gem.text,
          scenarioReview,
          providerMeta: {
            ...providerStatus,
            geminiModel: gem.model,
            usedEngine: 'GEMINI_RAG_PIPELINE',
            fallbackNotice: fallbackNotices.join(' ') || null
          },
          retrievedSources: evidenceChunks.map(({ id, title, source, category, similarity, embeddingEngine }) => ({
            id,
            title,
            source,
            category,
            similarity,
            embeddingEngine
          }))
        };
      } catch (err) {
        fallbackNotices.push(`Gemini unavailable (${err.message}); using fallback.`);
        console.warn('[AIAdvisor] Gemini fallback:', err.message);
        return null;
      }
    };

    const tryOpenAI = async () => {
      if (!providerStatus.openaiConfigured) {
        if (providerChoice === 'openai') fallbackNotices.push('OpenAI key is not configured; using fallback.');
        return null;
      }
      if (providerChoice === 'auto' && !isOpenAiUsable()) {
        return null;
      }
      try {
        const res = await httpsJsonPost(
          'api.openai.com',
          '/v1/chat/completions',
          { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` },
          {
            model: providerStatus.openaiModel,
            temperature: isSocratic ? 0.35 : 0.4,
            max_tokens: isSocratic ? 260 : 550,
            messages: [
              { role: 'system', content: systemPersona },
              {
                role: 'user',
                content: `Evidence:\n${evidenceBlock}\n\nSimulation Context: ${JSON.stringify(context)}\n\nStudent Question: ${question}`
              }
            ]
          }
        );
        const text = res.data?.choices?.[0]?.message?.content;
        if (res.status >= 200 && res.status < 300 && text) {
          return {
            source: 'OPENAI_RAG_PIPELINE',
            mode: isSocratic ? 'socratic' : 'detailed',
            mentorPersona: isSocratic ? 'Dr. Jal (Socratic Mentor)' : 'Neer AI / AquaMentor',
            topic: evidenceChunks[0]?.title || 'Hydrogeology Guidance',
            answer: text,
            scenarioReview,
            providerMeta: { ...providerStatus, usedEngine: 'OPENAI_RAG_PIPELINE', fallbackNotice: null },
            retrievedSources: evidenceChunks.map(({ id, title, source, category, similarity, embeddingEngine }) => ({
              id,
              title,
              source,
              category,
              similarity,
              embeddingEngine
            }))
          };
        }
        if (res.status === 401 || res.status === 429) {
          openAiCooldownUntil = Date.now() + 5 * 60 * 1000;
        }
        fallbackNotices.push(`OpenAI unavailable (${res.data?.error?.message || `HTTP ${res.status}`}).`);
      } catch (err) {
        fallbackNotices.push(`OpenAI connection failed (${err.message}).`);
        console.warn('[AIAdvisor] OpenAI LLM fallback:', err.message);
      }
      return null;
    };

    if (providerChoice === 'gemini') {
      const gemOut = await tryGemini();
      if (gemOut) return gemOut;
    } else if (providerChoice === 'openai') {
      const oaiOut = await tryOpenAI();
      if (oaiOut) return oaiOut;
    } else if (providerChoice === 'auto') {
      const gemOut = await tryGemini();
      if (gemOut) return gemOut;
      const oaiOut = await tryOpenAI();
      if (oaiOut) return oaiOut;
    }

    // Deterministic Grounded RAG Response Synthesis
    const primary = evidenceChunks[0];
    const secondary = evidenceChunks[1];

    let synthesizedAnswer;
    if (isSocratic) {
      const lead = primary && primary.similarity >= 0.05
        ? `**Dr. Jal (${primary.title}):** ${primary.content.split('. ').slice(0, 2).join('. ')}.`
        : '**Dr. Jal:** Every aquifer behaves like a shared bank account where annual extraction must stay below annual monsoon + managed recharge.';
      const guidingQuestion =
        context?.waterQualityTds > 700
          ? 'Looking at your basin TDS right now, would pouring runoff directly down a shaft help or worsen contamination before treating the source?'
          : context?.stageOfExtraction > 95
          ? 'Since pumping currently exceeds recharge, which farm or urban lever would reduce draft fastest in your watershed?'
          : 'How might carving check-dam pockets or switching crops prepare this aquifer for a low-monsoon season?';
      synthesizedAnswer = `${lead}\n\n*Guiding Question:* ${guidingQuestion}`;
    } else if (primary && primary.similarity >= 0.08) {
      synthesizedAnswer = `### ${primary.title}\n${primary.content}`;
      if (secondary && secondary.similarity >= 0.08) {
        synthesizedAnswer += `\n\n**Related Hydrogeological Context — ${secondary.title}:**\n${secondary.content}`;
      }
      synthesizedAnswer += `\n\n*Grounded from: ${primary.source}*`;
    } else {
      synthesizedAnswer = `Hello! I am **AquaMentor (Neer AI)**, your grounded hydrogeology guide.\n\nCore Principles:\n- **Water Balance:** Sustainable groundwater requires Annual Extraction ≤ Annual Natural + Artificial Recharge.\n- **Darcy's Law:** Flow rate depends on hydraulic conductivity (K) and gradient (dh/dl).\n- **Water Quality:** Over-pumping past 30 mbgl mobilizes deep fluoride/arsenic, and coastal overdraft pulls seawater inland at a 1:40 Ghyben-Herzberg ratio.\n\nAsk me about *Darcy's Law*, *Ghyben-Herzberg coastal intrusion*, *Drip irrigation vs Paddy*, *Check dams*, *CGWB 2025 statistics*, or *BIS drinking water limits*!`;
    }

    return {
      source: 'RAG_VECTOR_EXPERT_ENGINE',
      mode: isSocratic ? 'socratic' : 'detailed',
      mentorPersona: isSocratic ? 'Dr. Jal (Socratic Mentor)' : 'Neer AI / AquaMentor',
      topic: primary?.title || 'Groundwater Conservation Principles',
      answer: synthesizedAnswer,
      scenarioReview:
        scenarioReview || 'Tip: Balance recharge infrastructure (check dams, RWH) with agricultural demand reduction (drip + millets).',
      providerMeta: {
        ...providerStatus,
        usedEngine: 'RAG_VECTOR_EXPERT_ENGINE',
        fallbackNotice: fallbackNotices.join(' ') || null
      },
      retrievedSources: evidenceChunks.map(({ id, title, source, category, similarity, embeddingEngine }) => ({
        id,
        title,
        source,
        category,
        similarity,
        embeddingEngine
      }))
    };
  }

  /**
   * Socratic Progressive Hint System (Hint Levels 1 -> 2 -> 3)
   */
  static generateProgressiveHint({ state = {}, hintLevel = 1 }) {
    const level = Math.min(3, Math.max(1, Number(hintLevel) || 1));
    const soe = state.stageOfExtraction || 95;
    const tds = state.waterQualityTds || 450;
    const depth = state.currentWaterTable || 25;
    const enacted = new Set(state.enactedPolicies || []);
    const isCoastal = Boolean(state.aquiferParams?.isCoastal);

    if (level === 1) {
      if (tds > 700) {
        return {
          hintLevel: 1,
          title: 'Socratic Clue 1: Look Beneath the Surface Chemistry',
          hint: 'Notice your TDS level is rising above potable limits (500 mg/L). Think: is contamination coming from an industrial point source, coastal saltwater, or deep rock mineral leaching?'
        };
      }
      if (soe > 95) {
        return {
          hintLevel: 1,
          title: 'Socratic Clue 1: Check the Inflow vs Outflow Balance',
          hint: 'Your Stage of Extraction exceeds replenishment. Consider BOTH sides of the water balance: cutting agricultural waste AND increasing monsoon infiltration.'
        };
      }
      return {
        hintLevel: 1,
        title: 'Socratic Clue 1: Resilience Across Dry Seasons',
        hint: 'Even when monsoon recharge looks safe, summer evaporation and El Niño droughts rapidly draw down unconfined aquifers. Prepare buffers before dry turns hit!'
      };
    }

    if (level === 2) {
      if (isCoastal && (state.saltwaterWedgeKm || 0) > 1.2) {
        return {
          hintLevel: 2,
          title: 'Socratic Clue 2: Coastal Hydraulic Barrier',
          hint: 'Per the Ghyben-Herzberg relation, lowering coastal water tables lets seawater creep inland. You need freshwater injection along the coast plus reduced shoreline pumping.'
        };
      }
      if (tds > 700) {
        return {
          hintLevel: 2,
          title: 'Socratic Clue 2: Stop the Source Before Diluting',
          hint: 'CGWB warns against injecting water into contaminated zones before sealing pollution sources. Pair industrial effluent Zero Liquid Discharge with biological wetland treatment.'
        };
      }
      return {
        hintLevel: 2,
        title: 'Socratic Clue 2: Sector Leverage',
        hint: 'Agriculture accounts for ~72% of basin extraction. Efficiency upgrades on farms paired with ravine check dams yield the highest drop in Stage of Extraction per dollar spent.'
      };
    }

    // Level 3: Specific un-enacted policy recommendation
    const candidates = [];
    if (tds > 700 && !enacted.has('IND_ZERO_LIQUID_DISCHARGE')) candidates.push('Zero Liquid Discharge (ZLD)');
    if (isCoastal && !enacted.has('IND_INJECTION_WELLS')) candidates.push('Filtered Recharge Shafts & Coastal Barrier');
    if (!enacted.has('IND_CHECK_DAMS_WATERSHED')) candidates.push('Cascade of Check Dams & Percolation Tanks');
    if (!enacted.has('AGRI_DRIP_IRRIGATION')) candidates.push('Precision Drip & Sprinkler Micro-Irrigation');
    if (!enacted.has('AGRI_CROP_DIVERSIFICATION')) candidates.push('Crop Diversification (Millets & Pulses)');
    if (!enacted.has('DOM_ROOFTOP_RWH')) candidates.push('Mandatory Rooftop Rainwater Harvesting');

    return {
      hintLevel: 3,
      title: 'Socratic Clue 3: Recommended Next Engineering Action',
      hint:
        candidates.length > 0
          ? `Based on your basin at ${depth} mbgl and ${soe}% SOE, prioritize enacting: ${candidates.slice(0, 2).join(' + ')}.`
          : 'Your key structural policies are enacted! Monitor seasonal revenue and maintain safe extraction below 85%.'
    };
  }

  /**
   * AI Decision Explanation (Post-Turn or Post-Mission Analysis)
   */
  static explainSimulationStrategy(state = {}) {
    const enacted = state.enactedPolicies || [];
    const logs = state.turnLogs || [];
    const lastLog = logs[logs.length - 1] || {};
    const strengths = [];
    const warnings = [];

    if (enacted.includes('AGRI_DRIP_IRRIGATION') || enacted.includes('AGRI_CROP_DIVERSIFICATION')) {
      strengths.push('Targeted agricultural extraction—cutting the largest sectoral groundwater sink.');
    } else {
      warnings.push('Agricultural demand remains unoptimized; flood irrigation and water-intensive crops drive high draft.');
    }

    if (enacted.includes('IND_CHECK_DAMS_WATERSHED') || enacted.includes('DOM_ROOFTOP_RWH') || enacted.includes('IND_INJECTION_WELLS')) {
      strengths.push('Deployed Managed Aquifer Recharge (MAR) infrastructure to capture monsoon rainfall.');
    } else {
      warnings.push('No artificial recharge infrastructure enacted yet—monsoon rainfall is mostly lost to surface runoff.');
    }

    if ((state.waterQualityTds || 400) > 650 && !enacted.includes('IND_ZERO_LIQUID_DISCHARGE')) {
      warnings.push('Elevated TDS persists without Zero Liquid Discharge (ZLD) treatment or wetland phytoremediation.');
    }

    return {
      summary: lastLog.message || `Basin currently at ${state.currentWaterTable} mbgl (${state.stageOfExtraction}% SOE).`,
      strengths,
      warnings,
      sustainabilityScore: state.sustainabilityScore
    };
  }

  /**
   * Teacher AI Quiz Question Draft Generator (OpenAI / Gemini + Curated CGWB Grounded Fallback)
   */
  static async generateQuizDraft({ topic = 'RECHARGE', difficulty = 'INTERMEDIATE', count = 3 }) {
    const requestedCount = Math.min(5, Math.max(1, Number(count) || 2));
    const topicDocs = CORPUS_DOCS.filter((d) => d.category === topic || topic === 'ALL');
    const sourcePool = topicDocs.length > 0 ? topicDocs : CORPUS_DOCS;
    const providerStatus = this.getProviderStatus();

    const sanitizeQuestions = (rawList) => {
      if (!Array.isArray(rawList)) return [];
      return rawList
        .filter(
          (q) =>
            q &&
            typeof q.question === 'string' &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            Number.isInteger(Number(q.correctOptionIndex)) &&
            Number(q.correctOptionIndex) >= 0 &&
            Number(q.correctOptionIndex) <= 3
        )
        .slice(0, requestedCount)
        .map((q, i) => ({
          question: q.question.trim(),
          options: q.options.map((o) => String(o).trim()),
          correctOptionIndex: Number(q.correctOptionIndex),
          explanation: String(q.explanation || 'Grounded in CGWB hydrogeology principles.').trim(),
          practicalTip: String(q.practicalTip || 'Apply this principle in your local basin strategy.').trim(),
          topic,
          difficulty,
          xpReward: difficulty === 'ADVANCED' ? 35 : 25,
          sourceCitation: sourcePool[i % sourcePool.length]?.source || 'CGWB Hydrogeology Corpus',
          reviewStatus: 'DRAFT_PENDING_TEACHER_APPROVAL'
        }));
    };

    const parseJsonArray = (rawText) => {
      const cleaned = String(rawText || '')
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const start = cleaned.indexOf('[');
      const end = cleaned.lastIndexOf(']');
      const jsonSlice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
      return JSON.parse(jsonSlice);
    };

    const quizPrompt = `Generate ${requestedCount} multiple-choice questions on "${topic}" (${difficulty} difficulty) strictly grounded in these facts:\n${sourcePool
      .slice(0, 3)
      .map((d) => `- ${d.title}: ${d.content}`)
      .join('\n')}\n\nReturn ONLY a raw JSON array of objects with exact keys: question, options (array of 4 strings), correctOptionIndex (0-3), explanation, practicalTip.`;

    if (providerStatus.geminiConfigured) {
      try {
        const gem = await this.callGeminiWithFallback(quizPrompt, {
          temperature: 0.4,
          maxOutputTokens: 900,
          responseMimeType: 'application/json'
        });
        const parsed = sanitizeQuestions(parseJsonArray(gem.text));
        if (parsed.length > 0) {
          return {
            success: true,
            source: 'GEMINI_QUIZ_GENERATOR',
            generatedCount: parsed.length,
            topic,
            difficulty,
            questions: parsed
          };
        }
      } catch (err) {
        console.warn('[AIAdvisor] Gemini quiz draft fallback:', err.message);
      }
    }

    if (providerStatus.openaiConfigured && isOpenAiUsable()) {
      try {
        const res = await httpsJsonPost(
          'api.openai.com',
          '/v1/chat/completions',
          { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` },
          {
            model: providerStatus.openaiModel,
            temperature: 0.4,
            messages: [
              { role: 'system', content: 'You are a hydrogeology educator returning valid JSON arrays only.' },
              { role: 'user', content: quizPrompt }
            ]
          }
        );
        const raw = res.data?.choices?.[0]?.message?.content;
        const parsed = sanitizeQuestions(parseJsonArray(raw));
        if (parsed.length > 0) {
          return {
            success: true,
            source: 'OPENAI_QUIZ_GENERATOR',
            generatedCount: parsed.length,
            topic,
            difficulty,
            questions: parsed
          };
        }
      } catch (err) {
        console.warn('[AIAdvisor] OpenAI quiz draft fallback:', err.message);
      }
    }

    const draftBank = {
      AQUIFERS: [
        {
          question: 'Which geological formation typically exhibits the highest Specific Yield (Sy)?',
          options: ['Unweathered granite', 'Dense clay aquitard', 'Coarse alluvial sand and gravel', 'Solid slate'],
          correctOptionIndex: 2,
          explanation: 'Coarse alluvial sand and gravel have large interconnected pores, releasing ~20-25% water by gravity.',
          practicalTip: 'Alluvial aquifers recover slower from overdraft pollution even when storage is high.'
        },
        {
          question: 'What creates a "Cone of Depression" around an active tube well?',
          options: [
            'Natural rainwater percolation',
            'Pumping faster than Darcy lateral inflow, causing localized water-table drawdown',
            'Installing rooftop RWH',
            'Planting millets'
          ],
          correctOptionIndex: 1,
          explanation: 'Steep drawdown forms an inverted cone around the well casing, drying nearby shallow wells.',
          practicalTip: 'Regulating pump spacing prevents mutual well interference.'
        }
      ],
      RECHARGE: [
        {
          question: 'Which structure is best suited when an impermeable clay layer blocks surface percolation?',
          options: [
            'Unfiltered open pond',
            'Filtered Recharge Shaft / Injection Well piercing the clay aquitard',
            'Concrete parking lot',
            'Deeper extraction pump'
          ],
          correctOptionIndex: 1,
          explanation: 'A recharge shaft conducts filtered water safely past impermeable clay layers into deep aquifers.',
          practicalTip: 'Always install silt traps and first-flush filters above injection shafts.'
        },
        {
          question: 'In rooftop RWH sizing, what runoff coefficient applies to a standard concrete terrace?',
          options: ['0.15', '0.40', '0.85', '1.50'],
          correctOptionIndex: 2,
          explanation: 'Concrete roofs shed ~85% of rainfall after minimal surface wetting and evaporation loss.',
          practicalTip: 'Calculate annual yield via Area (m2) x Rainfall (m) x 0.85 x 1000 L.'
        }
      ],
      IRRIGATION: [
        {
          question: 'Why do smart grid-connected solar pumps curb groundwater over-extraction?',
          options: [
            'They stop working in summer',
            'Farmers earn revenue by feeding surplus solar electricity back to the grid instead of over-pumping',
            'They only pump brackish water',
            'They reduce soil fertility'
          ],
          correctOptionIndex: 1,
          explanation: 'Grid buyback gives farmers a direct financial reward for turning irrigation pumps off.',
          practicalTip: 'Combines clean energy transition with sustainable groundwater demand.'
        }
      ],
      POLLUTION: [
        {
          question: 'What is the BIS IS 10500 acceptable limit for Nitrate (NO3-) in drinking groundwater?',
          options: ['5 mg/L', '45 mg/L', '250 mg/L', '1,000 mg/L'],
          correctOptionIndex: 1,
          explanation: 'Nitrate above 45 mg/L poses infant methemoglobinemia risk and signals urea/sewage leaching.',
          practicalTip: 'Remember: boiling does NOT remove nitrate.'
        }
      ],
      GOVERNANCE: [
        {
          question: 'Under India’s Dynamic Ground Water Assessment 2025, how many units were Over-Exploited?',
          options: ['12 out of 6,762', '730 out of 6,762', '4,990 out of 6,762', '6,500 out of 6,762'],
          correctOptionIndex: 1,
          explanation: 'CGWB 2025 categorized 730 of 6,762 assessment units as Over-Exploited (>100% extraction).',
          practicalTip: 'National averages hide severe regional overdraft clusters.'
        }
      ]
    };

    const pool = draftBank[topic] || [...draftBank.RECHARGE, ...draftBank.AQUIFERS, ...draftBank.POLLUTION];
    const drafts = pool.slice(0, requestedCount).map((q, i) => ({
      ...q,
      topic,
      difficulty,
      xpReward: difficulty === 'ADVANCED' ? 35 : 25,
      sourceCitation: sourcePool[i % sourcePool.length]?.source || 'CGWB Hydrogeology Corpus',
      reviewStatus: 'DRAFT_PENDING_TEACHER_APPROVAL'
    }));

    return {
      success: true,
      source: 'LOCAL_CURATED_BANK',
      generatedCount: drafts.length,
      topic,
      difficulty,
      questions: drafts
    };
  }

  /**
   * Generates a targeted assessment of the player's active simulation state
   */
  static generateDiagnosticReview(state) {
    const { currentWaterTable, stageOfExtraction, budget, waterQualityTds } = state;
    const tips = [];

    if (stageOfExtraction > 100) {
      tips.push(`⚠️ **CRITICAL OVERDRAFT**: Stage of Extraction is ${stageOfExtraction}%. Enact Drip Irrigation and Check Dams immediately.`);
    } else if (stageOfExtraction > 85) {
      tips.push(`⚡ **SEMI-CRITICAL STRESS**: Extraction is at ${stageOfExtraction}%. Add Rooftop RWH or Permeable Pavers.`);
    } else {
      tips.push(`✅ **SAFE HYDROLOGICAL BALANCE**: Stage of extraction is ${stageOfExtraction}%. Maintain recharge buffers.`);
    }

    if (currentWaterTable > 35.0) {
      tips.push(`📉 **WATER TABLE DEPRESSION**: Depth reached ${currentWaterTable} mbgl. Shallow dug wells are drying up.`);
    }

    if (waterQualityTds > 600) {
      tips.push(`🧪 **WATER QUALITY ALERT**: TDS is ${waterQualityTds} mg/L. Prioritize ZLD treatment or wetland phytoremediation.`);
    }

    if (budget !== undefined && budget < 15000) {
      tips.push(`💰 **TIGHT BUDGET**: Reserves low ($${budget}). Use cost-effective Soil Mulching or Tiered Water Tariffs.`);
    }

    return tips.join('\n\n');
  }
}

module.exports = AIAdvisorService;
