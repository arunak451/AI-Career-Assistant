# 🚀 AI Career Assistant

An AI-powered web app that helps job seekers land interviews: upload your resume once, then:

| Feature | What it does |
|---|---|
| 🎯 **ATS Screener** | Compares your resume with a job description and gives a match score (0–100), matched / missing skills, strengths, improvement tips and ATS formatting tips |
| ✍️ **Resume Improver** | Rewrites weak bullet points into impact-driven ones (before → after), writes a professional summary and a tailored cover letter |
| 🎤 **Mock Interview** | An AI interviewer asks questions based on *your* projects and skills, then scores each answer out of 10 with feedback |

## 🛠 Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript (responsive, dark mode)
- **PDF parsing:** [PDF.js](https://mozilla.github.io/pdf.js/) runs in the browser, so resumes are never uploaded or stored
- **Backend:** Vercel Serverless Function (`api/ai.js`) keeps the API key on the server
- **LLM:** [Groq](https://groq.com) (`openai/gpt-oss-120b`) with JSON mode for structured output
- **Hosting:** Vercel

## 📁 Project structure

```
├── index.html      # Main app (Vercel version, calls /api/ai)
├── api/ai.js       # Serverless function: prompt engineering + Groq API call
├── artifact.html   # Standalone version powered by Claude (claude.ai artifact)
└── package.json
```

## ▶️ Run locally

```bash
npm i -g vercel
```

```bash
GROQ_API_KEY=your_key_here vercel dev
```

Open http://localhost:3000. Get a free key at [console.groq.com](https://console.groq.com/keys).

## ☁️ Deploy to Vercel

1. Import this repo at [vercel.com/new](https://vercel.com/new) (no framework, no build command needed)
2. Add the environment variable `GROQ_API_KEY`
3. Deploy ✅

Users can also paste their own Groq key under **Settings** in the app if no server key is configured.

## 🔒 Privacy

The resume text is processed only in memory for each request. Nothing is saved on the server.
