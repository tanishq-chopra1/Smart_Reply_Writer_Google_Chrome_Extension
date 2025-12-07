
// Prompt Templates
const SYSTEM_PROMPT = `You are an assistant helping users reply to professional messages.
Write clear, relevant, and concise replies that match the requested tone.
Never invent facts, personal details, prices, dates, or commitments.
If information is missing, propose a neutral clarification.
Return exactly three distinct options.
Ensure replies are complete sentences and do not end abruptly. If a reply appears truncated, continue it so it finishes as a proper sentence.`;

function buildPrompt({message, tone="Formal", length="short", userNotes=""}) {
  const lengthGuide = length === "short" ? "1-3 sentences"
                  : length === "medium" ? "3-5 sentences"
                  : "up to 7 sentences";
  let base = `Generate exactly three professional reply options to the message below.\n` +
    `Constraints:\n- Tone: ${tone}\n- Length: ${lengthGuide}\n- No invented facts, no sensitive personal data.\n- Be specific and actionable if possible (e.g., propose times, confirm next steps).\n` +
    `Format:\n1) <first reply>\n2) <second reply>\n3) <third reply>\n\nMessage:\n"""${message}"""`;
  if (userNotes && userNotes.toString().trim()) {
    base += `\n\nUser notes / extra context from the user:\n"""${userNotes}"""`;
  }
  return base;
}

function parseReplyOptions(text) {
  if (!text) return [];
  let t = text.trim();

  // If there's an introductory sentence before a numbered list, jump to the first numbered item
  const firstNumbered = t.search(/(^|\n)\s*\d+[\.)]\s+/);
  const firstOptionLabel = t.search(/(^|\n)\s*Option\s*1\s*[:\-\)]/i);
  if (firstNumbered > 0) t = t.slice(firstNumbered).trim();
  else if (firstOptionLabel > 0) t = t.slice(firstOptionLabel).trim();

  // 1) Try to extract numbered list items like "1. ..." or "1) ..."
  const numRe = /(^|\n)\s*\d+[\.)]\s*(.+?)(?=(\n\s*\d+[\.)]\s+)|$)/gms;
  let m; const found = [];
  while ((m = numRe.exec(t)) !== null) {
    const val = (m[2] || '').trim();
    if (val) found.push(val);
    if (found.length >= 3) break;
  }
  if (found.length >= 3) return found.slice(0,3);

  // 2) Try Option X: labels
  const optRe = /(?:^|\n)\s*Option\s*\d+\s*[:\-\)]\s*(.+?)(?=(?:\n\s*Option\s*\d+\s*[:\-\)])|$)/gims;
  let found2 = [];
  while ((m = optRe.exec(t)) !== null) {
    const v = (m[1] || '').trim();
    if (v) found2.push(v);
    if (found2.length >= 3) break;
  }
  if (found2.length >= 3) return found2.slice(0,3);

  // 3) Inline numbered items (e.g. "1. A 2. B 3. C")
  const inlineParts = t.split(/\s*\d+[\.)]\s+/).map(s => s.trim()).filter(Boolean);
  if (inlineParts.length >= 3) return inlineParts.slice(0,3);

  // 4) Fallback: split by double newlines, but drop short intro lines like "Here are three options"
  const parts = t.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
  if (parts.length > 0 && parts[0].length < 140 && /here are|below are|three options|options for replying/i.test(parts[0])) {
    parts.shift();
  }
  if (parts.length >= 3) return parts.slice(0,3);

  // 5) Last resort: split into 3 chunks by lines
  const lines = t.split(/\n+/).map(s => s.trim()).filter(Boolean);
  if (lines.length <= 3) return lines.slice(0,3);
  const per = Math.ceil(lines.length / 3);
  const out = [];
  for (let i=0;i<3;i++) out.push(lines.slice(i*per,(i+1)*per).join(' ').trim());
  return out.map(s => s.trim()).filter(Boolean).slice(0,3);
}

