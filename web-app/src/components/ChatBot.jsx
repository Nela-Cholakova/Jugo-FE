import React, { useEffect, useMemo, useRef, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

let cachedChatSignature = "";
let cachedChatMessages = null;

const getAnalysisSignature = (analysisResult) => {
  if (!analysisResult) return "";

  if (analysisResult.error) {
    const msg =
      analysisResult.llm_interpretation ||
      analysisResult.error ||
      "I couldn't analyze this image.";
    return `err:${String(msg).slice(0, 200)}`;
  }

  const txt = analysisResult.ocr_combined || analysisResult.raw || "";
  return `ok:${String(txt).slice(0, 200)}`;
};

const getInitialErrorMessage = (analysisResult) =>
  analysisResult?.interpretation ||
  analysisResult?.error ||
  "The analyzer failed to process the image. Please try again or ensure the image is valid.";

const uniqueParts = (arr) => {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const t = String(item ?? "").trim();
    if (!t) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(item);
  }
  return out;
};

const ChatBot = ({ analysisResult }) => {
  const signature = getAnalysisSignature(analysisResult);

  const [messages, setMessages] = useState(() => {
    if (cachedChatMessages && cachedChatSignature === signature) {
      return cachedChatMessages;
    }
    return [];
  });

  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [chatting, setChatting] = useState(false);

  const chatEndRef = useRef(null);
  const didInitRef = useRef("");
  const lastSignatureRef = useRef(signature);

  useEffect(() => {
    if (lastSignatureRef.current !== signature) {
      setMessages([]);
      didInitRef.current = "";
      cachedChatSignature = "";
      cachedChatMessages = null;
      lastSignatureRef.current = signature;
    }
  }, [signature]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, chatting]);

  const chatContext = useMemo(() => {
    if (!analysisResult || analysisResult.error) return null;

    const { ocr_combined, interpretation, suggested_title, ibcs_check } =
      analysisResult;

    return {
      combined_text: ocr_combined,
      interpretation,
      suggested_title,
      ibcs_check,
    };
  }, [analysisResult]);

  useEffect(() => {
    if (!analysisResult) return;

    if (didInitRef.current === signature) return;

    if (messages.length > 0) {
      didInitRef.current = signature;
      return;
    }

    if (cachedChatSignature === signature && Array.isArray(cachedChatMessages)) {
      didInitRef.current = signature;
      return;
    }

    const introHeader = "👋 Hello, I'm AIve! I’m your dashboard assistant.";
    const introSub = "Here’s what I found so far:";

    if (analysisResult.error) {
      const combined = [
        introHeader,
        introSub,
        "",
        getInitialErrorMessage(analysisResult),
      ].join("\n");

      setMessages([{ sender: "bot", text: combined }]);
      didInitRef.current = signature;
      return;
    }

    const { interpretation, suggested_title, ibcs_check, ocr_combined } =
      analysisResult;

    const parts = [introHeader, introSub, ""];

    if (interpretation) parts.push(interpretation);
    if (ibcs_check?.summary) parts.push(ibcs_check.summary);

    const complete =
      ibcs_check?.what && ibcs_check?.when && ibcs_check?.who_where;

    if (suggested_title) {
      parts.push(
        complete
          ? `\n✨ Here's a polished version:\n"${suggested_title}"`
          : `\n💡 Suggested improvement:\n"${suggested_title}"`
      );
    }

    if (!interpretation && !ibcs_check?.summary && !suggested_title) {
      parts.push(`Detected text: "${ocr_combined || "(none)"}"`);
    }

    const finalText = uniqueParts(parts).join("\n");
    setMessages([{ sender: "bot", text: finalText }]);
    didInitRef.current = signature;
  }, [analysisResult, signature, messages.length]);

  useEffect(() => {
    cachedChatSignature = signature;
    cachedChatMessages = messages;
  }, [messages, signature]);

  const appendMessage = (sender, text) =>
    setMessages((prev) => [...prev, { sender, text }]);

  const maybeExtractTitleAndCheck = async (raw) => {
    const match = raw.match(/check this title\s*:(.*)/i);
    if (!match) return false;

    const title = match[1].trim();
    if (!title) return false;

    setChecking(true);

    try {
      const res = await ruleCheckTitle({ title_text: title });
      const rule = res.ibcs_check || res.rule_checker || res;

      appendMessage(
        "bot",
        `IBCS analysis for "${title}":\n
WHO/WHERE: ${rule.who_where ? "✅" : "❌"}
WHAT: ${rule.what ? "✅" : "❌"}
WHEN: ${rule.when ? "✅" : "❌"}

${rule.summary || ""}`
      );
    } catch {
      appendMessage("bot", "Couldn't check the title.");
    } finally {
      setChecking(false);
    }

    return true;
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || chatting || checking) return;

    const history = messages.map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    }));

    appendMessage("user", trimmed);
    setInput("");

    if (await maybeExtractTitleAndCheck(trimmed)) return;

    if (!analysisResult || analysisResult.error || !chatContext) {
      appendMessage("bot", getInitialErrorMessage(analysisResult));
      return;
    }

    setChatting(true);

    try {
      const newMsg = { role: "user", content: trimmed };
      const res = await chatAsk([...history, newMsg], chatContext);
      appendMessage("bot", res?.answer || "I’m not sure how to respond.");
    } catch {
      appendMessage("bot", "Error processing your request.");
    } finally {
      setChatting(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const placeholderText = analysisResult?.error
    ? "Upload a valid dashboard to chat..."
    : chatting
    ? "Bot is thinking..."
    : "Ask me about the dashboard...";

  return (
    <div className="chat-bot">
      <div className="chat-window">
        {messages.length === 0 && (
          <div className="chat-row bot">
            <div className="avatar bot-avatar" aria-hidden="true">
              🤖
            </div>
            <div className="bubble-wrap">
              <div className="name-tag">AIve</div>
              <div className="chat-message bot">
                👋 Upload a dashboard and I'll analyze it.
              </div>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`chat-row ${msg.sender}`}>
            {msg.sender === "bot" && (
              <div className="avatar bot-avatar" aria-hidden="true">
                🤖
              </div>
            )}

            <div className="bubble-wrap">
              {msg.sender === "bot" && <div className="name-tag">AIve</div>}

              <div className={`chat-message ${msg.sender}`}>
                {msg.text.split("\n").map((line, j) => (
                  <React.Fragment key={j}>
                    {line}
                    {j < msg.text.split("\n").length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {msg.sender === "user" && (
              <div className="avatar user-avatar" aria-hidden="true">
                🧑
              </div>
            )}
          </div>
        ))}

        {chatting && (
          <div className="chat-row bot">
            <div className="avatar bot-avatar" aria-hidden="true">
              🤖
            </div>
            <div className="bubble-wrap">
              <div className="name-tag">AIve</div>
              <div className="chat-message bot thinking">
                <span className="dot1"></span>
                <span className="dot2"></span>
                <span className="dot3"></span>
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <div className="chat-input">
        <input
          value={input}
          disabled={chatting || checking}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={placeholderText}
        />

        <button
          onClick={handleSend}
          disabled={!input.trim() || chatting || checking}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatBot;