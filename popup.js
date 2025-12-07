
function setStatus(msg){ document.getElementById("status").textContent = msg || ""; }
function render(replies){
  const box = document.getElementById("results");
  box.innerHTML = "";
  (replies||[]).forEach((r, i) => {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = `<div style="font-size:12px;color:#666;margin-bottom:6px;">Option ${i+1}</div><div>${r.replace(/\n/g,'<br>')}</div>`;
    const actions = document.createElement("div");
    actions.className = "actions";
    const copyBtn = document.createElement("button"); copyBtn.className = "small"; copyBtn.textContent = "Copy";
    copyBtn.onclick = async () => { await navigator.clipboard.writeText(r); setStatus("Copied to clipboard."); setTimeout(()=>setStatus(""),1200); };
    actions.appendChild(copyBtn);
    div.appendChild(actions);
    box.appendChild(div);
  });
}
document.getElementById("generate").addEventListener("click", () => {
  const message = document.getElementById("message").value.trim();
  const tone = document.getElementById("tone").value;
  const length = document.getElementById("length").value;
  if(!message){ setStatus("Please paste a message to reply to."); return; }
  setStatus("Generating…");
  chrome.runtime.sendMessage({ type: "SRW_GENERATE_FROM_POPUP", payload: { message, tone, length } }, (res) => {
    if(!res || !res.ok){ setStatus(res && res.error ? res.error : "Unknown error."); return; }
    render(res.replies);
    setStatus("");
  });
});

// On popup open, try to auto-request context from the active tab (fills message textarea)
document.addEventListener('DOMContentLoaded', () => {
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || !tabs[0]) return;
      try {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'SRW_REQUEST_CONTEXT' }, (res) => {
          if (res && res.text) {
            const el = document.getElementById('message');
            if (el && !el.value) el.value = res.text;
          }
        });
      } catch (e) { /* no content script in tab or other error */ }
    });
  } catch (e) { /* ignore */ }
});
