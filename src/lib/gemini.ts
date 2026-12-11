import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import {
  BLOOM_LEVELS,
  KnowledgeLevelCode,
  ModuleDefinition,
  PartDefinition,
  PartLabel,
  getPartLetter,
} from '@/types';
import {
  cleanAcademicText,
  sanitizeQuestionText,
  generateAcademicQuestionsForPart,
  isIotCourse,
} from '@/lib/questionEngine';

// Zod schemas for Gemini output validation
export const ParsedPartSchema = z.object({
  label: z.string().min(1),
  title: z.string().min(1),
  topics: z.string().min(1),
});

export const ParsedModuleSchema = z.object({
  number: z.number().int().min(1),
  title: z.string().min(1),
  syllabusText: z.string().min(1),
  coMappings: z.array(z.string()).default([]),
  parts: z.array(ParsedPartSchema).min(1),
});

export const ParsedSyllabusSchema = z.object({
  modules: z.array(ParsedModuleSchema).min(1),
});

export const GeneratedQuestionSchema = z.object({
  text: z.string().min(5),
  marks: z.union([z.literal(3), z.literal(6)]),
  knowledgeLevel: z.string().min(1),
  co: z.string().min(1),
  answerOutline: z.string().optional(),
});

export const PartQuestionsSchema = z.object({
  partLabel: z.string().min(1),
  threeMarkQuestions: z.array(GeneratedQuestionSchema).min(1),
  sixMarkQuestions: z.array(GeneratedQuestionSchema).min(1),
});

export const ModuleQuestionsSchema = z.object({
  moduleNumber: z.number().int().min(1),
  parts: z.array(PartQuestionsSchema).min(1),
});

/**
 * Get Gemini AI instance using GEMINI_API_KEY from environment or custom key.
 */
export function getGeminiModel(customApiKey?: string) {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your-gemini-api-key-here') {
    return null;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
}

/**
 * Call Gemini with retries and JSON extraction.
 */
async function callGeminiWithRetry<T>(
  prompt: string,
  schema: z.ZodSchema<T>,
  customApiKey?: string,
  retries = 2
): Promise<T> {
  const model = getGeminiModel(customApiKey);
  if (!model) {
    throw new Error('NO_API_KEY');
  }

  let lastError: any = null;

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      });

      const responseText = result.response.text();
      // Extract JSON if wrapped in markdown code fence
      const cleanJson = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanJson);
      const validated = schema.parse(parsed);
      return validated;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini attempt ${attempt} failed:`, err?.message || err);
      if (attempt <= retries) {
        await new Promise((res) => setTimeout(res, 1000 * attempt));
      }
    }
  }

  throw lastError || new Error('Failed to generate valid response from Gemini API.');
}

/**
 * Parse raw syllabus text into user-specified number of modules and parts per module.
 */
export async function parseSyllabusWithGemini(
  syllabusText: string,
  courseName: string,
  availableCOs: string[],
  partsPerModule = 4,
  moduleCount = 5,
  customApiKey?: string,
  referenceNotes?: string
): Promise<{ modules: ModuleDefinition[] }> {
  const letters = Array.from({ length: partsPerModule }, (_, idx) => getPartLetter(idx));
  const lettersString = letters.map((l) => `"${l}"`).join(', ');

  const prompt = `
You are an expert university curriculum and syllabus analyst.
Analyze the following course syllabus for "${courseName}" and structure it into EXACTLY ${moduleCount} modules.
Each module must be split into EXACTLY ${partsPerModule} balanced, logically ordered parts labelled ${lettersString} with roughly equal topic coverage.
Map each module to one or more of the available Course Outcomes: ${availableCOs.join(', ')}.

${referenceNotes ? `
REFERENCE STUDY NOTES / KEY LECTURE MATERIAL (Anti-Out-of-Syllabus Context):
"""
${referenceNotes.slice(0, 10000)}
"""
Align each part closely with the topics and coverage present in these study notes.
` : ''}

SYLLABUS CONTENT:
${syllabusText.slice(0, 15000)}

