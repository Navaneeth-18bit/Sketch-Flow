const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-lite-latest";

const getModel = (modelName = GEMINI_MODEL) => genAI.getGenerativeModel({ model: modelName });

const generateWithFallback = async (promptOrParts) => {
  const models = [GEMINI_MODEL, FALLBACK_GEMINI_MODEL].filter((m, i, arr) => m && arr.indexOf(m) === i);
  let lastError;
  for (const modelName of models) {
    try {
      const model = getModel(modelName);
      const result = await model.generateContent(promptOrParts);
      return result.response.text();
    } catch (error) {
      lastError = error;
      const status = error?.status || error?.statusCode;
      if (status && status !== 503 && status !== 429) throw error;
    }
  }
  throw lastError;
};

const parseJsonResponse = (text) => {
  const cleaned = String(text || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Invalid response format from AI");
  }
};

const analyzeAndExplainDiagram = async (imageBuffer, mimeType) => {

  const prompt = `Analyze the provided image which may contain diagrams, handwritten text, annotations, or mathematical equations.
  Generate:
  1. The Mermaid code representing the structure. 
     - For diagrams, create a clear flowchart/graph. 
     - For standalone equations or text, create a simple Mermaid representation (e.g., a process node showing the problem).
     - *Crucial*: Always wrap node labels in double quotes (") if they contain any special characters like parentheses (), equal signs =, brackets [], or operators. Example: A["Value (x + 3) = 0"].
  2. A step-by-step student-friendly explanation.
     - If a mathematical problem or equation (like "find x") is detected, clearly identify it and provide the solution steps in the "steps" array.
     - The "purpose" should summarize both the visual diagram and any textual/mathematical content found.

  Format the response EXACTLY as a JSON object, with no markdown formatting around it:
  {
    "mermaidCode": "flowchart TD\\n...",
    "explanation": {
      "purpose": "A clear overview of the diagram and any identified text or equations",
      "components": ["List of key elements, variables, or symbols"],
      "relationships": ["How elements connect or logical derivation steps"],
      "steps": ["Step 1 — ...", "Step 2 — ...", "..."],
      "keyInsights": ["Important takeaways, solutions, or final answers"]
    }
  }`;

  const imagePart = {
    inlineData: {
      data: imageBuffer.toString("base64"),
      mimeType: mimeType,
    },
  };

  const text = await generateWithFallback([prompt, imagePart]);
  try {
    return parseJsonResponse(text);
  } catch (error) {
    console.error("Failed to parse JSON from AI response:", text);
    throw new Error("Invalid response format from AI");
  }
};

const improveDiagram = async (imageBuffer, mimeType, currentMermaidCode, improvementPrompt) => {

  const prompt = `You are an expert technical instructor. Review the provided image (which may contain diagrams, text, or math) and its current Mermaid representation:
  Current Mermaid Code:
  ${currentMermaidCode}

  The user has requested the following improvement: "${improvementPrompt}"
  Please improve the clarity, optimize the flow, suggest a better structure, or add missing steps/solutions based on the request.
  *Crucial*: Always wrap node labels in double quotes (") in the Mermaid code if they contain any special characters.

  Format the response EXACTLY as a JSON object, with no markdown formatting around it:
  {
    "mermaidCode": "flowchart TD\\n...",
    "explanation": {
      "purpose": "A clear overview of the improved content",
      "components": ["List of key elements"],
      "relationships": ["How elements connect or derivation steps"],
      "steps": ["Step 1 — ...", "Step 2 — ...", "..."],
      "keyInsights": ["Important takeaways, including what was improved or solved"]
    }
  }`;

  const imagePart = {
    inlineData: {
      data: imageBuffer.toString("base64"),
      mimeType: mimeType,
    },
  };

  const text = await generateWithFallback([prompt, imagePart]);
  try {
    return parseJsonResponse(text);
  } catch (error) {
    console.error("Failed to parse JSON from AI response:", text);
    throw new Error("Invalid response format from AI");
  }
};

const chatWithDiagram = async (question, diagramContext) => {
  const prompt = `You are an expert in technical diagrams. Context:
Mermaid Code: ${diagramContext.mermaidCode}
Explanation: ${JSON.stringify(diagramContext.explanation)}

Question: ${question}`;

  return generateWithFallback(prompt);
};

module.exports = {
  analyzeAndExplainDiagram,
  improveDiagram,
  chatWithDiagram,
};
