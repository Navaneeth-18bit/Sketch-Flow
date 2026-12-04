const { supabase } = require("../utils/supabase");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === "string" && UUID_RE.test(v);

const createSession = async (req, res, next) => {
  try {
    const { title } = req.body || {};
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Session title is required" });
    }

    const { uid, email, name } = req.user;
    const { error: profileError } = await supabase.from("teachers").upsert(
      { teacher_id: uid, email: email || null, name: name || email?.split("@")[0] || "Teacher" },
      { onConflict: "teacher_id", ignoreDuplicates: true }
    );
    if (profileError) throw profileError;

    const { data: session, error } = await supabase
      .from("sessions")
      .insert({
        teacher_id: req.user.uid,
        title: title.trim().slice(0, 200),
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const { data: sessions, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('teacher_id', req.user.uid)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(sessions);
  } catch (error) {
    next(error);
  }
};

const updateSessionStatus = async (req, res, next) => {
  try {
    const { sessionId, status } = req.body || {};
    if (!isUuid(sessionId)) return res.status(400).json({ error: "A valid sessionId is required" });
    if (!["active", "completed", "archived"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const { data: session, error } = await supabase
      .from("sessions")
      .update({ status })
      .eq("session_id", sessionId)
      .eq("teacher_id", req.user.uid)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (error) {
    next(error);
  }
};

const getSessionStrokes = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    if (!isUuid(sessionId)) return res.status(400).json({ error: "A valid sessionId is required" });

    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .select("session_id")
      .eq("session_id", sessionId)
      .eq("teacher_id", req.user.uid)
      .maybeSingle();
    if (sessionError) throw sessionError;
    if (!session) return res.status(404).json({ error: "Session not found" });

    const { data: sketch, error } = await supabase
      .from("rough_sketches")
      .select("stroke_data, created_at")
      .eq("session_id", sessionId)
      .eq("teacher_id", req.user.uid)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    res.json(sketch ? sketch : { stroke_data: null });
  } catch (error) {
    next(error);
  }
};

const saveSessionStrokes = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { strokeData } = req.body || {};
    if (!isUuid(sessionId)) return res.status(400).json({ error: "A valid sessionId is required" });
    if (strokeData === undefined || strokeData === null) {
      return res.status(400).json({ error: "Stroke data is required" });
    }

    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .select("session_id")
      .eq("session_id", sessionId)
      .eq("teacher_id", req.user.uid)
      .maybeSingle();
    if (sessionError) throw sessionError;
    if (!session) return res.status(404).json({ error: "Session not found" });

    const { data: existingSketch, error: fetchError } = await supabase
      .from("rough_sketches")
      .select("sketch_id")
      .eq("session_id", sessionId)
      .eq("teacher_id", req.user.uid)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (fetchError) throw fetchError;

    if (existingSketch) {
      const { data, error } = await supabase
        .from("rough_sketches")
        .update({ stroke_data: strokeData })
        .eq("sketch_id", existingSketch.sketch_id)
        .eq("teacher_id", req.user.uid)
        .select()
        .single();
      if (error) throw error;
      return res.json(data);
    }

    const { data, error } = await supabase
      .from("rough_sketches")
      .insert({
        session_id: sessionId,
        teacher_id: req.user.uid,
        stroke_data: strokeData,
      })
      .select()
      .single();
    if (error) throw error;
    return res.status(201).json(data);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSession,
  getSessions,
  updateSessionStatus,
  getSessionStrokes,
  saveSessionStrokes
};
