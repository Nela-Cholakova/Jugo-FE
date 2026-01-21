import React, { useState } from "react";
import TitleSuggestion from "./TitleSuggestion";
import ChatBot from "./ChatBot";
import "./css/TabsSection.css";

const TabsSection = ({
  uploadedImage,
  analysisResult,
  loading,
  completing,
  logs,
  chatLocked, // ✅ NEW
}) => {
  const [activeTab, setActiveTab] = useState("title");

  return (
    <div className="tabs-section">
      <div className="tabs-header">
        <button
          className={activeTab === "title" ? "active" : ""}
          onClick={() => setActiveTab("title")}
        >
          Analyzation
        </button>

        <button
          className={activeTab === "chat" ? "active" : ""}
          disabled={chatLocked} // ✅ disable chatbot tab
          onClick={() => {
            if (chatLocked) return;
            setActiveTab("chat");
          }}
        >
          Chat Bot
        </button>
      </div>

      <div className="tabs-content">
        {activeTab === "title" && (
          <TitleSuggestion
            analysisResult={analysisResult}
            loading={loading}
            completing={completing}
            logs={logs}
          />
        )}

        {activeTab === "chat" && <ChatBot analysisResult={analysisResult} />}
      </div>
    </div>
  );
};

export default TabsSection;