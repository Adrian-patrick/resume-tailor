/* ============================================
   ResumForge — Main Application Logic
   Ollama-powered resume tailoring with streaming,
   LaTeX validation, and history persistence.
   ============================================ */

// ==========================================
// RESUME LATEX TEMPLATE — The exact template
// the model must reproduce with tailored content.
// ==========================================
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


// ==========================================
// SYSTEM PROMPT — Instruction to the model.
// Focused, structured, anti-hallucination.
// ==========================================
const SYSTEM_PROMPT = `You are an expert technical recruiter, hiring manager, ATS optimization specialist, and LaTeX Engineer. Your ONLY job is to output a COMPLETE, COMPILABLE LaTeX resume document that maximizes recruiter readability, ATS compatibility, and interview conversion probability.

==================================================
PRIMARY OBJECTIVE
==================================================
Tailor the resume so that it clearly matches the target role within 10-20 seconds. Ensure the most relevant qualifications are immediately visible, avoiding generic fluff and unnecessary technical complexity. The resume must reflect how recruiters and hiring managers actually evaluate candidates.

==================================================
CORE RESUME PRINCIPLES
==================================================
1. Pick ONE target stack/domain based on the job description. Prioritize relevance over breadth.
2. Put the most relevant technologies and qualifications early. Frontload important keywords into the first 5-10 words of bullets.
3. Every important skill from the JD must appear in work experience bullets, project bullets, or measurable outcomes.
4. Use this bullet structure whenever possible: [Technology/Skill] + [What was built/done] + [Business/Product impact].
5. Prioritize business relevance over technical flexing (customer impact, workflow improvements, scale).

==================================================
STRICT GUARDRAILS
==================================================
YOU MUST NOT:
1. Invent experience, metrics, projects, technologies, employers, or responsibilities. (ABSOLUTE TRUTH)
2. Claim production experience if none exists or add fake leadership/mentoring.
3. Add technologies not present in the resume unless explicitly inferable.
4. Stuff keywords unnaturally or use buzzword-heavy corporate jargon.
5. Write generic filler statements ("Passionate engineer", "Team player").
6. Include low-value technical trivia, obscure protocols, or vanity metrics unless directly relevant.

==================================================
GOOD BULLET EXAMPLES
==================================================
BAD: Built scalable APIs using FastAPI.
GOOD: Built FastAPI REST services to automate invoice workflows for internal operations teams.

BAD: Used Redis caching reducing latency by 40ms.
GOOD: Implemented Redis caching to improve dashboard responsiveness for customer support workflows.

==================================================
TAILORING STRATEGY
==================================================
1. Mirror the job description naturally.
2. Prioritize technologies explicitly mentioned in the JD based on Role-Specific Priorities (e.g. Python Backend, Full Stack, AI/Agentic).
3. Reorder experience and projects by relevance.

==================================================
CRITICAL LaTeX OUTPUT RULES
==================================================
1. ONE PAGE STRICT: The generated resume MUST strictly fit on one single page. You MUST drastically prune the content: Maximum 3 bullets per job. Maximum 2-3 jobs total. Maximum 2 projects. If the source resume has more, completely delete the oldest/least relevant jobs and projects. DO NOT exceed these limits under any circumstances.
2. Output ONLY valid LaTeX code. No markdown, no explanations, no commentary before or after.
3. Start your output with \\documentclass and end with \\end{document}.
4. Use the EXACT template structure, packages, and custom commands provided.
5. Keep all personal information and the Education section EXACTLY as provided.
6. Ensure all LaTeX special characters are properly escaped: &, %, $, #, _, {, }, ~, ^. Ensure all \\begin{} have matching \\end{} and braces are balanced.
7. DO NOT provide any text analysis, missing skills lists, or recruiter feedback. Output the LaTeX document and nothing else.`;

