import React, { useEffect, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";

const ChatBot = ({ analysisResult }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);

  // When a new analysis arrives, push a summary message
  useEffect(() => {
    if (!analysisResult) return;

    const {
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
      combined_text,
    } = analysisResult;

    const summaryParts = [];
    if (llm_interpretation) summaryParts.push(llm_interpretation);
    if (llm_ibcs_check?.summary)
      summaryParts.push(`IBCS: ${llm_ibcs_check.summary}`);
    if (llm_suggested_title)
      summaryParts.push(`Suggested title: "${llm_suggested_title}"`);

    const text =
      summaryParts.join("\n\n") ||
      `I analyzed the chart but don't have a detailed summary. Combined text: ${combined_text || "(none)"}`;

    setMessages((prev) => [
      ...prev,
      {
        sender: "bot",
        text,
      },
    ]);
  }, [analysisResult]);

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
      appendMessage(
        "bot",
        `IBCS check for "${titleText}":\nWhat: ${rule.what ? "✅" : "❌"}, When: ${
          rule.when ? "✅" : "❌"
        }, Who/Where: ${rule.who_where ? "✅" : "❌"}\n${
          rule.summary || "No additional comments."
        }`
      );
    } catch (err) {
      console.error("Chat rule-check failed", err);
      appendMessage(
        "bot",
        "Sorry, I couldn't check that title against the rules."
      );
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

    // Try to detect if the user wants a title check
    const handled = await maybeExtractTitleAndCheck(trimmed);
    if (!handled) {
      appendMessage(
        "bot",
        "I'm connected to the chart analysis. You can also say: `Check this title: ...` to run an IBCS check."
      );
    }
  };

  return (
    <div className="chat-bot">
      <div className="chat-window">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.sender}`}>
            {msg.text}
          </div>
        ))}
      </div>
      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask something..."
        />
        <button onClick={handleSend} disabled={checking}>
          {checking ? "Checking..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
