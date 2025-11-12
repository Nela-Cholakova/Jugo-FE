import React, { useState } from "react";
import TitleSuggestion from "./TitleSuggestion";
import ChatBot from "./ChatBot";
import "./css/TabsSection.css";

const TabsSection = ({ uploadedImage, analysisResult, loading }) => {
  const [activeTab, setActiveTab] = useState("title");

  return (
    <div className="tabs-section">
      {/* === TAB BUTTONS === */}
      <div className="tabs-header">
        <button
          className={activeTab === "title" ? "active" : ""}
          onClick={() => setActiveTab("title")}
        >
          Title Suggestion
        </button>
        <button
          className={activeTab === "chat" ? "active" : ""}
          onClick={() => setActiveTab("chat")}
        >
          Chat Bot
        </button>
      </div>

      {/* === TAB CONTENT === */}
      <div className="tabs-content">
        {activeTab === "title" ? (
          <TitleSuggestion
            analysisResult={analysisResult}
            uploadedImage={uploadedImage}
            loading={loading} // 👈 pass loading state
          />
        ) : (
          <ChatBot />
        )}
      </div>
    </div>
  );
};

export default TabsSection;