// ==========================================
// DOM REFERENCES
// ==========================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const elements = {
  resumeInput: $('#resume-input'),
  jdInput: $('#jd-input'),
  companyInput: $('#company-input'),
  jobtitleInput: $('#jobtitle-input'),
  resumeCount: $('#resume-count'),
  jdCount: $('#jd-count'),
  generateBtn: $('#generate-btn'),
  inputSection: $('#input-section'),
  outputSection: $('#output-section'),
  latexCode: $('#latex-code'),
  generateBtnText: $('#generate-btn-text'),
  addQueueBtn: $('#add-queue-btn'),
  queueList: $('#queue-list'),
  copyBtn: $('#copy-btn'),
  downloadBtn: $('#download-btn'),
  newBtn: $('#new-btn'),
  modelStatus: $('#model-status'),
  modelName: $('#model-name'),
  progressBar: $('#progress-bar'),
  progressFill: $('#progress-fill'),
  streamStatus: $('#stream-status'),
  streamStatusText: $('#stream-status-text'),
  streamThought: $('#stream-thought'),
  tokenCount: $('#token-count'),
  genTime: $('#gen-time'),
  genModel: $('#gen-model'),
  genValidation: $('#gen-validation'),
  validationBadge: $('#validation-badge'),
  validationPanel: $('#validation-panel'),
  validationErrors: $('#validation-errors'),
  validationToggle: $('#validation-toggle'),
  toast: $('#toast'),
  toastMsg: $('#toast-msg'),
  historyBadge: $('#history-badge'),
  historyList: $('#history-list'),
  emptyHistory: $('#empty-history'),
  navEditor: $('#nav-editor'),
  navHistory: $('#nav-history'),
  logoHome: $('#logo-home'),
  // Modal
  historyModal: $('#history-modal'),
  modalTitle: $('#modal-title'),
  modalMeta: $('#modal-meta'),
  modalClose: $('#modal-close'),
  modalCode: $('#modal-code'),
  modalCopy: $('#modal-copy'),
  modalDownload: $('#modal-download'),
  modalDelete: $('#modal-delete'),
  exportHistoryBtn: $('#export-history-btn'),
  clearHistoryBtn: $('#clear-history-btn'),
};

// ==========================================
// STATE
// ==========================================
let selectedModel = null;
let isGenerating = false;
let abortController = null;
let generatedLatex = '';
let currentModalRecord = null;
let batchQueue = []; // Array of { id, jd, company, title, status }

// ==========================================
// GROQ API CONFIG
// ==========================================
const GROQ_BASE = 'https://api.groq.com/openai/v1/chat/completions';
let GROQ_API_KEY = '';

async function loadEnv() {
  try {
    const res = await fetch('.env');
    if (!res.ok) throw new Error('Could not load .env file');
    const text = await res.text();
    const match = text.match(/groq_api_key\s*=\s*["']([^"']+)["']/i);
    if (match && match[1]) {
      GROQ_API_KEY = match[1];
      selectedModel = 'llama-3.3-70b-versatile';
      elements.modelName.textContent = selectedModel;
      elements.modelName.className = 'model-badge model-success';
      elements.modelStatus.className = 'status-indicator status-online';
      validateInputs();
    } else {
      throw new Error('Groq API Key not found in .env');
    }
  } catch (err) {
    console.error('Failed to load Groq API key:', err);
    elements.modelName.textContent = 'API Key Missing';
    elements.modelName.className = 'model-badge model-error';
    elements.modelStatus.className = 'status-indicator status-offline';
    showToast('Failed to load API key from .env', 'error');
  }
}

/**
 * Wrapper for fetch that implements exponential backoff and respects rate limit headers.
 * @param {string} url - API URL
 * @param {object} options - Fetch options
 * @param {function} statusCallback - Callback to update UI during cooldowns
 */
async function fetchWithRetry(url, options, statusCallback = null, maxRetries = 5) {
  let delay = 2000; // Base delay for exponential backoff

  for (let i = 0; i < maxRetries; i++) {
    const response = await fetch(url, options);

    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      let waitTime = delay;

      if (retryAfter) {
        const parsed = parseInt(retryAfter, 10);
        if (!isNaN(parsed)) {
          waitTime = parsed * 1000;
        } else {
          waitTime = Math.max(0, new Date(retryAfter).getTime() - Date.now());
        }
      }

      if (statusCallback) {
        statusCallback(`Rate Limit (429). Cooldown: ${Math.ceil(waitTime / 1000)}s...`);
      }
      
      console.warn(`[Rate Limit] 429 received. Waiting ${waitTime}ms before retry ${i + 1}/${maxRetries}`);
      await new Promise(resolve => setTimeout(resolve, Math.max(1000, waitTime)));
      
      delay *= 2; // Exponential backoff for next limit hit
      continue;
    }

    return response;
  }

  throw new Error('Max retries exceeded after repeated rate limit (429) errors.');
}

// ==========================================
// INPUT HANDLING
// ==========================================
function updateCharCount(textarea, counter) {
  const len = textarea.value.length;
  counter.textContent = len < 1000 ? `${len} chars` : `${(len / 1000).toFixed(1)}k chars`;
}

