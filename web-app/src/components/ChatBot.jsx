import React, { useEffect, useMemo, useRef, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

// In-memory cache so chat history survives tab switches/unmounts,
// but is cleared on full page refresh.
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

  // Auto-scroll to bottom when messages or typing indicator changes
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, chatting]);

  // Build chat context for LLM
  const chatContext = useMemo(() => {
    if (!analysisResult || analysisResult.error) return null;

    const {
      ocr_combined,
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    } = analysisResult;

    return {
      combined_text: ocr_combined,
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    };
  }, [analysisResult]);

  /* FIRST BOT MESSAGE */
  useEffect(() => {
    if (!analysisResult) return;

    // If we're looking at a different dashboard/image, reset the chat.
    // Otherwise (same signature), keep existing messages (tab switching/unmount).
    if (cachedChatSignature === signature && Array.isArray(cachedChatMessages)) {
      return;
    }

    if (analysisResult.error) {
      const initial = [
        {
          sender: "bot",
          text:
            analysisResult.llm_interpretation ||
            analysisResult.error ||
            "I couldn't analyze this image.",
        },
      ];
      setMessages(initial);
      return;
    }

    const {
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
      ocr_combined,
    } = analysisResult;

    const parts = [];
    if (llm_interpretation) parts.push(llm_interpretation);
    if (llm_ibcs_check?.summary) parts.push(llm_ibcs_check.summary);

    const complete =
      llm_ibcs_check?.what &&
      llm_ibcs_check?.when &&
      llm_ibcs_check?.who_where;

    if (llm_suggested_title) {
      parts.push(
        complete
          ? `✨ Here's a polished version: "${llm_suggested_title}"`
          : `💡 Suggested improvement: "${llm_suggested_title}"`
      );
    }

    const initial = [
      {
        sender: "bot",
        text:
          parts.length > 0
            ? parts.join("\n")
            : `Detected text: "${ocr_combined || "(none)"}"`,
      },
    ];

    setMessages(initial);
  }, [analysisResult]);

  // Keep cache in sync with current session state.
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
      const rule = res.llm_ibcs_check || res.rule_checker || res;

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

    appendMessage("user", trimmed);
    setInput("");

    if (await maybeExtractTitleAndCheck(trimmed)) return;

    setChatting(true);

    try {
      const previousUserMsgs = messages
        .filter((m) => m.sender === "user")
        .map((m) => ({ role: "user", content: m.text }));

      const newMsg = { role: "user", content: trimmed };

      const res = await chatAsk(
        [...previousUserMsgs, newMsg],
        chatContext || {}
      );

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

  return (
    <div className="chat-bot">
      <div className="chat-window">
        {messages.length === 0 && (
          <div className="chat-message bot">
            👋 Upload a dashboard and I'll analyze it.
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.sender}`}>
            {msg.text.split("\n").map((line, j) => (
              <React.Fragment key={j}>
                {line}
                {j < msg.text.split("\n").length - 1 && <br />}
              </React.Fragment>
            ))}
          </div>
        ))}

        {/* 🔥 BOT TYPING INDICATOR */}
        {chatting && (
          <div className="chat-message bot thinking">
            <span className="dot1"></span>
            <span className="dot2"></span>
            <span className="dot3"></span>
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
          placeholder={
            chatting ? "Bot is thinking..." : "Ask me about the dashboard..."
          }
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