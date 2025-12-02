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
      ocr_combined,           // <-- FIXED (was combined_text)
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    } = analysisResult;

    return {
      combined_text: ocr_combined,   // <-- FIXED
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
    };
  }, [analysisResult]);

  // ======= Prevent duplicate summaries =======
  useEffect(() => {
    if (!analysisResult) return;

    const {
      llm_interpretation,
      llm_suggested_title,
      llm_ibcs_check,
      ocr_combined,                    // <-- FIXED
    } = analysisResult;

    const summaryParts = [];
    if (llm_interpretation) summaryParts.push(llm_interpretation);
    if (llm_ibcs_check?.summary)
      summaryParts.push(`IBCS: ${llm_ibcs_check.summary}`);
    if (llm_suggested_title)
      summaryParts.push(`Suggested title: "${llm_suggested_title}"`);

    const text =
      summaryParts.join("\n\n") ||
      `I analyzed the chart but don't have a detailed summary. Combined text: ${
        ocr_combined || "(none)"         // <-- FIXED
      }`;

    setMessages((prev) => {
      const lastBot = [...prev].reverse().find((m) => m.sender === "bot");

      if (lastBot && lastBot.text === text) return prev;

      return [...prev, { sender: "bot", text }];
    });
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
        `IBCS check for "${titleText}":\nWhat: ${
          rule.what ? "✅" : "❌"
        }, When: ${rule.when ? "✅" : "❌"}, Who/Where: ${
          rule.who_where ? "✅" : "❌"
        }\n${rule.summary || "No additional comments."}`
      );
    } catch (err) {
      console.error("Chat rule-check failed", err);
      appendMessage("bot", "Sorry, I couldn't check that title.");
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

    // Standard chat call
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
      const answer = (res && res.answer) || "(no answer)";
      appendMessage("bot", answer);
    } catch (err) {
      console.error("Chat error", err);
      appendMessage(
        "bot",
        "Sorry, I couldn't answer that. Try asking about the dashboard title or IBCS rules."
      );
    } finally {
      setChatting(false);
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
        <button onClick={handleSend} disabled={checking || chatting}>
          {checking ? "Checking..." : chatting ? "Thinking..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;