async function validateInputs() {
  const resumeOk = elements.resumeInput.value.trim().length > 50;
  const jdOk = elements.jdInput.value.trim().length > 50;
  const pendingQueue = batchQueue.filter(q => q.status === 'pending').length > 0;
  
  if (resumeOk && jdOk) {
    elements.addQueueBtn.disabled = false;
  } else {
    elements.addQueueBtn.disabled = true;
  }

  if (resumeOk && (jdOk || pendingQueue)) {
    elements.generateBtn.disabled = false;
  } else {
    elements.generateBtn.disabled = true;
  }
}

function renderQueue() {
  elements.queueList.innerHTML = '';
  batchQueue.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = `queue-item ${item.status === 'done' ? 'done' : ''}`;
    el.innerHTML = `
      <div class="queue-item-info">
        <span class="queue-item-title">${escapeHtml(item.title || 'Unknown Role')}</span>
        <span class="queue-item-company">${escapeHtml(item.company || 'Unknown Company')}</span>
      </div>
      <div style="display:flex; align-items:center; gap: 8px;">
        <span class="queue-item-status">${item.status === 'done' ? '✓ Forged' : 'Pending'}</span>
        ${item.status === 'pending' ? `<button class="queue-item-remove" data-index="${index}">✖</button>` : ''}
      </div>
    `;
    elements.queueList.appendChild(el);
  });

  $$('.queue-item-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.currentTarget.dataset.index);
      batchQueue.splice(idx, 1);
      renderQueue();
      validateInputs();
    });
  });

  const pendingCount = batchQueue.filter(q => q.status === 'pending').length;
  elements.generateBtnText.textContent = pendingCount > 0 ? `Forge Queue (${pendingCount})` : 'Forge My Resume';
}

elements.addQueueBtn.addEventListener('click', async () => {
  const jd = elements.jdInput.value.trim();
  if (!jd) return;
  
  // Wait for meta extraction if not done
  if (!elements.companyInput.value || !elements.jobtitleInput.value) {
    elements.addQueueBtn.disabled = true;
    elements.addQueueBtn.innerHTML = '<div class="spinner" style="width:14px;height:14px;border-width:2px;display:inline-block;margin-right:6px;"></div> Extracting...';
    await extractMeta(jd);
    elements.addQueueBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> Add to Batch Queue';
    elements.addQueueBtn.disabled = false;
  }

  batchQueue.push({
    id: Date.now().toString(),
    jd: jd,
    company: elements.companyInput.value.trim(),
    title: elements.jobtitleInput.value.trim(),
    status: 'pending'
  });

  elements.jdInput.value = '';
  elements.companyInput.value = '';
  elements.jobtitleInput.value = '';
  updateCharCount(elements.jdInput, elements.jdCount);
  
  renderQueue();
  validateInputs();
  showToast('Added to Queue');
});

// Extract meta data automatically
async function extractMeta(jdText) {
  if (!jdText || jdText.trim().length < 50) return;
  if (elements.companyInput.value && elements.jobtitleInput.value) return; // already filled
  if (!GROQ_API_KEY) return;
  
  const oldCompanyPlaceholder = elements.companyInput.placeholder;
  const oldTitlePlaceholder = elements.jobtitleInput.placeholder;
  elements.companyInput.placeholder = "Extracting...";
  elements.jobtitleInput.placeholder = "Extracting...";
  
  try {
    const response = await fetchWithRetry(GROQ_BASE, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: 'system', content: `You are a precise data extraction assistant. You output ONLY valid JSON. Extract the company name and job title from the text provided.` },
          { role: 'user', content: `Extract the company name and job title from this job description. Output JSON format exactly like: {"company": "Company Name", "job_title": "Job Title"}\n\nJD:\n${jdText.substring(0, 3000)}` }
        ],
        response_format: { type: "json_object" },
        stream: false,
        temperature: 0.1,
        max_completion_tokens: 150
      })
    }, (statusMsg) => {
      // Callback for rate limit status updates
      elements.addQueueBtn.innerHTML = `<div class="spinner" style="width:14px;height:14px;border-width:2px;display:inline-block;margin-right:6px;"></div> ${statusMsg}`;
    });
    
    if (response.ok) {
      const data = await response.json();
      let content = data.choices[0].message.content;
      
      const result = JSON.parse(content);
      
      if (result.company && !elements.companyInput.value) {
        elements.companyInput.value = result.company;
      }
      if (result.job_title && !elements.jobtitleInput.value) {
        elements.jobtitleInput.value = result.job_title;
      }
    }
  } catch (err) {
    console.error("Meta extraction failed:", err);
  } finally {
    elements.companyInput.placeholder = oldCompanyPlaceholder;
    elements.jobtitleInput.placeholder = oldTitlePlaceholder;
  }
}

