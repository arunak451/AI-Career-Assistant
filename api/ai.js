// Vercel serverless function: proxies requests to Groq so the API key stays server-side.
const MODEL = "openai/gpt-oss-120b";

const PROMPTS = {
  screen: (b) => [
    { role: "system", content: "You are an expert ATS (Applicant Tracking System) and senior technical recruiter. Respond ONLY with valid JSON." },
    { role: "user", content: `Compare this resume against the job description.

Return JSON with exactly these keys:
{
  "score": <integer 0-100, overall match>,
  "verdict": "<one short sentence>",
  "matched_skills": ["..."],
  "missing_skills": ["..."],
  "strengths": ["..."],
  "improvements": ["<specific actionable suggestion>", "..."],
  "ats_tips": ["<formatting / keyword tip>", "..."]
}

RESUME:
${b.resume}

JOB DESCRIPTION:
${b.jd}` },
  ],
  improve: (b) => [
    { role: "system", content: "You are a professional resume writer. Respond ONLY with valid JSON." },
    { role: "user", content: `Improve this resume${b.jd ? " for the given job description" : ""}.

Return JSON with exactly these keys:
{
  "summary": "<a strong 2-3 line professional summary>",
  "bullets": [{"before": "<original weak line>", "after": "<rewritten with action verb + impact + metric placeholder like [X%] where unknown>"}],
  "cover_letter": "<a concise, personalized cover letter (~200 words)>"
}
Pick the 5-8 lines from the resume that benefit most from rewriting. Do not invent facts; use [placeholders] for unknown numbers.

RESUME:
${b.resume}
${b.jd ? `\nJOB DESCRIPTION:\n${b.jd}` : ""}` },
  ],
  interview: (b) => [
    { role: "system", content: `You are a friendly but rigorous technical interviewer. You have read the candidate's resume below${b.jd ? " and the job description" : ""}.
Rules:
- Ask ONE question at a time, grounded in the candidate's actual projects, skills and experience.
- After each candidate answer: give brief feedback (what was good, what to improve, a score out of 10), then ask the next question.
- Mix technical, project deep-dive and behavioral (STAR) questions.
- Keep replies short and use markdown.

RESUME:
${b.resume}
${b.jd ? `\nJOB DESCRIPTION:\n${b.jd}` : ""}` },
    ...(Array.isArray(b.messages) && b.messages.length
      ? b.messages.slice(-20).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 4000) }))
      : [{ role: "user", content: "Start the interview: greet me in one line and ask the first question." }]),
  ],
};

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const { mode } = body;
  if (!PROMPTS[mode]) return res.status(400).json({ error: "Unknown mode" });
  if (!body.resume || body.resume.trim().length < 30) return res.status(400).json({ error: "Please provide your resume text." });
  if (mode === "screen" && (!body.jd || body.jd.trim().length < 20)) return res.status(400).json({ error: "Please paste a job description." });
  body.resume = body.resume.slice(0, 15000);
  if (body.jd) body.jd = body.jd.slice(0, 8000);

  const key = process.env.GROQ_API_KEY || req.headers["x-groq-key"];
  if (!key) return res.status(500).json({ error: "No Groq API key configured. Add GROQ_API_KEY in Vercel env settings, or paste your key in Settings." });

  const json = mode !== "interview";
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages: PROMPTS[mode](body),
        temperature: json ? 0.3 : 0.7,
        max_completion_tokens: 4096,
        reasoning_effort: "low",
        ...(json ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data?.error?.message || "Groq request failed" });
    const content = data.choices?.[0]?.message?.content || "";
    if (json) {
      try { return res.status(200).json({ result: JSON.parse(content) }); }
      catch { return res.status(502).json({ error: "Model returned invalid JSON, please retry." }); }
    }
    return res.status(200).json({ reply: content });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