Return strict JSON conforming to this schema:
{
  "modules": [
    {
      "number": 1,
      "title": "Module 1 Title",
      "syllabusText": "Detailed module syllabus summary",
      "coMappings": ["CO1"],
      "parts": [
        ${letters.map((l) => `{ "label": "${l}", "title": "Part ${l} Title", "topics": "Topics in Part ${l}" }`).join(',\n        ')}
      ]
    }
  ]
}
Ensure exactly ${moduleCount} modules, and each module has exactly parts ${letters.join(', ')} in order.
`;

  try {
    const validated = await callGeminiWithRetry(prompt, ParsedSyllabusSchema, customApiKey);
    return validated as { modules: ModuleDefinition[] };
  } catch (err: any) {
    if (err?.message === 'NO_API_KEY') {
      console.log('No Gemini API key detected. Using intelligent syllabus heuristic parser.');
      return fallbackSyllabusParser(syllabusText, availableCOs, partsPerModule, moduleCount, referenceNotes);
    }
    console.warn('Gemini syllabus parse failed, falling back to heuristic parser:', err);
    return fallbackSyllabusParser(syllabusText, availableCOs, partsPerModule, moduleCount, referenceNotes);
  }
}

/**
 * Generate questions (custom count of 3 marks, custom count of 6 marks) for a specific part.
 */
export async function generatePartQuestionsWithGemini(params: {
  courseName: string;
  courseCode?: string;
  moduleNumber: number;
  moduleTitle: string;
  partLabel: PartLabel;
  partTitle: string;
  partTopics: string;
  co: string;
  threeMarkKLevels: KnowledgeLevelCode[];
  sixMarkKLevels: KnowledgeLevelCode[];
  customApiKey?: string;
  referenceNotes?: string;
}) {
  const {
    courseName,
    courseCode = '',
    moduleNumber,
    moduleTitle,
    partLabel,
    partTitle,
    partTopics,
    co,
    threeMarkKLevels,
    sixMarkKLevels,
    customApiKey,
    referenceNotes,
  } = params;

  const cleanTitle = cleanAcademicText(partTitle);
  const cleanTopics = cleanAcademicText(partTopics);

  const threeMarkDescriptions = threeMarkKLevels.map((kl, idx) => {
    const verbs = BLOOM_LEVELS[kl]?.verbs.slice(0, 5).join(', ') || 'Define, State';
    const name = BLOOM_LEVELS[kl]?.name || 'Remember';
    return `  - Question ${idx + 1}: Knowledge Level ${kl} (${name}). Use action verbs like: ${verbs}. Ask for clear definitions, core distinctions, or fundamental properties.`;
  }).join('\n');

  const sixMarkDescriptions = sixMarkKLevels.map((kl, idx) => {
    const verbs = BLOOM_LEVELS[kl]?.verbs.slice(0, 5).join(', ') || 'Describe, Explain, Analyze';
    const name = BLOOM_LEVELS[kl]?.name || 'Apply';
    return `  - Question ${idx + 1}: Knowledge Level ${kl} (${name}). Use action verbs like: ${verbs}. Ask for comprehensive descriptions with neat diagrams, step-by-step algorithms, comparative evaluation, or practical implementation.`;
  }).join('\n');

  const prompt = `
You are a senior university professor and autonomous examination board question paper setter.
Design authentic, grammatically flawless, standard academic examination questions for the course "${courseName}" (${courseCode || 'Autonomous Scheme'}).
Module ${moduleNumber}: "${cleanAcademicText(moduleTitle)}"
Part ${partLabel}: "${cleanTitle}"
Syllabus topics in this section:
"""
${cleanTopics}
"""
${referenceNotes ? `
REFERENCE STUDY NOTES & TEXTBOOK EXCERPTS (MANDATORY RESTRICTION):
"""
${referenceNotes.slice(0, 8000)}
"""
CRITICAL RESTRICTION TO PREVENT OUT-OF-SYLLABUS QUESTIONS:
1. Every question and answer outline MUST be strictly drawn from and answered using the provided syllabus and reference study notes above.
2. Under NO circumstances ask questions on external tools, frameworks, algorithms, or theories not mentioned in this reference text.
3. Every question must be directly grounded in the study notes so students are tested exclusively on what was taught.
` : ''}

Generate EXACTLY ${threeMarkKLevels.length + sixMarkKLevels.length} questions conforming to autonomous engineering/MCA examination standards:
- ${threeMarkKLevels.length} Questions of 3 Marks (Short answer, direct, conceptual):
${threeMarkDescriptions}
- ${sixMarkKLevels.length} Questions of 6 Marks (Descriptive, analytical, architectural, or problem-solving):
${sixMarkDescriptions}

CRITICAL RULES FOR QUALITY:
1. NEVER include self-referential or meta text (e.g. "in Part A", "in this section", "as per the syllabus", "principles principles").
2. Every question must be self-contained, technically precise, and sound like a real university exam paper.
3. Tag all questions with CO "${co}".
4. In "answerOutline", provide a concise point-by-point marking rubric (e.g., "Concept definition: 1.5 Marks, Significance: 1.5 Marks").