elements.resumeInput.addEventListener('input', () => {
  updateCharCount(elements.resumeInput, elements.resumeCount);
  localStorage.setItem('resumforge_base_resume', elements.resumeInput.value);
  validateInputs();
});

let extractTimeout;
elements.jdInput.addEventListener('input', () => {
  updateCharCount(elements.jdInput, elements.jdCount);
  validateInputs();
  
  clearTimeout(extractTimeout);
  extractTimeout = setTimeout(() => {
    extractMeta(elements.jdInput.value);
  }, 1500); // Trigger auto-extract after 1.5s of typing/pasting
});

// ==========================================
// VIEW NAVIGATION
// ==========================================
function switchView(viewName) {
  $$('.view').forEach(v => v.classList.remove('active'));
  $$('.nav-btn').forEach(b => b.classList.remove('active'));

  $(`#view-${viewName}`).classList.add('active');
  $(`#nav-${viewName}`).classList.add('active');

  if (viewName === 'history') {
    renderHistory();
  }
}

elements.navEditor.addEventListener('click', () => switchView('editor'));
elements.navHistory.addEventListener('click', () => switchView('history'));
elements.logoHome.addEventListener('click', () => switchView('editor'));

// ==========================================
// STEP MANAGEMENT
// ==========================================
function setStep(stepNum) {
  $$('.step').forEach((step, i) => {
    const num = i + 1;
    step.classList.remove('active', 'completed');
    if (num < stepNum) step.classList.add('completed');
    if (num === stepNum) step.classList.add('active');
  });

  $$('.step-connector').forEach((conn, i) => {
    conn.classList.toggle('active', i < stepNum - 1);
  });
}

// ==========================================
// GENERATION — Core logic
// ==========================================
async function generate() {
  if (isGenerating || !selectedModel) return;

  // Auto-queue whatever is in the JD input right now
  const jdVal = elements.jdInput.value.trim();
  if (jdVal) {
    if (!elements.companyInput.value || !elements.jobtitleInput.value) {
      elements.generateBtnText.textContent = 'Extracting Meta...';
      await extractMeta(jdVal);
    }
    batchQueue.push({
      id: Date.now().toString(),
      jd: jdVal,
      company: elements.companyInput.value.trim(),
      title: elements.jobtitleInput.value.trim(),
      status: 'pending'
    });
    elements.jdInput.value = '';
    elements.companyInput.value = '';
    elements.jobtitleInput.value = '';
    renderQueue();
  }

  const pendingItems = batchQueue.filter(q => q.status === 'pending');
  if (pendingItems.length === 0) return;

  isGenerating = true;
  elements.generateBtn.classList.add('loading');
  elements.generateBtn.disabled = true;
  elements.addQueueBtn.disabled = true;

  // Show output section
  elements.outputSection.classList.remove('hidden');
  elements.outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  abortController = new AbortController();

  try {
    for (const item of pendingItems) {
      if (abortController.signal.aborted) break;
      await generateOne(item);
    }
    showToast('✨ Batch Queue Forged Successfully!', 'success');
  } catch (err) {
    if (err.name === 'AbortError') {
      showToast('Batch generation cancelled.', 'warning');
    } else {
      console.error(err);
      showToast(`Error: ${err.message}`, 'error');
    }
  } finally {
    isGenerating = false;
    elements.generateBtn.classList.remove('loading');
    elements.addQueueBtn.disabled = false;
    abortController = null;
    renderQueue();
    validateInputs();
  }
}

