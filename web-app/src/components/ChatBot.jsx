import React, { useEffect, useMemo, useRef, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

const ChatBot = ({ analysisResult }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [chatting, setChatting] = useState(false);

  /* 🔥 AUTO SCROLL REFERENCE */
  const chatEndRef = useRef(null);

  /* 🔥 FUNCTION TO SCROLL DOWN */
  const scrollToBottom = () => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  /* 🔥 AUTO-SCROLL WHENEVER MESSAGES UPDATE */
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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

  /* FIRST MESSAGE */
  useEffect(() => {
    if (!analysisResult) return;

    if (analysisResult.error) {
      const msg =
        analysisResult.llm_interpretation ||
        analysisResult.error ||
        "I couldn't analyze this image.";

      setMessages([{ sender: "bot", text: msg }]);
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

    const isComplete =
      llm_ibcs_check?.what &&
      llm_ibcs_check?.when &&
      llm_ibcs_check?.who_where;

    if (llm_suggested_title) {
      parts.push(
        isComplete
          ? `✨ Here's a polished version: "${llm_suggested_title}"`
          : `💡 Suggested improvement: "${llm_suggested_title}"`
      );
    }

    const text =
      parts.length > 0
        ? parts.join("\n")
        : `Detected text: "${ocr_combined || "(none)"}"`;

    setMessages([{ sender: "bot", text }]);
  }, [analysisResult]);

  const appendMessage = (sender, text) =>
    setMessages((prev) => [...prev, { sender, text }]);

  const maybeExtractTitleAndCheck = async (raw) => {
    const match = raw.match(/check this title\s*:(.*)/i);
    if (!match || !match[1]) return false;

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
    if (!trimmed) return;

    appendMessage("user", trimmed);
    setInput("");

    if (await maybeExtractTitleAndCheck(trimmed)) return;

    setChatting(true);

    try {
      const userMessages = messages
        .filter((m) => m.sender === "user")
        .concat([{ sender: "user", text: trimmed }])
        .map((m) => ({ role: "user", content: m.text }));

      const res = await chatAsk(userMessages, chatContext || {});
      appendMessage("bot", res?.answer || "I’m not sure how to respond.");
    } catch {
      appendMessage("bot", "Error processing your request.");
    } finally {
      setChatting(false);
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

        {/* 🔥 AUTO-SCROLL ANCHOR */}
        <div ref={chatEndRef} />
      </div>

      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Ask me about the dashboard..."
          disabled={checking || chatting}
        />

        <button
          onClick={handleSend}
          disabled={!input.trim() || checking || chatting}
        >
          {checking ? "⏳" : chatting ? "Thinking..." : "Send"}
        </button>

      </div>
    </div>
  );
};

export default ChatBot;