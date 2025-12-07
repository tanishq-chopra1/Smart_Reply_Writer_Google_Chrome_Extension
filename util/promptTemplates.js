
const SYSTEM_PROMPT = `You are an assistant helping users reply to professional messages.
Write clear, relevant, and concise replies that match the requested tone.
Never invent facts, personal details, prices, dates, or commitments.
If information is missing, propose a neutral clarification.
Return exactly three distinct options.`;

function buildPrompt({message, tone="Formal", length="short"}) {
  const lengthGuide = length === "short" ? "1-3 sentences"
                  : length === "medium" ? "3-5 sentences"
                  : "up to 7 sentences";
  return `Generate exactly three professional reply options to the message below.
Constraints:
- Tone: ${tone}
- Length: ${lengthGuide}
- No invented facts, no sensitive personal data.
- Be specific and actionable if possible (e.g., propose times, confirm next steps).
Format:
1) <first reply>
2) <second reply>
3) <third reply>

Message:
"""${message}"""`;
}

function parseReplyOptions(text) {
  if (!text) return [];
  const parts = text.split(/\n?\s*\d+[\.)]\s+/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 3) return parts.slice(0,3);
  // fallback: split lines into chunks
  const lines = text.split(/\n+/);
  const guesses = [];
  let cur = [];
  for (const l of lines) {
    if (/^\s*(\d+[\.)]|\-|\*)\s+/.test(l) && cur.length>0) { guesses.push(cur.join("\n").trim()); cur = [l.replace(/^\s*(\d+[\.)]|\-|\*)\s+/, "")]; }
    else if (/^\s*(\d+[\.)]|\-|\*)\s+/.test(l)) { cur = [l.replace(/^\s*(\d+[\.)]|\-|\*)\s+/, "")]; }
    else { cur.push(l); }
  }
  if (cur.length) guesses.push(cur.join("\n").trim());
  return guesses.slice(0,3);
}

// Export for both browser and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildPrompt, parseReplyOptions, SYSTEM_PROMPT };
}
