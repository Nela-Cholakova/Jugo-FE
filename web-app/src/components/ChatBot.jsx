import React, { useEffect, useMemo, useState } from "react";
import "./css/ChatBot.css";
import { ruleCheckTitle } from "../api/analyze";
import { chatAsk } from "../api/chat";

const ChatBot = ({ analysisResult }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [chatting, setChatting] = useState(false);

  // Track which analysis result was already summarized
  const [lastAnalysisHash, setLastAnalysisHash] = useState(null);

  // === Append bot message only if not duplicate ===
  const appendUniqueBotMessage = (text) => {
    setMessages((prev) => {
      if (prev.some((m) => m.sender === "bot" && m.text === text)) {
        return prev; // prevent duplicates
      }
      return [...prev, { sender: "bot", text }];
    });
  };

  const appendUserMessage = (text) => {
    setMessages((prev) => [...prev, { sender: "user", text }]);
  };

  // Build context for backend chat from analysis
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

  // === Add analysis summary ONLY ONCE per analysis ===
  useEffect(() => {
    if (!analysisResult) return;

    // Create a stable hash for this analysis
    const analysisHash = JSON.stringify(analysisResult).length;

    // If we've already added the summary for this analysis → skip
    if (lastAnalysisHash === analysisHash) return;

    setLastAnalysisHash(analysisHash);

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
      `I analyzed the chart but don't have a detailed summary. Combined text: ${
        combined_text || "(none)"
      }`;

    appendUniqueBotMessage(text);
  }, [analysisResult, lastAnalysisHash]);


  // === Detect "check this title: ..." intent ===
  const maybeExtractTitleAndCheck = async (raw) => {
    const match = raw.match(/check this title\s*:(.*)/i);
    if (!match || !match[1]) return false;

    const titleText = match[1].trim();
    if (!titleText) return false;

    setChecking(true);
    try {
      const res = await ruleCheckTitle({ title_text: titleText });
      const rule = res.llm_ibcs_check || res.rule_checker || res;
      appendUniqueBotMessage(
        `IBCS check for "${titleText}":\nWhat: ${
          rule.what ? "✅" : "❌"
        }, When: ${rule.when ? "✅" : "❌"}, Who/Where: ${
          rule.who_where ? "✅" : "❌"
        }\n${rule.summary || "No additional comments."}`
      );
    } catch (err) {
      console.error("Chat rule-check failed", err);
      appendUniqueBotMessage(
        "Sorry, I couldn't check that title against the rules."
      );
    } finally {
      setChecking(false);
    }

    return true;
  };

  // === Send message ===
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    appendUserMessage(trimmed);
    setInput("");

    // Try special command first
    const handled = await maybeExtractTitleAndCheck(trimmed);
    if (handled) return;

    // Otherwise ask LLM
    setChatting(true);
    try {
      const serverMessages = messages
        .concat([{ sender: "user", text: trimmed }])
        .map((m) => ({
          role: m.sender === "bot" ? "assistant" : "user",
          content: m.text,
        }));

      const res = await chatAsk(serverMessages, chatContext || {});
      const answer = (res && res.answer) || "(no answer)";
      appendUniqueBotMessage(answer);
    } catch (err) {
      console.error("Chat error", err);
      appendUniqueBotMessage(
        "Sorry, I couldn't answer that. Please ask about the dashboard title or provide What/When/Who-Where details."
      );
    } finally {
      setChatting(false);
    }
  };

  // === Enter-to-send ===
  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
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
        <button onClick={handleSend} disabled={checking || chatting}>
          {checking ? "Checking..." : chatting ? "Thinking..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;