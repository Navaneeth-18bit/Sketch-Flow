const { analyzeAndExplainDiagram, improveDiagram, chatWithDiagram } = require("../utils/gemini");
const { supabase } = require("../utils/supabase");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === "string" && UUID_RE.test(v);

const safeJsonParse = (value, fallback = null) => {
  if (value == null) return fallback;
  if (typeof value === "object") return value;
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const analyzeDiagramHandler = async (req, res, next) => {
  try {
    const { sessionId, strokeData } = req.body || {};
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    let parsedStrokeData = null;
    if (strokeData !== undefined && strokeData !== null && strokeData !== "") {
      parsedStrokeData = safeJsonParse(strokeData, undefined);
      if (parsedStrokeData === undefined) {
        return res.status(400).json({ error: "strokeData must be valid JSON" });
      }
    }

    const aiResult = await analyzeAndExplainDiagram(req.file.buffer, req.file.mimetype);
    const mermaidCode = aiResult?.mermaidCode;
    const explanation = aiResult?.explanation;
    if (!mermaidCode || typeof mermaidCode !== "string") {
      return res.status(502).json({ error: "AI did not return a valid diagram" });
    }

    const result = { mermaidCode, explanation: explanation ?? null };

    if (req.user?.uid && sessionId && parsedStrokeData !== null) {
      if (!isUuid(sessionId)) {
        return res.status(400).json({ error: "A valid sessionId is required" });
      }

      const { data: session, error: sessionError } = await supabase
        .from("sessions")
        .select("session_id")
        .eq("session_id", sessionId)
        .eq("teacher_id", req.user.uid)
        .maybeSingle();
      if (sessionError) throw sessionError;
      if (!session) return res.status(404).json({ error: "Session not found" });

      const { data: sketch, error: sketchError } = await supabase
        .from("rough_sketches")
        .insert({
          session_id: sessionId,
          teacher_id: req.user.uid,
          stroke_data: parsedStrokeData,
        })
        .select()
        .single();
      if (sketchError) throw sketchError;

      const { data: analysis, error: analysisError } = await supabase
        .from("ai_analyses")
        .insert({
          sketch_id: sketch.sketch_id,
          ai_prompt: "Analyze the diagram and provide mermaid code and explanation.",
          explanation_text: JSON.stringify(explanation ?? null),
        })
        .select()
        .single();

      if (analysisError) {
        await supabase.from("rough_sketches").delete().eq("sketch_id", sketch.sketch_id);
        throw analysisError;
      }

      const { data: cleanDiagram, error: diagramError } = await supabase
        .from("clean_diagrams")
        .insert({
          analysis_id: analysis.analysis_id,
          mermaid_code: mermaidCode,
          diagram_type: "flowchart",
        })
        .select()
        .single();

      if (diagramError) {
        await supabase.from("ai_analyses").delete().eq("analysis_id", analysis.analysis_id);
        await supabase.from("rough_sketches").delete().eq("sketch_id", sketch.sketch_id);
        throw diagramError;
      }

      result.sketchId = sketch.sketch_id;
      result.analysisId = analysis.analysis_id;
      result.diagramId = cleanDiagram.diagram_id;
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
};

const improveDiagramHandler = async (req, res, next) => {
  try {
    const { mermaidCode, prompt } = req.body;
    if (!req.file || !mermaidCode || !prompt) {
      return res.status(400).json({ error: "Original image, current mermaid code, and improvement prompt are required" });
    }

    const { mermaidCode: newMermaidCode, explanation } = await improveDiagram(req.file.buffer, req.file.mimetype, mermaidCode, prompt);
    res.json({ mermaidCode: newMermaidCode, explanation });
  } catch (error) {
    next(error);
  }
};

const explainDiagramHandler = async (req, res, next) => {
  // Keep endpoint for backward compatibility; derive explanation from the same analysis pipeline.
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image file is required" });
    }
    const aiResult = await analyzeAndExplainDiagram(req.file.buffer, req.file.mimetype);
    res.json(aiResult.explanation || { purpose: "", components: [], relationships: [], steps: [], keyInsights: [] });
  } catch (error) {
    next(error);
  }
};

const chatWithDiagramHandler = async (req, res, next) => {
  try {
    const { question, mermaidCode, explanation } = req.body || {};
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "Question is required" });
    }
    if (typeof mermaidCode !== "string" || !mermaidCode.trim()) {
      return res.status(400).json({ error: "Mermaid code is required" });
    }
    if (explanation === undefined || explanation === null) {
      return res.status(400).json({ error: "Explanation is required" });
    }

    const response = await chatWithDiagram(question, { mermaidCode, explanation });
    res.json({ response });
  } catch (error) {
    next(error);
  }
};

const getRecentAnalyzedDiagrams = async (req, res, next) => {
  try {
    const { data: diagrams, error } = await supabase
      .from("rough_sketches")
      .select(`
        sketch_id,
        stroke_data,
        created_at,
        ai_analyses (
          analysis_id,
          explanation_text,
          clean_diagrams (
            mermaid_code
          )
        )
      `)
      .eq("teacher_id", req.user.uid)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) throw error;

    const formatted = (diagrams || [])
      .filter((d) => d.ai_analyses?.[0]?.clean_diagrams?.[0]?.mermaid_code)
      .map((d) => ({
        id: d.sketch_id,
        createdAt: d.created_at,
        strokeData: d.stroke_data,
        mermaidCode: d.ai_analyses[0].clean_diagrams[0].mermaid_code,
        explanation: safeJsonParse(d.ai_analyses[0].explanation_text, {}),
      }));

    res.json(formatted);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeDiagramHandler,
  improveDiagramHandler,
  explainDiagramHandler,
  chatWithDiagramHandler,
  getRecentAnalyzedDiagrams,
};
