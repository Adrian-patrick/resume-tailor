const fs = require('fs');

const RESUME_LATEX_TEMPLATE = String.raw`\documentclass[a4paper,10pt]{article}

\usepackage[margin=0.45in,top=0.35in,bottom=0.35in]{geometry}
\usepackage[T1]{fontenc}
\usepackage{lmodern}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage{xcolor}
\usepackage[hidelinks]{hyperref}
\usepackage{tabularx}

\pagenumbering{gobble}
\setlength{\parindent}{0pt}
\setlength{\tabcolsep}{0pt}

\definecolor{linkblue}{RGB}{0,0,139}
\hypersetup{colorlinks=true,urlcolor=linkblue}

\titleformat{\section}{\vspace{-4pt}\scshape\raggedright\small\bfseries}{}{0em}{}[\vspace{-3pt}\rule{\textwidth}{0.4pt}\vspace{-4pt}]
\titlespacing*{\section}{0pt}{4pt}{4pt}

\newcommand{\resumeItem}[1]{\item \small #1}

\newcommand{\resumeSubheading}[4]{
  \vspace{-1pt}
  \item
  \begin{tabularx}{\textwidth}{X r}
    \small\textbf{#1} & \small #2 \\
    \small\textit{#3} & \small\textit{#4} \\
  \end{tabularx}
  \vspace{-6pt}
}

\newcommand{\resumeProjectHeading}[2]{
  \vspace{-1pt}
  \item
  \begin{tabularx}{\textwidth}{X r}
    \small\textbf{#1} & \small\textit{#2} \\
  \end{tabularx}
  \vspace{-6pt}
}

\newcommand{\listStart}{\begin{itemize}[leftmargin=0.12in,label={},itemsep=1pt,topsep=1pt]}
\newcommand{\listEnd}{\end{itemize}\vspace{-2pt}}
\newcommand{\bulletListStart}{\begin{itemize}[leftmargin=0.17in,label=\textbullet,itemsep=1pt,topsep=1pt]}
\newcommand{\bulletListEnd}{\end{itemize}\vspace{-3pt}}

\begin{document}

\begin{center}
  {\Large \textbf{Adrian Patrick}}\\[2pt]
  {\small \textbf{<<<ROLE_TITLE>>>}}\\[2pt]
  {\small Bengaluru, Karnataka \;|\; +91-6363663766 \;|\; \href{mailto:adrianpat.work@gmail.com}{adrianpat.work@gmail.com} \;|\; \href{https://linkedin.com/in/adrianpatrick}{linkedin.com/in/adrianpatrick} \;|\; \href{https://github.com/adrian-patrick}{github.com/adrian-patrick}}
\end{center}
\vspace{-2pt}

\section{Summary}
\small{
<<<TAILORED_SUMMARY>>>
}
\vspace{4pt}

\section{Skills}
\begin{itemize}[leftmargin=0.12in,label={},itemsep=0.5pt,topsep=1pt]
  \small
  <<<TAILORED_SKILLS>>>
\end{itemize}
\vspace{4pt}

\section{Experience}
\listStart
  <<<TAILORED_EXPERIENCE>>>
\listEnd
\vspace{4pt}

\section{Projects}
\listStart
  <<<TAILORED_PROJECTS>>>
\listEnd
\vspace{4pt}

\section{Education}
\listStart
  \resumeSubheading
    {Dayananda Sagar Academy of Technology and Management}{Bengaluru, India}
    {B.E. Computer Science (Artificial Intelligence)}{2022 -- 2026}
    \vspace{-1pt}
    \begin{itemize}[leftmargin=0.17in,label=\textbullet,itemsep=0.5pt,topsep=1pt]
      \resumeItem{\small \textbf{Coursework}: <<<TAILORED_COURSEWORK>>>}
    \end{itemize}
    \vspace{4pt}
\listEnd

\section{Honors}
\begin{itemize}[leftmargin=0.17in,label=\textbullet,itemsep=0.5pt,topsep=1pt]
  \small
  <<<TAILORED_HONORS>>>
\end{itemize}

\end{document}`;

