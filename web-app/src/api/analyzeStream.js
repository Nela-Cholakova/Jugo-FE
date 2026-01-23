// Match the structure used in chat.js and analyze.js
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

/**
 * Analyze with streaming logs.
 * 
 *
 * @param {File} file - The uploaded image file.
 * @param {(msg: string) => void} onLog - Callback for each log line from BE.
 * @returns {Promise<object|null>} - Resolves with final result payload or null if no result.
 */
export async function analyzeStream(file, onLog) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/analyze/stream`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Server error: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE events are separated by \n\n
    const events = buffer.split("\n\n");
    buffer = events.pop(); // keep the last partial chunk

    for (const evt of events) {
      if (!evt.trim()) continue;

      // Find the "data:" line
      const line = evt.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;

      const dataStr = line.slice(5).trim(); // remove "data: "

      // Debug: print every SSE message to the console
      console.log("[SSE]", dataStr);

      // Try to parse structured JSON events
      try {
        const obj = JSON.parse(dataStr);
        if (obj.type === "result") {
          finalResult = obj.payload;
          onLog("Received final result from server.");
        } else if (obj.type === "error") {
          onLog(`Error: ${obj.message}`);
        } else if (obj.type === "log") {
          // ✅ Keep emojis so TitleSuggestion can detect progress
          onLog(obj.message || dataStr);
        } else {
          onLog(dataStr);
        }
      } catch {
        // ✅ Keep emojis for plain text logs too
        onLog(dataStr);
      }
    }
  }

  return finalResult;
}