function sanitizeOutput(s) {
  let out = (s || "").toString().trim();
  if (out.length > 2000) out = out.slice(0,2000) + "…";
  out = out.replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED]");
  return out;
}

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["gemini_api_key"], (res) => resolve(res.gemini_api_key || ""));
  });
}

async function callLLM({message, tone="Formal", length="short", senderName="", userNotes=""}) {
  const key = await getApiKey();
  if (!key) throw new Error("Missing API key. Open the Options page to set it.");
  const prompt = buildPrompt({message, tone, length, userNotes});
  const fullPrompt = `${SYSTEM_PROMPT}\n\n${prompt}`;
  const body = {
    contents: [{
      parts: [{ text: fullPrompt }]
    }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048
    }
  };
  const res = await fetch(`${GEMINI_URL}?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error("API error: " + errorText);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  try { console.log('SRW: raw LLM text ->', text.substring(0, 4000)); } catch(e) {}
  let options = parseReplyOptions(text).map(sanitizeOutput);

  // If any option ends with an abrupt trailing hyphen, request a short continuation
  // and append it to the option to avoid incomplete sentences.
  for (let i = 0; i < options.length; i++) {
    try {
      const opt = options[i] || "";
      if (/[-–—]\s*$/.test(opt)) {
        console.log('SRW: detected trailing hyphen in option', i+1, '— requesting continuation');
        // build a short continuation prompt focused on finishing the sentence
        const contPrompt = `${SYSTEM_PROMPT}\n\nContinue and finish this reply so it ends in a complete sentence and preserves the same tone and brevity:\n"""${opt}"""`;
        const contBody = {
          contents: [{ parts: [{ text: contPrompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 120 }
        };
        const key2 = await getApiKey();
        if (key2) {
          const cres = await fetch(`${GEMINI_URL}?key=${key2}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(contBody)
          });
          if (cres && cres.ok) {
            const cdata = await cres.json();
            const ctext = cdata.candidates?.[0]?.content?.parts?.[0]?.text || "";
            if (ctext && ctext.trim()) {
              // Append continuation and re-sanitize
              options[i] = sanitizeOutput((opt + ' ' + ctext).trim());
              console.log('SRW: appended continuation for option', i+1);
            }
          } else {
            const err = await (cres ? cres.text() : Promise.resolve('no-response'));
            console.warn('SRW: continuation API error', err);
          }
        }
      }
    } catch (e) {
      console.warn('SRW: continuation request failed for option', i+1, e);
    }
  }
  // Post-process to replace common placeholders with detected sender name if available
  const replaced = options.slice(0,3).map(opt => {
    if (!opt) return opt;
    const name = (senderName || "").trim();
    if (name) {
      return opt.replace(/\[Sender's name\]|\{Sender's name\}|\[Sender\]|\{Sender\}/g, name);
    }
    return opt;
  });
  return replaced;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "srw_generate",
    title: "Smart Reply Writer → Generate Replies",
    contexts: ["selection", "page"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "srw_generate") {
    chrome.tabs.sendMessage(tab.id, { type: "SRW_REQUEST_CONTEXT" }, async (ctx) => {
      try {
        const { text, tone, length } = ctx || {};
        const replies = await callLLM({message: text || "", tone, length});
        chrome.tabs.sendMessage(tab.id, { type: "SRW_REPLIES", replies });
      } catch (e) {
        chrome.tabs.sendMessage(tab.id, { type: "SRW_ERROR", error: e.message });
      }
    });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "SRW_GENERATE_FROM_POPUP") {
      try {
        const replies = await callLLM({
          message: msg.payload.message,
          tone: msg.payload.tone,
          length: msg.payload.length,
          senderName: msg.payload.senderName || "",
          userNotes: msg.payload.userNotes || ""
        });
        sendResponse({ ok: true, replies });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
    }
  })();
  return true;
});
