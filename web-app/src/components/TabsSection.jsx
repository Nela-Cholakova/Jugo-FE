import React, { useEffect, useState } from "react";
import TitleSuggestion from "./TitleSuggestion";
import ChatBot from "./ChatBot";
import "./css/TabsSection.css";

const TabsSection = ({
  uploadedImage,
  analysisResult,
  loading,
  completing,
  logs,
  chatLocked,
}) => {
  const [activeTab, setActiveTab] = useState("title");

  // ✅ Redirect to "Analyzation" whenever a NEW upload starts (most reliable)
  useEffect(() => {
    if (loading) {
      setActiveTab("title");
    }
  }, [loading]);

  // ✅ Extra safety: if uploadedImage DOES change, also redirect
  useEffect(() => {
    if (uploadedImage) {
      setActiveTab("title");
    }
  }, [uploadedImage]);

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
          disabled={chatLocked}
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