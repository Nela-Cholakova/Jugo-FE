import React, { useEffect, useMemo, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

const ChatBot = ({ analysisResult }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [chatting, setChatting] = useState(false);

  // Build context (MATCHES BACKEND FIELDS)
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

  // ======================================
  // FIRST MESSAGE → CONVERSATIONAL FORMAT
  // ======================================
  useEffect(() => {
    if (!analysisResult) return;

    // ❌ ERROR CASE
    if (analysisResult.error) {
      const msg =
        analysisResult.llm_interpretation ||
        analysisResult.error ||
        "I couldn't analyze this image. It doesn't appear to be a dashboard.";

      setMessages([{ sender: "bot", text: msg }]);
      return;
    }

    // ✅ SUCCESS — Build conversational message
    const {
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
      ocr_combined,
    } = analysisResult;

    // Format IBCS check as conversational bullet points
    const ibcsStatus = [];
    if (llm_ibcs_check) {
      const { what, when, who_where } = llm_ibcs_check;
      ibcsStatus.push(`✅ WHO/WHERE: ${who_where ? "Present" : "Missing"}`);
      ibcsStatus.push(`✅ WHAT: ${what ? "Present" : "Missing"}`);
      ibcsStatus.push(`✅ WHEN: ${when ? "Present" : "Missing"}`);
    }

    // Build the message
    const messageParts = [];
    
    // Main interpretation
    if (llm_interpretation) {
      messageParts.push(llm_interpretation);
    }

    // IBCS compliance summary (from LLM's conversational summary)
    if (llm_ibcs_check?.summary) {
      messageParts.push(`\n${llm_ibcs_check.summary}`);
    }

    // Suggested improvement (only if there are issues)
    const allComplete = llm_ibcs_check?.what && llm_ibcs_check?.when && llm_ibcs_check?.who_where;
    if (llm_suggested_title && !allComplete) {
      messageParts.push(`\n💡 Suggested improvement: "${llm_suggested_title}"`);
    } else if (llm_suggested_title && allComplete) {
      messageParts.push(`\n✨ Here's a polished version: "${llm_suggested_title}"`);
    }

    const text = messageParts.length > 0
      ? messageParts.join("\n")
      : `I analyzed the chart. The text I found was: "${ocr_combined || "(none)"}"`;

    setMessages([{ sender: "bot", text }]);
  }, [analysisResult]);

  // ======================================
  // SEND MESSAGE
  // ======================================
  const appendMessage = (sender, text) => {
    setMessages((prev) => [...prev, { sender, text }]);
  };

  const maybeExtractTitleAndCheck = async (raw) => {
    const match = raw.match(/check this title\s*:(.*)/i);
    if (!match || !match[1]) return false;
    const titleText = match[1].trim();
    if (!titleText) return false;

    setChecking(true);
    try {
      const res = await ruleCheckTitle({ title_text: titleText });
      const rule = res.llm_ibcs_check || res.rule_checker || res;

      // Format nicely
      const status = [];
      status.push(`WHO/WHERE: ${rule.who_where ? "✅" : "❌"}`);
      status.push(`WHAT: ${rule.what ? "✅" : "❌"}`);
      status.push(`WHEN: ${rule.when ? "✅" : "❌"}`);

      appendMessage(
        "bot",
        `IBCS analysis for "${titleText}":\n\n${status.join("\n")}\n\n${
          rule.summary || "No additional feedback."
        }`
      );
    } catch (err) {
      appendMessage("bot", "Sorry, I couldn't check that title. Please try again.");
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

    const handled = await maybeExtractTitleAndCheck(trimmed);
    if (handled) return;

    setChatting(true);
    try {
      const serverMessages = messages
        .filter((m) => m.sender === "user")
        .concat([{ sender: "user", text: trimmed }])
        .map((m) => ({
          role: "user",
          content: m.text,
        }));

      const res = await chatAsk(serverMessages, chatContext || {});
      appendMessage("bot", res?.answer || "I'm not sure how to respond to that.");
    } catch (err) {
      appendMessage(
        "bot",
        "Sorry, I encountered an error. Try asking about the dashboard title or IBCS compliance."
      );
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
            👋 Hi! Upload a dashboard image and I'll analyze its title for IBCS compliance.
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.sender}`}>
            {msg.text.split('\n').map((line, j) => (
              <React.Fragment key={j}>
                {line}
                {j < msg.text.split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>

      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me about the dashboard..."
          disabled={checking || chatting}
        />
        <button onClick={handleSend} disabled={checking || chatting || !input.trim()}>
          {checking ? "⏳" : chatting ? "💭" : "Send"}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;