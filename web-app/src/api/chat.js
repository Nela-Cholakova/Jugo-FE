const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function handleJsonResponse(response) {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Backend error ${response.status}: ${text || response.statusText}`
    );
  }
  return response.json();
}

/**
 * POST /chat/ask
 * @param {Array<{role: 'system'|'user'|'assistant', content: string}>} messages
 * @param {object} context
 */
export async function chatAsk(messages, context) {
  const res = await fetch(`${API_BASE_URL}/chat/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, context }),
  });
  return handleJsonResponse(res);
}
