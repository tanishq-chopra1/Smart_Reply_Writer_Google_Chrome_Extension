
document.getElementById("save").addEventListener("click", () => {
  const key = document.getElementById("apiKey").value.trim();
  if(!key){ document.getElementById("status").textContent = "Please enter a key."; return; }
  chrome.storage.sync.set({ gemini_api_key: key }, () => {
    document.getElementById("status").textContent = "Saved.";
    setTimeout(()=>{ document.getElementById("status").textContent = ""; }, 1200);
  });
});

// Load existing key on page load
chrome.storage.sync.get(["gemini_api_key"], (res) => {
  if (res.gemini_api_key) {
    document.getElementById("apiKey").value = res.gemini_api_key;
  }
});