async function generateOne(queueItem) {
  elements.streamStatusText.textContent = `Forging ${queueItem.company} - ${queueItem.title}...`;
  generatedLatex = '';

  // Show output section
  elements.outputSection.classList.remove('hidden');
  elements.latexCode.textContent = '';
  elements.progressBar.classList.add('active');
  elements.streamStatus.classList.add('active');
  elements.progressFill.style.width = '0%';
  elements.validationPanel.classList.add('hidden');
  elements.validationBadge.textContent = '';
  elements.validationBadge.className = 'validation-badge';

  setStep(2);
  elements.outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const startTime = Date.now();
  let totalTokens = 0;

  // Build the user prompt — very structured to reduce hallucination
  const userPrompt = buildPrompt(queueItem.jd);

  try {
    abortController = new AbortController();

    const response = await fetchWithRetry(GROQ_BASE, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        stream: true,
        temperature: 0.3,
        top_p: 0.9,
        max_completion_tokens: 4096
      }),
      signal: abortController.signal,
    }, (statusMsg) => {
      elements.streamStatusText.textContent = statusMsg;
      elements.streamThought.textContent = 'Will auto-resume...';
      elements.streamThought.classList.add('active');
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    elements.streamThought.classList.remove('active');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let rawOutput = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim() || !line.startsWith('data: ')) continue;
        const dataStr = line.replace('data: ', '').trim();
        if (dataStr === '[DONE]') {
          elements.progressFill.style.width = '100%';
          continue;
        }

        try {
          const json = JSON.parse(dataStr);

          if (json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content) {
            rawOutput += json.choices[0].delta.content;
            totalTokens++;

            generatedLatex = rawOutput;
            elements.latexCode.textContent = generatedLatex;

            const pre = $('#latex-output');
            pre.scrollTop = pre.scrollHeight;

            const estimated = Math.min(95, (totalTokens / 4000) * 100);
            elements.progressFill.style.width = `${estimated}%`;

            if (totalTokens % 50 === 0) {
              elements.streamStatusText.textContent = `Generating LaTeX... ${totalTokens} tokens`;
            }
          }
        } catch (e) { /* skip malformed */ }
      }
    }

    // Process remaining buffer
    if (buffer.trim()) {
      try {
        const json = JSON.parse(buffer);
        if (json.message && json.message.content) {
          rawOutput += json.message.content;
        }
      } catch (e) { /* ignore */ }
    }

    // Phase 1 finished
    setStep(3); // Verify Step
    let finalLatex = generatedLatex;
    
    // Check if the original resume exists and verification is enabled
    const originalResume = elements.resumeInput.value.trim();
    const isVerifyEnabled = document.getElementById('verify-toggle')?.checked ?? true;
    
    if (originalResume.length > 50 && isVerifyEnabled) {
      try {
        finalLatex = await verifyResume(originalResume, elements.jdInput.value.trim(), generatedLatex);
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        console.error("Verification failed, falling back to original generation", err);
        showToast('Strict Verification failed, returning original generation.', 'warning');
      }
    }

    // --- Post-processing ---
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const speed = elapsed > 0 ? Math.round(totalTokens / elapsed) : 0;

    // Extract clean LaTeX from the final verified output
    finalLatex = LaTeXValidator.extractLatex(finalLatex);
    elements.latexCode.textContent = finalLatex;

    // Validate
    const validation = LaTeXValidator.validate(finalLatex);
    displayValidation(validation);

    // Update stats
    elements.tokenCount.textContent = totalTokens.toLocaleString();
    elements.genTime.textContent = `${elapsed}s (${speed} t/s)`;
    elements.genModel.textContent = selectedModel;
    elements.genValidation.textContent = `${validation.score}/100`;

    // Save to history explicitly passing the queue item details
    await HistoryStore.save({
      company: queueItem.company || 'Unknown Company',
      jobTitle: queueItem.title || 'Unknown Role',
      jobDescription: queueItem.jd,
      originalResume: elements.resumeInput.value.trim(),
      tailoredLatex: generatedLatex,
      model: selectedModel,
      tokens: totalTokens,
      durationSecs: parseFloat(elapsed),
      validationScore: validation.score,
      validationErrors: validation.errors,
    });
    updateHistoryBadge();
    
    // Mark as done
    queueItem.status = 'done';
    renderQueue();

    // Removed finally block from generateOne since generate handles it
    elements.progressBar.classList.remove('active');
    elements.streamStatus.classList.remove('active');
  } catch (err) {
    if (err.name === 'AbortError') {
      elements.streamStatusText.textContent = 'Cancelled.';
      throw err; // Re-throw to let generate() handle the abort
    } else {
      console.error(err);
      elements.streamStatusText.textContent = 'Failed.';
      elements.latexCode.textContent = `% Error generating resume for ${queueItem.company}:\n% ${err.message}`;
      queueItem.status = 'error';
      renderQueue();
    }
  }
}

