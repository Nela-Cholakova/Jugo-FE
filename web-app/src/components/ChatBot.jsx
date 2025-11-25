import React, { useEffect, useMemo, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

const ChatBot = ({ analysisResult }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [chatting, setChatting] = useState(false);

  // Build context for backend chat from latest analysis
  const chatContext = useMemo(() => {
    if (!analysisResult) return null;
    const {
      combined_text,
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    } = analysisResult;
    return {
      combined_text,
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    };
  }, [analysisResult]);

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
    if (handled) return;

    // Otherwise, query the backend LLM chat with context
    setChatting(true);
    try {
      // Convert current transcript into backend message shape
      const serverMessages = messages
        .concat([{ sender: "user", text: trimmed }])
        .map((m) => ({
          role: m.sender === "bot" ? "assistant" : "user",
          content: m.text,
        }));

      const res = await chatAsk(serverMessages, chatContext || {});
      const answer = (res && res.answer) || "(no answer)";
      appendMessage("bot", answer);
    } catch (err) {
      console.error("Chat error", err);
      appendMessage(
        "bot",
        "Sorry, I couldn't answer that. Please ask about the dashboard title or provide What/When/Who-Where details."
      );
    } finally {
      setChatting(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // prevents accidental newline
      handleSend();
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
          onKeyDown={handleKeyDown}
          placeholder="Ask something..."
        />
        <button onClick={handleSend} disabled={checking}>
          {checking ? "Checking..." : chatting ? "Thinking..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
