// Match the structure used in chat.js and analyze.js
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

/**
 * Analyze with streaming logs.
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
    throw new Error(`Streaming analyze failed: ${res.status}`);
  }

  if (!res.body) {
    throw new Error("ReadableStream not supported in this browser.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");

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

      // Try to parse structured JSON events
      try {
        const obj = JSON.parse(dataStr);
        if (obj.type === "result") {
          finalResult = obj.payload;
          onLog("Received final result from server.");
        } else if (obj.type === "error") {
          onLog(`Error: ${obj.message}`);
        } else if (obj.type === "log") {
          // Strip emojis from backend messages
          const cleanMsg = (obj.message || dataStr).replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2300}-\u{23FF}]|[\u{2B50}]|[\u{2705}]|[\u{274C}]|[\u{1F4A1}]|[\u{1F4CA}]|[\u{1F50D}]|[\u{1F4DD}]/gu, '').trim();
          onLog(cleanMsg);
        } else {
          onLog(dataStr);
        }
      } catch {
        // Plain text log - strip emojis
        const cleanData = dataStr.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2300}-\u{23FF}]|[\u{2B50}]|[\u{2705}]|[\u{274C}]|[\u{1F4A1}]|[\u{1F4CA}]|[\u{1F50D}]|[\u{1F4DD}]/gu, '').trim();
        onLog(cleanData);
      }
    }
  }

  return finalResult;
}