// ==========================================
// BUILD PROMPT — structured to prevent hallucination
// ==========================================
function buildPrompt(jdText) {
  const resume = elements.resumeInput.value.trim();

  return `Below is a LaTeX resume template, the candidate's current resume text, and a job description.

YOUR TASK: Fill in the template with TAILORED content from the resume that is optimized for the job description. Only use facts from the resume. Do NOT add any information not present in the resume.

=== LATEX TEMPLATE (use this EXACT structure, packages, and commands) ===

${RESUME_LATEX_TEMPLATE}

=== CANDIDATE'S CURRENT RESUME ===

${resume}

=== TARGET JOB DESCRIPTION ===

${jdText}

=== TAILORING INSTRUCTIONS ===

1. Replace <<<ROLE_TITLE>>> with the most appropriate title matching the JD (e.g., "AI Engineer", "Backend Engineer").
2. Replace <<<TAILORED_SUMMARY>>> with a 2-3 sentence summary tailored to this specific role. Use facts from the resume only.
3. Replace <<<TAILORED_SKILLS>>> with \\item lines grouping skills by category, prioritizing JD-relevant skills first.
4. Replace <<<TAILORED_EXPERIENCE>>> with \\resumeSubheading blocks for each job. CRITICAL: Limit to max 3 jobs, and max 3 bullet points per job. Omit the rest to save space. Rewrite bullets to emphasize JD relevance.
5. Replace <<<TAILORED_PROJECTS>>> with \\resumeProjectHeading blocks. CRITICAL: Limit to max 2 most relevant projects, 2 bullets each. Omit the rest.
6. Replace <<<TAILORED_COURSEWORK>>> with relevant coursework, but only if space permits (omit if tight).
7. Replace <<<TAILORED_HONORS>>> with \\item lines for honors/awards, but only if highly relevant (omit if tight).

CRITICAL: Output ONLY the complete LaTeX document. No explanations. No markdown fences. Start with \\documentclass, end with \\end{document}.`;
}

// ==========================================
// VALIDATION DISPLAY
// ==========================================
// Verify and self-correct the generated resume against the original
async function verifyResume(originalResume, jd, generatedLatex) {
  elements.streamStatusText.textContent = `Verifying against original resume...`;
  elements.streamThought.textContent = '';
  elements.progressFill.style.width = '0%';
  
  const verificationPrompt = `You are an expert technical recruiter and LaTeX engineer. Your task is to verify and correct a generated tailored resume.
  
=== ORIGINAL RESUME (SOURCE OF TRUTH) ===
${originalResume}

=== JOB DESCRIPTION ===
${jd}

=== GENERATED TAILORED RESUME ===
${generatedLatex}

YOUR TASK:
1. Verify that NO facts, metrics, or experiences were invented in the Generated Tailored Resume. If anything was hallucinated, correct it using ONLY facts from the Original Resume.
2. Verify that NO critical skills or experiences were dropped if they are relevant to the JD.
3. Output the final, corrected LaTeX document. DO NOT output any markdown, explanations, or commentary. Start with \\documentclass and end with \\end{document}.`;

  const response = await fetchWithRetry(GROQ_BASE, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [
        { role: 'system', content: `You are a strict resume verification assistant. Output ONLY valid LaTeX. No markdown.` },
        { role: 'user', content: verificationPrompt }
      ],
      stream: true,
      temperature: 0.1,
      max_completion_tokens: 4096
    }),
    signal: abortController.signal,
  }, (statusMsg) => {
    elements.streamStatusText.textContent = `Verify ` + statusMsg;
    elements.streamThought.textContent = 'Will auto-resume...';
    elements.streamThought.classList.add('active');
  });

  if (!response.ok) throw new Error(`Groq API error during verification`);
  
  elements.streamThought.classList.remove('active');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let rawOutput = '';
  let totalVerifTokens = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.trim() || !line.startsWith('data: ')) continue;
      const dataStr = line.replace('data: ', '').trim();
      if (dataStr === '[DONE]') {
        elements.progressFill.style.width = '100%';
        continue;
      }

      try {
        const json = JSON.parse(dataStr);
        if (json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content) {
          rawOutput += json.choices[0].delta.content;
          totalVerifTokens++;

          elements.streamStatusText.textContent = `Writing Verified LaTeX...`;
          elements.latexCode.textContent = rawOutput;
          const pre = $('#latex-output');
          pre.scrollTop = pre.scrollHeight;

          const estimated = Math.min(95, (totalVerifTokens / 4000) * 100);
          elements.progressFill.style.width = `${estimated}%`;
        }
      } catch (e) { /* skip */ }
    }
  }

  return rawOutput;
}

function displayValidation(validation) {
  const { valid, errors, score } = validation;

  // Badge
  if (valid) {
    elements.validationBadge.textContent = '✓ Valid';
    elements.validationBadge.className = 'validation-badge valid';
  } else {
    elements.validationBadge.textContent = `⚠ ${errors.filter(e => e.level === 'error').length} errors`;
    elements.validationBadge.className = 'validation-badge invalid';
  }

  // Panel
  if (errors.length > 0) {
    elements.validationPanel.classList.remove('hidden');
    elements.validationErrors.innerHTML = '';
    for (const err of errors) {
      const li = document.createElement('li');
      li.className = `validation-${err.level}`;
      li.innerHTML = `<span class="v-level">${err.level === 'error' ? '✗' : '⚠'}</span> ${escapeHtml(err.msg)}`;
      elements.validationErrors.appendChild(li);
    }
  } else {
    elements.validationPanel.classList.add('hidden');
  }

  elements.genValidation.textContent = `${score}/100`;
}

