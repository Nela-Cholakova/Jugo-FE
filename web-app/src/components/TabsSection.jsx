import React, { useState } from "react";
import TitleSuggestion from "./TitleSuggestion";
import ChatBot from "./ChatBot";
import "./css/TabsSection.css";

const TabsSection = ({
  uploadedImage,
  analysisResult,
  loading,
  logs,
  firstBotMessage,
  setFirstBotMessage,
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
          onClick={() => setActiveTab("chat")}
        >
          Chat Bot
        </button>
      </div>

      <div className="tabs-content">
        {activeTab === "title" && (
          <TitleSuggestion
            analysisResult={analysisResult?.error ? { error: analysisResult.error, disclaimer: firstBotMessage } : analysisResult}
            loading={loading}
            logs={logs}
            disclaimer={firstBotMessage}
          />
        )}


        {activeTab === "chat" && (
          <ChatBot
            analysisResult={analysisResult}
            onFirstBotMessage={setFirstBotMessage}
          />
        )}
      </div>

    </div>
  );
};

export default TabsSection;
