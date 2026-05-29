/**
 * LaTeX Validator for ResumForge
 * Validates LaTeX resume output for structural correctness,
 * matching the user's exact template structure.
 */

const LaTeXValidator = (() => {

  // ==========================================
  // VALIDATION RULES
  // ==========================================

  /**
   * Run all validation checks and return results.
   * @param {string} latex - The LaTeX source code
   * @returns {{ valid: boolean, errors: Array<{level: string, msg: string}>, score: number }}
   */
  function validate(latex) {
    const errors = [];
    if (!latex || latex.trim().length < 50) {
      errors.push({ level: 'error', msg: 'Output is empty or too short to be a valid resume.' });
      return { valid: false, errors, score: 0 };
    }

    // 1. Document structure
    checkDocumentStructure(latex, errors);
    // 2. Balanced braces
    checkBalancedBraces(latex, errors);
    // 3. Balanced environments
    checkBalancedEnvironments(latex, errors);
    // 4. Required packages
    checkRequiredPackages(latex, errors);
    // 5. Custom commands used
    checkCustomCommands(latex, errors);
    // 6. Required sections
    checkRequiredSections(latex, errors);
    // 7. Common LaTeX pitfalls
    checkCommonPitfalls(latex, errors);
    // 8. Resume content sanity
    checkContentSanity(latex, errors);

    const errorCount = errors.filter(e => e.level === 'error').length;
    const warnCount = errors.filter(e => e.level === 'warning').length;
    const score = Math.max(0, 100 - errorCount * 20 - warnCount * 5);

    return {
      valid: errorCount === 0,
      errors,
      score
    };
  }

  // -------------------------------------------
  // 1. Document Structure
  // -------------------------------------------
  function checkDocumentStructure(latex, errors) {
    if (!latex.includes('\\documentclass')) {
      errors.push({ level: 'error', msg: 'Missing \\documentclass declaration.' });
    }

    if (!latex.includes('\\begin{document}')) {
      errors.push({ level: 'error', msg: 'Missing \\begin{document}.' });
    }

    if (!latex.includes('\\end{document}')) {
      errors.push({ level: 'error', msg: 'Missing \\end{document}.' });
    }

    // Check order
    const dcIdx = latex.indexOf('\\documentclass');
    const bdIdx = latex.indexOf('\\begin{document}');
    const edIdx = latex.indexOf('\\end{document}');

    if (dcIdx > -1 && bdIdx > -1 && dcIdx > bdIdx) {
      errors.push({ level: 'error', msg: '\\documentclass must appear before \\begin{document}.' });
    }

    if (bdIdx > -1 && edIdx > -1 && bdIdx > edIdx) {
      errors.push({ level: 'error', msg: '\\begin{document} must appear before \\end{document}.' });
    }
  }

  // -------------------------------------------
  // 2. Balanced Braces
  // -------------------------------------------
  function checkBalancedBraces(latex, errors) {
    let depth = 0;
    let lineNum = 1;
    const lines = latex.split('\n');

    for (const line of lines) {
      // Skip comment lines
      if (line.trimStart().startsWith('%')) {
        lineNum++;
        continue;
      }

      for (let i = 0; i < line.length; i++) {
        // Skip escaped braces
        if (i > 0 && line[i - 1] === '\\') continue;

        if (line[i] === '{') depth++;
        if (line[i] === '}') depth--;

        if (depth < 0) {
          errors.push({ level: 'error', msg: `Unmatched closing brace '}' near line ${lineNum}.` });
          depth = 0; // reset to continue checking
        }
      }
      lineNum++;
    }

    if (depth > 0) {
      errors.push({ level: 'error', msg: `${depth} unclosed brace(s) '{' in the document.` });
    }
  }

  // -------------------------------------------
  // 3. Balanced Environments
  // -------------------------------------------
  function checkBalancedEnvironments(latex, errors) {
    const envStack = [];
    const beginRe = /\\begin\{(\w+)\}/g;
    const endRe = /\\end\{(\w+)\}/g;

    // Collect all begins and ends with positions
    const events = [];
    let m;

    while ((m = beginRe.exec(latex)) !== null) {
      events.push({ type: 'begin', name: m[1], pos: m.index });
    }
    while ((m = endRe.exec(latex)) !== null) {
      events.push({ type: 'end', name: m[1], pos: m.index });
    }

    events.sort((a, b) => a.pos - b.pos);

    for (const ev of events) {
      if (ev.type === 'begin') {
        envStack.push(ev.name);
      } else {
        if (envStack.length === 0) {
          errors.push({ level: 'error', msg: `\\end{${ev.name}} without matching \\begin{${ev.name}}.` });
        } else {
          const top = envStack.pop();
          if (top !== ev.name) {
            errors.push({ level: 'error', msg: `Mismatched environment: \\begin{${top}} closed by \\end{${ev.name}}.` });
          }
        }
      }
    }

    for (const remaining of envStack) {
      errors.push({ level: 'error', msg: `Unclosed environment: \\begin{${remaining}} has no \\end{${remaining}}.` });
    }
  }

  // -------------------------------------------
  // 4. Required Packages
  // -------------------------------------------
  function checkRequiredPackages(latex, errors) {
    const required = ['geometry', 'fontenc', 'titlesec', 'enumitem', 'hyperref', 'tabularx'];
    for (const pkg of required) {
      if (!latex.includes(`\\usepackage`) || !latex.includes(pkg)) {
        // Check with options pattern too
        const re = new RegExp(`\\\\usepackage(\\[.*?\\])?\\{.*?${pkg}.*?\\}`);
        if (!re.test(latex)) {
          errors.push({ level: 'warning', msg: `Missing expected package: ${pkg}` });
        }
      }
    }
  }

  // -------------------------------------------
  // 5. Custom Commands
  // -------------------------------------------
  function checkCustomCommands(latex, errors) {
    const commands = ['\\resumeItem', '\\resumeSubheading', '\\resumeProjectHeading', '\\listStart', '\\listEnd', '\\bulletListStart', '\\bulletListEnd'];
    const bodyStart = latex.indexOf('\\begin{document}');
    if (bodyStart === -1) return;

    const preamble = latex.substring(0, bodyStart);
    const body = latex.substring(bodyStart);

    for (const cmd of commands) {
      const cmdName = cmd.replace('\\', '');
      const defRe = new RegExp(`\\\\newcommand\\{\\\\${cmdName}\\}`);
      const renewRe = new RegExp(`\\\\renewcommand\\{\\\\${cmdName}\\}`);

      if (!defRe.test(preamble) && !renewRe.test(preamble)) {
        // Check if used in body
        if (body.includes(cmd)) {
          errors.push({ level: 'error', msg: `Command ${cmd} used in body but not defined in preamble.` });
        } else {
          errors.push({ level: 'warning', msg: `Custom command ${cmd} not defined — may differ from original template.` });
        }
      }
    }
  }

  // -------------------------------------------
  // 6. Required Sections
  // -------------------------------------------
  function checkRequiredSections(latex, errors) {
    const sections = ['Summary', 'Skills', 'Experience', 'Projects', 'Education'];
    const bodyStart = latex.indexOf('\\begin{document}');
    if (bodyStart === -1) return;

    const body = latex.substring(bodyStart);

    for (const sec of sections) {
      const re = new RegExp(`\\\\section\\{${sec}\\}`, 'i');
      if (!re.test(body)) {
        errors.push({ level: 'warning', msg: `Missing expected resume section: "${sec}"` });
      }
    }
  }

  // -------------------------------------------
  // 7. Common Pitfalls
  // -------------------------------------------
  function checkCommonPitfalls(latex, errors) {
    const bodyStart = latex.indexOf('\\begin{document}');
    if (bodyStart === -1) return;
    const body = latex.substring(bodyStart);

    // Unescaped special chars in body (outside commands/urls)
    // Check for bare & (should be \& unless in tabularx)
    // This is a heuristic — complex but useful
    const lines = body.split('\n');
    let lineNum = 1;
    for (const line of lines) {
      if (line.trimStart().startsWith('%')) { lineNum++; continue; }

      // Check for unescaped % in non-comment position
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
          // This starts a comment — rest of line is fine
          break;
        }
      }

      // Check for common issues: unescaped # outside newcommand
      if (!line.includes('\\newcommand') && !line.includes('\\renewcommand')) {
        const hashMatch = line.match(/(?<!\\)#(?!\d)/);
        if (hashMatch) {
          errors.push({ level: 'warning', msg: `Possibly unescaped '#' on line ~${lineNum + getLineOffset(latex, bodyStart)}.` });
        }
      }

      // Check for unescaped $ that's not math mode
      const dollarCount = (line.match(/(?<!\\)\$/g) || []).length;
      if (dollarCount % 2 !== 0) {
        errors.push({ level: 'warning', msg: `Odd number of '$' on line ~${lineNum + getLineOffset(latex, bodyStart)} (unclosed math mode).` });
      }

      lineNum++;
    }
  }

  function getLineOffset(text, pos) {
    return text.substring(0, pos).split('\n').length;
  }

  // -------------------------------------------
  // 8. Content Sanity
  // -------------------------------------------
  function checkContentSanity(latex, errors) {
    const bodyStart = latex.indexOf('\\begin{document}');
    const bodyEnd = latex.indexOf('\\end{document}');
    if (bodyStart === -1 || bodyEnd === -1) return;

    const body = latex.substring(bodyStart, bodyEnd);

    // Must contain the person's name or header
    if (!body.includes('\\begin{center}')) {
      errors.push({ level: 'warning', msg: 'No centered header found — resume may be missing the name/contact section.' });
    }

    // Body shouldn't be too short
    if (body.length < 500) {
      errors.push({ level: 'warning', msg: 'Resume body seems unusually short. Content may be incomplete.' });
    }

    // Check for placeholder text
    const placeholders = ['[YOUR NAME]', '[COMPANY]', '[INSERT', 'Lorem ipsum', 'TODO', 'FIXME'];
    for (const ph of placeholders) {
      if (body.toUpperCase().includes(ph.toUpperCase())) {
        errors.push({ level: 'warning', msg: `Placeholder text detected: "${ph}" — model may not have filled in all content.` });
      }
    }
  }

  // -------------------------------------------
  // Extract clean LaTeX from model output
  // -------------------------------------------
  function extractLatex(raw) {
    let latex = raw;

    // Try to extract from markdown code blocks, even if missing language tags
    const codeBlockMatch = raw.match(/```(?:[a-zA-Z]*\s*)?([\s\S]*?)```/);
    if (codeBlockMatch) {
      latex = codeBlockMatch[1];
    }

    // Find \documentclass to \end{document}
    const startIdx = latex.indexOf('\\documentclass');
    const endIdx = latex.lastIndexOf('\\end{document}');

    if (startIdx !== -1 && endIdx !== -1) {
      latex = latex.substring(startIdx, endIdx + '\\end{document}'.length);
    } else {
      // If no documentclass is found but there's some content, fallback to raw string (stripped)
      latex = latex.trim();
    }

    return latex;
  }

  // Public API
  return { validate, extractLatex };
})();

// Make available globally
window.LaTeXValidator = LaTeXValidator;