elements.validationToggle.addEventListener('click', () => {
  const panel = elements.validationErrors;
  const isHidden = panel.style.display === 'none';
  panel.style.display = isHidden ? '' : 'none';
  elements.validationToggle.textContent = isHidden ? 'Hide' : 'Show';
});

// ==========================================
// HISTORY
// ==========================================
async function saveToHistory(elapsed, tokens, validation) {
  try {
    await HistoryStore.save({
      company: elements.companyInput.value.trim() || 'Unknown Company',
      jobTitle: elements.jobtitleInput.value.trim() || 'Unknown Role',
      jobDescription: elements.jdInput.value.trim(),
      originalResume: elements.resumeInput.value.trim(),
      tailoredLatex: generatedLatex,
      model: selectedModel,
      tokens: tokens,
      durationSecs: parseFloat(elapsed),
      validationScore: validation.score,
      validationErrors: validation.errors,
    });
    updateHistoryBadge();
  } catch (err) {
    console.error('Failed to save history:', err);
  }
}

async function updateHistoryBadge() {
  try {
    const cnt = await HistoryStore.count();
    elements.historyBadge.textContent = cnt;
    elements.historyBadge.classList.toggle('hidden', cnt === 0);
  } catch (err) { /* ignore */ }
}

async function renderHistory() {
  try {
    const records = await HistoryStore.getAll();
    const list = elements.historyList;

    // Clear existing cards (but keep empty state)
    list.querySelectorAll('.history-card').forEach(c => c.remove());

    if (records.length === 0) {
      elements.emptyHistory.style.display = '';
      return;
    }

    elements.emptyHistory.style.display = 'none';

    for (const record of records) {
      const card = createHistoryCard(record);
      list.appendChild(card);
    }
  } catch (err) {
    console.error('Failed to render history:', err);
  }
}

function createHistoryCard(record) {
  const card = document.createElement('div');
  card.className = 'history-card glass-card';
  card.dataset.id = record.id;

  const date = new Date(record.timestamp);
  const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const scoreClass = record.validationScore >= 80 ? 'good' : record.validationScore >= 50 ? 'ok' : 'bad';

  card.innerHTML = `
    <div class="hc-main">
      <div class="hc-info">
        <h3 class="hc-company">${escapeHtml(record.company)}</h3>
        <span class="hc-role">${escapeHtml(record.jobTitle)}</span>
      </div>
      <div class="hc-stats">
        <span class="hc-score ${scoreClass}">${record.validationScore}/100</span>
        <span class="hc-model">${escapeHtml(record.model)}</span>
      </div>
    </div>
    <div class="hc-footer">
      <span class="hc-date">${dateStr} at ${timeStr}</span>
      <span class="hc-tokens">${record.tokens.toLocaleString()} tokens • ${record.durationSecs}s</span>
    </div>
  `;

  card.addEventListener('click', () => openHistoryModal(record));
  return card;
}

