
(function() {
  const STATE = { overlay: null, tone: "Formal", length: "short", buttons: [] };

  const observer = new MutationObserver(() => {
    try {
      attachForGmail();
      attachForLinkedIn();
    } catch (e) {
      console.warn('SRW: observer callback error', e);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  function attachForGmail() {
    const bodies = document.querySelectorAll('div[aria-label="Message body"][contenteditable="true"], div[role="textbox"][contenteditable="true"]');
    bodies.forEach((el) => ensureButton(el, "gmail"));
  }
  function attachForLinkedIn() {
    const bodies = document.querySelectorAll('div[contenteditable="true"].msg-form__contenteditable, div.msg-form__contenteditable[contenteditable="true"]');
    bodies.forEach((el) => ensureButton(el, "linkedin"));
  }

  function ensureButton(targetEl, platform) {
    // Check if this specific element already has a button
    if (targetEl.dataset.srwAttached === "1") return;
    targetEl.dataset.srwAttached = "1";

    const btn = document.createElement("button");
    btn.className = "srw-smart-reply-btn";
    btn.textContent = "✦ Smart Reply";
    btn.dataset.platform = platform;
    
    // For LinkedIn, position relative to the compose box; for Gmail, keep fixed
    const isLinkedIn = platform === "linkedin";
    Object.assign(btn.style, {
      position: isLinkedIn ? "absolute" : "fixed",
      right: isLinkedIn ? "10px" : "32px",
      bottom: isLinkedIn ? "10px" : "120px",
      padding: "10px 16px",
      fontSize: "14px", border: "none", borderRadius: "10px",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      color: "#fff", fontWeight: "600", cursor: "pointer", zIndex: 999999,
      boxShadow: "0 4px 12px rgba(102, 126, 234, 0.4)",
      transition: "all 0.2s"
    });
    btn.onmouseenter = () => { btn.style.transform = "translateY(-2px)"; btn.style.boxShadow = "0 6px 16px rgba(102, 126, 234, 0.5)"; };
    btn.onmouseleave = () => { btn.style.transform = "translateY(0)"; btn.style.boxShadow = "0 4px 12px rgba(102, 126, 234, 0.4)"; };
    
    btn.addEventListener("click", (e) => {
      try {
        e.stopPropagation();
        e.preventDefault();
        // Extract context based on platform
        let text = "";
        if (platform === "gmail") {
          text = getContextFromComposer(targetEl);
        } else if (platform === "linkedin") {
          text = getLinkedInChatContext();
        } else {
          text = getCurrentContextText(platform);
        }
        openOverlay(text);
        // Show a brief notification that content was auto-read
        if (text) {
          setTimeout(() => {
            if (STATE.overlay) {
              const msg = platform === "linkedin" ? "✓ Chat content auto-loaded" : "✓ Email content auto-loaded";
              setStatus(STATE.overlay, msg);
              setTimeout(() => setStatus(STATE.overlay, ""), 2000);
            }
          }, 300);
        }
      } catch (err) {
        console.warn('SRW: click handler error', err);
      }
    });

    // For LinkedIn, append to compose area parent; for Gmail, append to body
    if (isLinkedIn) {
      // Find the message form container - try multiple possible parents
      let container = targetEl.closest('.msg-form__msg-content-container');
      if (!container) container = targetEl.closest('.msg-form__contenteditable-wrapper');
      if (!container) container = targetEl.closest('.msg-form__msg-content-container--scrollable');
      if (!container) container = targetEl.parentElement;
      
      if (container) {
        // Make container relative for absolute positioning
        if (getComputedStyle(container).position === 'static') {
          container.style.position = 'relative';
        }
        container.appendChild(btn);
      } else {
        document.body.appendChild(btn);
      }
    } else {
      document.body.appendChild(btn);
    }
    
    STATE.buttons.push(btn);
    
    // Remove button when compose box is closed
    const checkRemoval = setInterval(() => {
      if (!document.body.contains(targetEl)) {
        btn.remove();
        const idx = STATE.buttons.indexOf(btn);
        if (idx > -1) STATE.buttons.splice(idx, 1);
        clearInterval(checkRemoval);
      }
    }, 1000);
  }

  function getLinkedInChatContext() {
    console.log('SRW: Extracting LinkedIn chat context...');
    let text = "";
    let messages = [];
    
    // Try primary selector: LinkedIn message list items
    const messageItems = document.querySelectorAll('li.msg-s-message-list__event');
    console.log(`SRW: Found ${messageItems.length} message items`);
    
    if (messageItems.length > 0) {
      // Get last 5 messages for context
      const recentMessages = Array.from(messageItems).slice(-5);
      
      recentMessages.forEach((item, idx) => {
        // Try multiple selectors for message body
        let msgBody = item.querySelector('p.msg-s-event-listitem__body.t-14');
        if (!msgBody) msgBody = item.querySelector('p.msg-s-event-listitem__body');
        if (!msgBody) msgBody = item.querySelector('.msg-s-event-listitem__body');
        
        if (msgBody) {
          const msgText = msgBody.innerText.trim();
          console.log(`SRW: Message ${idx + 1}: "${msgText.substring(0, 50)}..."`);
          if (msgText && msgText.length > 0) {
            messages.push(msgText);
          }
        } else {
          console.log(`SRW: Message ${idx + 1}: No body found`);
        }
      });
    }
    
    // If no messages found, try alternative approaches
    if (messages.length === 0) {
      console.log('SRW: Primary selector failed, trying fallbacks...');
      
      const fallbackSelectors = [
        'p.msg-s-event-listitem__body',
        '.msg-s-event-listitem__body',
        'div.msg-s-event-listitem__message-bubble p',
        '.msg-s-message-list__event p[dir="ltr"]'
      ];
      
      for (const selector of fallbackSelectors) {
        const elements = document.querySelectorAll(selector);
        console.log(`SRW: Fallback "${selector}" found ${elements.length} elements`);
        
        if (elements.length > 0) {
          const recent = Array.from(elements).slice(-5);
          messages = recent.map(el => el.innerText.trim()).filter(t => t && t.length > 0);
          if (messages.length > 0) {
            console.log(`SRW: Got ${messages.length} messages from fallback`);
            break;
          }
        }
      }
    }
    
    if (messages.length > 0) {
      text = messages.join('\n\n');
      console.log(`SRW: Final context: ${text.length} chars, ${messages.length} messages`);
    } else {
      console.warn('SRW: Could not extract any LinkedIn messages');
    }
    
    return text;
  }

  function getCurrentContextText(platform) {
    let text = "";
    if (platform === "gmail") {
      // Try multiple selectors to get the email message content
      const selectors = [
        'div.a3s.aiL',  // Standard message body
        'div[data-message-id] div.a3s',  // Message with ID
        'div.ii.gt',  // Alternative Gmail selector
        'div[role="listitem"] div.a3s'  // Thread messages
      ];
      
      let messageBody = null;
      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          // Get the last message (most recent)
          messageBody = elements[elements.length - 1];
          break;
        }
      }
      
      if (messageBody) {
        text = messageBody.innerText.trim();
      }
      
      // Also check for subject
      const subj = document.querySelector('input[name="subjectbox"]');
      if (subj && subj.value) text = `Subject: ${subj.value}\n\n` + text;
      
      // Try to get the sender info
      const senderEl = document.querySelector('span.go[email], span[email]');
      if (senderEl && senderEl.getAttribute('email')) {
        const sender = senderEl.getAttribute('email');
        text = `From: ${sender}\n\n` + text;
      }
    }
    
    if (!text) {
      try { text = (globalThis.getSelection && globalThis.getSelection() && globalThis.getSelection().toString && globalThis.getSelection().toString().trim()) || ""; }
      catch(e) { text = ""; }
    }
    return text;
  }

  // Derive the message context specifically for the composer element the user is replying from.
  // This finds the nearest message element visually above the composer and returns its text.
  function getContextFromComposer(composerEl) {
    try {
      if (!composerEl) return getCurrentContextText('gmail');
      const compRect = composerEl.getBoundingClientRect();
      const candidates = Array.from(document.querySelectorAll('div.a3s.aiL, div[data-message-id] div.a3s, div.ii.gt'))
        .map(el => ({ el, rect: el.getBoundingClientRect() }))
        .filter(o => o.rect.width > 0 && o.rect.height > 0);
      if (candidates.length === 0) return getCurrentContextText('gmail');

      // Messages that are above the composer (their bottom <= composer top)
      let above = candidates.filter(o => (o.rect.bottom <= compRect.top + 2));
      if (above.length === 0) {
        // If none are strictly above, pick the nearest by vertical distance
        candidates.forEach(o => o.dist = Math.abs(o.rect.top - compRect.top));
        candidates.sort((a,b) => a.dist - b.dist);
        return candidates[0].el.innerText.trim();
      }
      // Choose the nearest message immediately above (largest bottom)
      above.sort((a,b) => b.rect.bottom - a.rect.bottom);
      const chosen = above[0].el;
      let text = chosen.innerText.trim();
      // include subject if available in the composer dialog or page
      const subj = document.querySelector('input[name="subjectbox"]');
      if (subj && subj.value) text = `Subject: ${subj.value}\n\n` + text;
      // include sender if detectable inside the message container
      const senderEl = chosen.querySelector('span[email]');
      if (senderEl && senderEl.getAttribute) {
        const s = senderEl.getAttribute('email');
        if (s) text = `From: ${s}\n\n` + text;
      }
      return text;
    } catch (e) {
      return getCurrentContextText('gmail');
    }
  }

    function extractSenderName(text) {
      if (!text) return "";
      // Look for a From: line
      const fromMatch = text.match(/From:\s*(.+)/i);
      if (fromMatch && fromMatch[1]) {
        let s = fromMatch[1].trim();
        // Handle "Name <email@example.com>"
        const angle = s.match(/^(.*)<([^>]+)>$/);
        if (angle) {
          const namePart = angle[1].trim();
          if (namePart) return namePart;
          return angle[2].split('@')[0];
        }
        // If it's an email address, return the local-part
        if (s.includes('@')) return s.split('@')[0];
        return s;
      }
      // Fallback: find any email in the text
      const emailMatch = text.match(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
      if (emailMatch) return emailMatch[1].split('@')[0];
      return "";
    }

  function openOverlay(initialText) {
    if (STATE.overlay) STATE.overlay.remove();
    const overlay = document.createElement("div");
    // compute logo URL safely (chrome.runtime may be unavailable if extension reloaded)
    let logoUrl = "";
    try { if (chrome && chrome.runtime && typeof chrome.runtime.getURL === 'function') logoUrl = chrome.runtime.getURL('logo.png'); } catch(e) { logoUrl = ""; }
    Object.assign(overlay.style, {
      position: "fixed", right: "24px", bottom: "24px", width: "440px",
      maxHeight: "75vh", overflow: "auto", background: "#fff",
      border: "none", borderRadius: "16px", boxShadow: "0 12px 48px rgba(0,0,0,0.2)",
      padding: "20px", zIndex: 2147483647, fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
    });
    overlay.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="${logoUrl}" alt="Smart Reply Writer logo" style="height:48px;width:48px;object-fit:contain;border-radius:6px;" />
          <div style="display:flex;flex-direction:column;">
            <span style="font-size:16px;font-weight:700;color:#1a1a1a;">Smart Reply Writer</span>
            <span style="font-size:12px;color:#666;margin-top:2px;">for Mail & Messaging</span>
          </div>
        </div>
        <button id="srw-close" title="Close" style="border:none;background:#f0f0f0;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer;color:#666;transition:all 0.2s;">×</button>
      </div>
      <label style="display:block;font-size:13px;margin:0 0 6px;font-weight:500;color:#444;">Context</label>
      <textarea id="srw-context" style="width:100%;height:100px;border:2px solid #e0e0e0;border-radius:10px;padding:10px;font-size:13px;line-height:1.5;resize:vertical;box-sizing:border-box;transition:border-color 0.2s;" placeholder="Message content will appear here...">${initialText || ""}</textarea>
      <label style="display:block;font-size:13px;margin:8px 0 6px;font-weight:500;color:#444;">Your notes (optional)</label>
      <textarea id="srw-usernotes" style="width:100%;height:64px;border:1px dashed #e0e0e0;border-radius:8px;padding:8px;font-size:13px;line-height:1.4;resize:vertical;box-sizing:border-box;" placeholder="Add anything you want included in the reply (e.g., confirm availability, mention attachments, preferred dates)"></textarea>
      <div style="display:flex;gap:12px;margin:12px 0;">
        <label style="font-size:13px;font-weight:500;color:#444;display:flex;flex-direction:column;gap:6px;">Tone
          <select id="srw-tone" style="padding:8px 12px;border:1px solid #ddd;border-radius:8px;background:white;font-size:13px;cursor:pointer;">
            <option>Formal</option>
            <option>Friendly</option>
            <option>Concise</option>
            <option>Enthusiastic</option>
            <option>Assertive</option>
          </select>
        </label>
        <label style="font-size:13px;font-weight:500;color:#444;display:flex;flex-direction:column;gap:6px;">Length
          <select id="srw-length" style="padding:8px 12px;border:1px solid #ddd;border-radius:8px;background:white;font-size:13px;cursor:pointer;">
            <option value="short" selected>Short</option>
            <option value="medium">Medium</option>
            <option value="long">Long</option>
          </select>
        </label>
      </div>
      <button id="srw-generate" style="padding:12px 16px;border:none;border-radius:10px;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);color:#fff;cursor:pointer;font-weight:600;font-size:14px;width:100%;transition:all 0.2s;">Generate 3 Replies</button>
      <div id="srw-status" style="font-size:12px;color:#666;margin-top:10px;text-align:center;font-style:italic;"></div>
      <div id="srw-results" style="margin-top:16px;display:grid;gap:12px;"></div>
    `;
    const closeBtn = overlay.querySelector("#srw-close");
    const genBtn = overlay.querySelector("#srw-generate");
    closeBtn.onmouseenter = () => { closeBtn.style.background = "#e0e0e0"; };
    closeBtn.onmouseleave = () => { closeBtn.style.background = "#f0f0f0"; };
    genBtn.onmouseenter = () => { genBtn.style.transform = "translateY(-2px)"; genBtn.style.boxShadow = "0 4px 12px rgba(102, 126, 234, 0.4)"; };
    genBtn.onmouseleave = () => { genBtn.style.transform = "translateY(0)"; genBtn.style.boxShadow = "none"; };
    closeBtn.onclick = () => overlay.remove();
    genBtn.onclick = () => {
      const text = overlay.querySelector("#srw-context").value.trim();
      const tone = overlay.querySelector("#srw-tone").value;
      const length = overlay.querySelector("#srw-length").value;
      const userNotes = overlay.querySelector("#srw-usernotes").value.trim();
      STATE.tone = tone; STATE.length = length;
      // detect sender name from the provided context so we can pass it to the background
      try { overlay.dataset.senderName = extractSenderName(initialText || "") || ""; } catch(e) { overlay.dataset.senderName = ""; }
      const senderName = overlay.dataset.senderName || "";
      try {
        generate(text, tone, length, overlay, senderName, userNotes);
      } catch (err) {
        console.warn('SRW: generate/sendMessage error', err);
        setStatus(overlay, 'Extension unavailable — please reload the extension and try again.');
      }
    };
    document.body.appendChild(overlay);
    STATE.overlay = overlay;
  }

  function setStatus(overlay, msg) {
    const el = overlay.querySelector("#srw-status");
    if (el) el.textContent = msg || "";
  }

  function renderReplies(overlay, replies) {
    const results = overlay.querySelector("#srw-results");
    results.innerHTML = "";
    (replies||[]).forEach((rep, idx) => {
      const card = document.createElement("div");
      Object.assign(card.style, { border:"2px solid #e8e8e8", borderRadius:"10px", padding:"12px", background:"#f9f9f9", transition:"all 0.2s" });
      card.onmouseenter = () => { card.style.borderColor = "#667eea"; card.style.background = "#f5f7ff"; card.style.transform = "translateY(-2px)"; card.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)"; };
      card.onmouseleave = () => { card.style.borderColor = "#e8e8e8"; card.style.background = "#f9f9f9"; card.style.transform = "translateY(0)"; card.style.boxShadow = "none"; };
      card.innerHTML = `
        <div style="font-size:12px;color:#667eea;margin-bottom:8px;font-weight:600;">Option ${idx+1}</div>
        <div style="white-space:pre-wrap;font-size:14px;line-height:1.5;color:#333;">${rep}</div>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button class="srw-insert" style="padding:8px 14px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;font-size:13px;font-weight:500;transition:all 0.2s;">Insert</button>
          <button class="srw-copy" style="padding:8px 14px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;font-size:13px;font-weight:500;transition:all 0.2s;">Copy</button>
        </div>
      `;
      const insertBtn = card.querySelector(".srw-insert");
      const copyBtn = card.querySelector(".srw-copy");
      insertBtn.onmouseenter = () => { insertBtn.style.background = "#667eea"; insertBtn.style.color = "white"; insertBtn.style.borderColor = "#667eea"; };
      insertBtn.onmouseleave = () => { insertBtn.style.background = "#fff"; insertBtn.style.color = "black"; insertBtn.style.borderColor = "#ddd"; };
      copyBtn.onmouseenter = () => { copyBtn.style.background = "#667eea"; copyBtn.style.color = "white"; copyBtn.style.borderColor = "#667eea"; };
      copyBtn.onmouseleave = () => { copyBtn.style.background = "#fff"; copyBtn.style.color = "black"; copyBtn.style.borderColor = "#ddd"; };
      insertBtn.onclick = () => insertIntoActiveComposer(rep);
      copyBtn.onclick = async () => {
        try { await navigator.clipboard.writeText(rep); setStatus(overlay, "✓ Copied to clipboard!"); setTimeout(()=>setStatus(overlay,""),1200); }
        catch(e){ setStatus(overlay, "Copy failed: " + e.message); }
      };
      results.appendChild(card);
    });
  }

  function insertIntoActiveComposer(text) {
    // Try multiple selectors for Gmail compose box
    const selectors = [
      'div[aria-label="Message body"][contenteditable="true"]',
      'div[contenteditable="true"][aria-label="Message Body"]',
      'div[role="textbox"][contenteditable="true"]',
      'div[contenteditable="true"].editable',
      'div.Am.Al.editable',
      'div[contenteditable="true"].msg-form__contenteditable',
      'div.msg-form__contenteditable[contenteditable="true"]'
    ];
    
    let box = null;
    for (const selector of selectors) {
      box = document.querySelector(selector);
      if (box) break;
    }
    
    if (box) {
      box.focus();
      // Clear existing content
      box.innerHTML = '';
      // Insert new text
      const textNode = document.createTextNode(text);
      box.appendChild(textNode);
      // Trigger input event so Gmail detects the change
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.dispatchEvent(new Event('change', { bubbles: true }));
      // Close the overlay after inserting
      if (STATE.overlay) STATE.overlay.remove();
    } else { 
      alert("Could not find an active compose box to insert text. Please click in the reply area first."); 
    }
  }

  function generate(text, tone, length, overlay, senderName, userNotes) {
    if (!text) { setStatus(overlay, "Please provide some context."); return; }
    setStatus(overlay, "Generating…");
    // Use safeSendMessage to handle transient extension worker reloads
    safeSendMessage({ type: "SRW_GENERATE_FROM_POPUP", payload: { message: text, tone, length, senderName, userNotes } }, { attempts: 6, delay: 600 })
      .then((res) => {
        if (!res || !res.ok) { setStatus(overlay, res && res.error ? res.error : "Unknown error."); return; }
        renderReplies(overlay, res.replies || []);
        setStatus(overlay, "");
      })
      .catch((err) => {
        console.warn('SRW: safeSendMessage failed', err);
        const msg = (err && err.message && err.message.includes('Extension context invalidated'))
          ? '⚠️ Extension was reloaded. Please refresh this page (F5) and try again.'
          : ('Error: ' + (err && err.message ? err.message : 'unknown'));
        setStatus(overlay, msg);
      });
  }

  // Helper: robust sendMessage wrapper that retries if the extension context is transiently unavailable
  function safeSendMessage(message, opts = { attempts: 3, delay: 400 }) {
    const attempts = (opts && opts.attempts) || 3;
    const delay = (opts && opts.delay) || 400;
    let tries = 0;
    return new Promise((resolve, reject) => {
      function attempt() {
        tries++;
        try {
          // Use callback-style to observe chrome.runtime.lastError
          chrome.runtime.sendMessage(message, (res) => {
            const last = chrome.runtime.lastError;
            if (last) {
              // If context invalidated or transient, retry
              const msg = last.message || '';
              if (tries < attempts) {
                setTimeout(attempt, delay);
                return;
              }
              reject(new Error(msg));
            } else {
              resolve(res);
            }
          });
        } catch (e) {
          // thrown synchronously when extension context invalidated (rare)
          if (tries < attempts) {
            setTimeout(attempt, delay);
            return;
          }
          reject(e instanceof Error ? e : new Error(String(e)));
        }
      }
      attempt();
    });
  }

  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      try {
        if (msg.type === "SRW_REQUEST_CONTEXT") {
          let selText = "";
          try {
            const sel = globalThis.getSelection && globalThis.getSelection();
            if (sel && typeof sel.toString === 'function') selText = sel.toString().trim();
          } catch (e) { selText = ""; }
          sendResponse({ text: selText || "", tone: STATE.tone, length: STATE.length });
        } else if (msg.type === "SRW_REPLIES") {
          if (!STATE.overlay) openOverlay("");
          renderReplies(STATE.overlay, msg.replies || []);
        } else if (msg.type === "SRW_ERROR") {
          if (STATE.overlay) {
            const el = STATE.overlay.querySelector("#srw-status"); if (el) el.textContent = msg.error || "Error";
          } else { alert(msg.error || "Error"); }
        }
      } catch (err) {
        console.warn('SRW: onMessage handler error', err);
      }
    });
  } catch (err) {
    console.warn('SRW: chrome.runtime.onMessage registration failed', err);
  }
})();