Return strict JSON:
{
  "partLabel": "${partLabel}",
  "threeMarkQuestions": [
${threeMarkKLevels.map((kl) => `    { "text": "...", "marks": 3, "knowledgeLevel": "${kl}", "co": "${co}", "answerOutline": "..." }`).join(',\n')}
  ],
  "sixMarkQuestions": [
${sixMarkKLevels.map((kl) => `    { "text": "...", "marks": 6, "knowledgeLevel": "${kl}", "co": "${co}", "answerOutline": "..." }`).join(',\n')}
  ]
}
`;

  try {
    const validated = await callGeminiWithRetry(prompt, PartQuestionsSchema, customApiKey);
    return {
      partLabel,
      threeMarkQuestions: validated.threeMarkQuestions.map((q) => ({
        ...q,
        text: sanitizeQuestionText(q.text),
      })),
      sixMarkQuestions: validated.sixMarkQuestions.map((q) => ({
        ...q,
        text: sanitizeQuestionText(q.text),
      })),
    };
  } catch (err: any) {
    if (err?.message !== 'NO_API_KEY') {
      console.warn('Gemini question generation fallback activated:', err?.message || err);
    }
    return generateAcademicQuestionsForPart({
      courseName,
      courseCode,
      moduleNumber,
      moduleTitle,
      partLabel,
      partTitle: cleanTitle,
      partTopics: cleanTopics,
      co,
      threeMarkKLevels,
      sixMarkKLevels,
      referenceNotes,
    });
  }
}

/**
 * Heuristic syllabus parser that creates balanced, standard modules and parts.
 */
function fallbackSyllabusParser(
  syllabusText: string,
  availableCOs: string[],
  partsPerModule = 4,
  moduleCount = 5,
  referenceNotes?: string
): { modules: ModuleDefinition[] } {
  const defaultCos = availableCOs.length > 0 ? availableCOs : ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'];

  // Check if syllabus is for IoT and default 5 modules / 4 parts
  if (
    partsPerModule === 4 &&
    moduleCount === 5 &&
    (syllabusText.toLowerCase().includes('internet of things') ||
      syllabusText.toLowerCase().includes('tinyos') ||
      syllabusText.toLowerCase().includes('stream processing in iot') ||
      syllabusText.toLowerCase().includes('fog computing'))
  ) {
    return {
      modules: [
        {
          number: 1,
          title: 'Overview of Internet of Things & Cloud Architecture',
          syllabusText: 'Overview of Internet of Things: Open-source semantic web infrastructure for managing IoT resources in the Cloud applications. Device/Cloud Collaboration framework for intelligence.',
          referenceNotes,
          coMappings: [defaultCos[0] || 'CO1'],
          parts: [
            { label: 'A', title: 'IoT Ecosystem & Layered Architecture', topics: 'Overview of Internet of Things, Architecture, Perception, Network, Application layers, Resource optimization' },
            { label: 'B', title: 'Open-Source Semantic Web Infrastructure', topics: 'Open-source semantic web infrastructure for managing IoT resources in Cloud applications, Resource abstraction' },
            { label: 'C', title: 'Resource Management & Optimization', topics: 'Dynamic workload provisioning, Energy and bandwidth conservation, Ontology modeling for heterogeneous sensors' },
            { label: 'D', title: 'Device/Cloud Collaboration Framework', topics: 'Device/Cloud Collaboration framework for intelligence, RESTful web services vs asynchronous event messaging' },
          ],
        },
        {
          number: 2,
          title: 'Fog Computing & Embedded OS Frameworks',
          syllabusText: 'Introduction to Fog Computing: principles, architectures, and applications. TinyOS - NesC, Programming frameworks for Internet of Things.',
          referenceNotes,
          coMappings: [defaultCos[1 % defaultCos.length] || 'CO2'],
          parts: [
            { label: 'A', title: 'Fog Computing Principles & Architecture', topics: 'Introduction to Fog Computing: principles, hierarchical architectures, edge latency reduction, real-time applications' },
            { label: 'B', title: 'Edge Computing & Node Orchestration', topics: 'Resource-constrained computing, Fog broker workload offloading, Task scheduling algorithms, QoS guarantees' },
            { label: 'C', title: 'TinyOS Execution Model & NesC Components', topics: 'TinyOS - NesC programming framework, Component-based architecture, Modules, Configurations, Interfaces' },
            { label: 'D', title: 'Concurrency & Event-Driven Processing', topics: 'Concurrency in TinyOS, Tasks vs asynchronous events, Split-phase operations, Race condition prevention' },
          ],
        },
        {
          number: 3,
          title: 'Stream Processing & Distributed Data Analysis',
          syllabusText: 'Stream processing in IoT: foundations, state-of-the-art, and future directions. A framework for distributed data analysis for IoT, Complex Event Processing, Anomaly detection.',
          referenceNotes,
          coMappings: [defaultCos[2 % defaultCos.length] || 'CO3'],
          parts: [
            { label: 'A', title: 'Stream Processing Foundations', topics: 'Stream processing in IoT: foundations, state-of-the-art, and future directions, Unbounded event streams vs batch processing' },
            { label: 'B', title: 'Distributed Data Analysis Frameworks', topics: 'Framework for distributed data analysis for IoT, Scalable streaming pipelines, Ingestion brokers, Fault tolerance' },
            { label: 'C', title: 'Complex Event Processing (CEP) Engine', topics: 'Complex Event Processing (CEP) engine, Event lifecycle, Pattern detection rules, Temporal and spatial correlation' },
            { label: 'D', title: 'State Management & Anomaly Detection', topics: 'State management in streaming systems, Tumbling and sliding window operations, Online anomaly detection algorithms' },
          ],
        },
        {
          number: 4,
          title: 'Security, Privacy & Reliability in IoT',
          syllabusText: 'Security and privacy in the Internet of Things - robustness and reliability. TinyTO: two-way authentication for constrained devices in the Internet of Things. Obfuscation and diversification.',
          referenceNotes,
          coMappings: [defaultCos[3 % defaultCos.length] || 'CO4'],
          parts: [
            { label: 'A', title: 'Security & Privacy Challenges in IoT', topics: 'Security and privacy in the Internet of Things, Perception and transport layer vulnerabilities, Denial of Service (DoS) attacks' },
            { label: 'B', title: 'IoT Robustness & Data Consistency', topics: 'Robustness and reliability in wireless sensor networks, Data consistency in lossy environments, Fault-tolerant routing' },
            { label: 'C', title: 'TinyTO Two-Way Authentication', topics: 'TinyTO: two-way authentication for constrained devices in IoT, Protocol exchange, Lightweight handshake vs DTLS' },
            { label: 'D', title: 'Obfuscation, Diversification & LWC', topics: 'Obfuscation and diversification for securing IoT, Lightweight Cryptography (LWC) for constrained nodes, Firmware defense' },
          ],
        },
        {
          number: 5,
          title: 'IoT Project Development & Hardware Interfacing',
          syllabusText: 'Creating a simple IoT project - Preparing Raspberry Pi. Interfacing the hardware - Internal representation of sensor values - Persisting data - Creating the actuator project - Creating a controller.',
          referenceNotes,
          coMappings: [defaultCos[4 % defaultCos.length] || 'CO5'],
          parts: [
            { label: 'A', title: 'Raspberry Pi Environment & Setup', topics: 'Creating a simple IoT project - Preparing Raspberry Pi, GPIO configuration, Headless setup, System configuration' },
            { label: 'B', title: 'Hardware Interfacing & Sensor Values', topics: 'Interfacing the hardware, Analog and digital sensor integration, Internal and external representation of sensor values' },
            { label: 'C', title: 'Data Persistence & Actuator Controllers', topics: 'Persisting telemetry data, Time-series databases, Creating the actuator project, Closed-loop controller implementation' },
            { label: 'D', title: 'IoT Transmission Protocols & Clayster', topics: 'Clayster library for IoT development, Messaging protocols (AMQP, MQTT, CoAP), Telemetry publishing, Hardware abstraction' },
          ],
        },
      ],
    };
  }

  // Clean raw syllabus text
  const cleanedText = cleanAcademicText(syllabusText);
  const rawSections = cleanedText.split(/(?:Module|Unit|Chapter)\s*[0-9IVX]+/i).filter((s) => s.trim().length > 20);

  const modules: ModuleDefinition[] = [];

  for (let i = 1; i <= moduleCount; i++) {
    const rawContent = (rawSections[i - 1] || rawSections[0] || cleanedText).trim();
    const lines = rawContent.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
    const title = lines[0] ? lines[0].replace(/^[#:\-\d.\s]+/, '') : `Module ${i}: Core Domain Fundamentals`;
    const remainingText = lines.slice(1).join(' ') || rawContent;

    // Split topics into clauses
    const clauses = remainingText
      .split(/[.;•\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5 && !/^(Page|\d+\s*Hours)/i.test(s));

    const chunkSize = Math.max(1, Math.ceil(clauses.length / partsPerModule));
    const parts: PartDefinition[] = Array.from({ length: partsPerModule }, (_, idx) => {
      const lbl = getPartLetter(idx);
      const slice = clauses.slice(idx * chunkSize, (idx + 1) * chunkSize);
      const partContent = slice.length > 0 ? slice.join('; ') : `Core theoretical principles, methodologies, and analytical approaches for Section ${lbl}.`;
      const firstPhrase = slice[0] ? slice[0].slice(0, 40).replace(/^[,\s;]+/, '') : `Foundations ${lbl}`;

      return {
        label: lbl,
        title: `Part ${lbl}: ${firstPhrase}`,
        topics: partContent,
      };
    });

    modules.push({
      number: i,
      title: title.length > 65 ? title.slice(0, 65) + '...' : title,
      syllabusText: rawContent.slice(0, 500) || `Comprehensive coverage of Module ${i} syllabus topics.`,
      referenceNotes,
      coMappings: [defaultCos[(i - 1) % defaultCos.length]],
      parts,
    });
  }

  return { modules };
}