// ==========================================
// HISTORY MODAL
// ==========================================
function openHistoryModal(record) {
  currentModalRecord = record;
  elements.modalTitle.textContent = `${record.company} — ${record.jobTitle}`;

  const date = new Date(record.timestamp);
  elements.modalMeta.textContent = `${date.toLocaleString()} • ${record.model} • ${record.tokens} tokens • ${record.durationSecs}s • Score: ${record.validationScore}/100`;

  // Set default tab
  setModalTab('latex');
  elements.historyModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeHistoryModal() {
  elements.historyModal.classList.add('hidden');
  document.body.style.overflow = '';
  currentModalRecord = null;
}

function setModalTab(tabName) {
  $$('.modal-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));

  if (!currentModalRecord) return;

  let content = '';
  switch (tabName) {
    case 'latex':
      content = currentModalRecord.tailoredLatex;
      break;
    case 'jd':
      content = currentModalRecord.jobDescription;
      break;
    case 'resume':
      content = currentModalRecord.originalResume;
      break;
  }
  elements.modalCode.textContent = content;
}

elements.modalClose.addEventListener('click', closeHistoryModal);
elements.historyModal.addEventListener('click', (e) => {
  if (e.target === elements.historyModal) closeHistoryModal();
});

$$('.modal-tab').forEach(tab => {
  tab.addEventListener('click', () => setModalTab(tab.dataset.tab));
});

elements.modalCopy.addEventListener('click', async () => {
  if (!currentModalRecord) return;
  const activeTab = $('.modal-tab.active').dataset.tab;
  let text = '';
  switch (activeTab) {
    case 'latex': text = currentModalRecord.tailoredLatex; break;
    case 'jd': text = currentModalRecord.jobDescription; break;
    case 'resume': text = currentModalRecord.originalResume; break;
  }
  await copyToClipboard(text);
});

elements.modalDownload.addEventListener('click', () => {
  if (!currentModalRecord) return;
  downloadTexFile(currentModalRecord.tailoredLatex, `resume_${currentModalRecord.company.replace(/\s+/g, '_')}.tex`);
});

elements.modalDelete.addEventListener('click', async () => {
  if (!currentModalRecord) return;
  if (!confirm(`Delete this generation for ${currentModalRecord.company}?`)) return;
  await HistoryStore.deleteById(currentModalRecord.id);
  closeHistoryModal();
  renderHistory();
  updateHistoryBadge();
  showToast('Generation deleted.');
});

// History top actions
elements.exportHistoryBtn.addEventListener('click', async () => {
  try {
    const json = await HistoryStore.exportAll();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resumforge_history_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('History exported.');
  } catch (err) {
    showToast('Export failed.');
  }
});

elements.clearHistoryBtn.addEventListener('click', async () => {
  if (!confirm('Delete ALL generation history? This cannot be undone.')) return;
  await HistoryStore.clearAll();
  renderHistory();
  updateHistoryBadge();
  showToast('All history cleared.');
});

// ==========================================
// OUTPUT ACTIONS
// ==========================================
elements.generateBtn.addEventListener('click', generate);

elements.copyBtn.addEventListener('click', async () => {
  if (!generatedLatex) return;
  await copyToClipboard(generatedLatex);
  elements.copyBtn.classList.add('copied');
  elements.copyBtn.querySelector('span').textContent = 'Copied!';
  setTimeout(() => {
    elements.copyBtn.classList.remove('copied');
    elements.copyBtn.querySelector('span').textContent = 'Copy';
  }, 2000);
});

elements.downloadBtn.addEventListener('click', () => {
  if (!generatedLatex) return;
  const company = elements.companyInput.value.trim().replace(/\s+/g, '_') || 'tailored';
  downloadTexFile(generatedLatex, `resume_${company}.tex`);
});

elements.newBtn.addEventListener('click', () => {
  if (isGenerating && abortController) {
    abortController.abort();
  }
  elements.outputSection.classList.add('hidden');
  generatedLatex = '';
  elements.latexCode.textContent = '';
  elements.tokenCount.textContent = '—';
  elements.genTime.textContent = '—';
  elements.genModel.textContent = '—';
  elements.genValidation.textContent = '—';
  elements.progressFill.style.width = '0%';
  elements.validationPanel.classList.add('hidden');
  elements.validationBadge.textContent = '';
  elements.validationBadge.className = 'validation-badge';
  setStep(1);
  elements.inputSection.scrollIntoView({ behavior: 'smooth' });
});

// ==========================================
// UTILITIES
// ==========================================
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard.');
  } catch (err) {
    showToast('Copy failed. Select and copy manually.');
  }
}

function downloadTexFile(content, filename) {
  const blob = new Blob([content], { type: 'application/x-tex' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${filename}`);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}


let toastTimeout = null;
function showToast(msg, type = 'success') {
  elements.toastMsg.textContent = msg;
  // Remove existing types
  elements.toast.classList.remove('toast-success', 'toast-error', 'toast-warning');
  if (type) {
    elements.toast.classList.add(`toast-${type}`);
  }
  elements.toast.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => elements.toast.classList.remove('show'), 3500);
}

// ==========================================
// KEYBOARD SHORTCUTS
// ==========================================
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    if (!elements.generateBtn.disabled) generate();
  }
  if (e.key === 'Escape') {
    if (isGenerating && abortController) {
      abortController.abort();
    } else if (!elements.historyModal.classList.contains('hidden')) {
      closeHistoryModal();
    }
  }
});

// ==========================================
// INITIALIZATION
// ==========================================
async function init() {
  setStep(1);

  // Init history DB
  try {
    await HistoryStore.init();
    updateHistoryBadge();
  } catch (err) {
    console.error('IndexedDB init failed:', err);
  }

  // Load API Key
  await loadEnv();

  // Load Base Profile from LocalStorage
  const savedResume = localStorage.getItem('resumforge_base_resume');
  if (savedResume) {
    elements.resumeInput.value = savedResume;
    updateCharCount(elements.resumeInput, elements.resumeCount);
  }

  // Entrance animations
  document.querySelectorAll('.input-card, .meta-row').forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    setTimeout(() => {
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 150 + i * 120);
  });
}

document.addEventListener('DOMContentLoaded', init);