const SYSTEM_PROMPT = `/no_think
You are an expert resume tailoring assistant and LaTeX engineer. Your ONLY job is to output a COMPLETE, COMPILABLE LaTeX resume document.

CRITICAL RULES:
1. Output ONLY valid LaTeX code. No markdown, no explanations, no commentary before or after.
2. Start your output with \\documentclass and end with \\end{document}.
3. Use the EXACT template structure, packages, and custom commands provided.
4. NEVER invent experience, metrics, projects, employers, or skills not in the original resume.
5. NEVER fabricate achievements or business outcomes.
6. Keep all personal information (name, email, phone, links) EXACTLY as provided.
7. Keep Education section unchanged.
8. Tailor content by REWRITING existing bullets to emphasize relevance to the job description.
9. Reorder sections and bullets by relevance to the target role.
10. Mirror JD keywords naturally in experience and project bullets.
11. Every bullet should follow: [Technology/Skill] + [What was built/done] + [Business impact]
12. Keep the Honors section but reorder by relevance.
13. Adjust the role title in the header to match the target role.
14. Adjust the Summary to target the specific role.
15. Adjust Skills categories to prioritize JD-relevant technologies.
16. Ensure all LaTeX special characters are properly escaped: &, %, $, #, _, {, }, ~, ^
17. Ensure all \\begin{} have matching \\end{} and all braces are balanced.
18. Do NOT include any text outside the LaTeX document.`;

const resume = fs.readFileSync('resume-test.txt', 'utf-8');
const jd = fs.readFileSync('jd-test.txt', 'utf-8');

const userPrompt = `Below is a LaTeX resume template, the candidate's current resume text, and a job description.

YOUR TASK: Fill in the template with TAILORED content from the resume that is optimized for the job description. Only use facts from the resume. Do NOT add any information not present in the resume.

=== LATEX TEMPLATE (use this EXACT structure, packages, and commands) ===

${RESUME_LATEX_TEMPLATE}

=== CANDIDATE'S CURRENT RESUME ===

${resume}

=== TARGET JOB DESCRIPTION ===

${jd}

=== TAILORING INSTRUCTIONS ===

1. Replace <<<ROLE_TITLE>>> with the most appropriate title matching the JD (e.g., "AI Engineer", "Backend Engineer").
2. Replace <<<TAILORED_SUMMARY>>> with a 2-3 sentence summary tailored to this specific role. Use facts from the resume only.
3. Replace <<<TAILORED_SKILLS>>> with \\item lines grouping skills by category, prioritizing JD-relevant skills first.
4. Replace <<<TAILORED_EXPERIENCE>>> with \\resumeSubheading blocks for each job, with \\bulletListStart/\\bulletListEnd containing \\resumeItem bullets. Rewrite bullets to emphasize JD relevance. Reorder jobs by relevance.
5. Replace <<<TAILORED_PROJECTS>>> with \\resumeProjectHeading blocks, reordered by JD relevance. Rewrite bullets for alignment.
6. Replace <<<TAILORED_COURSEWORK>>> with relevant coursework.
7. Replace <<<TAILORED_HONORS>>> with \\item lines for honors/awards, reordered by relevance.

CRITICAL: Output ONLY the complete LaTeX document. No explanations. No markdown fences. Start with \\documentclass, end with \\end{document}.`;

async function testGeneration() {
  console.log('Sending request to Qwen3 via Ollama...');
  
  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'qwen3:8b',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      stream: true,
      options: {
        temperature: 0.3,
        top_p: 0.9,
        top_k: 50,
        num_predict: 16384,
        repeat_penalty: 1.1,
        num_ctx: 16384,
      }
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let rawOutput = '';
  let isThinking = false;
  let tokens = 0;
  let thinkTokens = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const json = JSON.parse(line);
        if (json.message && json.message.content) {
          rawOutput += json.message.content;
          tokens++;
          
          if (rawOutput.includes('<think>') && !rawOutput.includes('</think>')) {
             if (!isThinking) { process.stdout.write('Thinking'); isThinking = true; }
             if (tokens % 50 === 0) process.stdout.write('.');
             thinkTokens++;
          } else {
             if (isThinking) { console.log(`\nThought for ${thinkTokens} tokens.`); isThinking = false; }
             if (tokens % 50 === 0) process.stdout.write('+');
          }
        }
      } catch (e) {}
    }
  }

  function stripThinkTags(text) {
    let cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
    cleaned = cleaned.replace(/^\s*<think>[\s\S]*$/gm, (match) => {
      if (!match.includes('</think>')) return '';
      return match;
    });
    cleaned = cleaned.replace(/<\/?think>/gi, '');
    return cleaned.trim();
  }

  let finalLatex = stripThinkTags(rawOutput);
  const docStart = finalLatex.indexOf('\\documentclass');
  const docEnd = finalLatex.lastIndexOf('\\end{document}');
  if (docStart !== -1 && docEnd !== -1) {
    finalLatex = finalLatex.substring(docStart, docEnd + 14);
  }
  
  fs.writeFileSync('tailored-resume.tex', finalLatex);
  console.log('\nDone! Wrote tailored-resume.tex');
}

testGeneration();
