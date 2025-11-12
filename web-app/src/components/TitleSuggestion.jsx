import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading }) => {
  if (loading) {
    return <p className="loading-text">🔍 Analyzing image…</p>;
  }

  if (!analysisResult) {
    return <p>Upload an image to get started.</p>;
  }

  if (analysisResult.error) {
    return <p className="error">❌ {analysisResult.error}</p>;
  }

  const texts = analysisResult.ocr_text || [];
  const combined = analysisResult.combined_text || "";

  return (
    <div className="title-suggestion">
      <h3>What I found:</h3>
      <p className="combined-text">
        {combined ? combined : "—"}
      </p>

      {texts.length > 1 && (
        <>
          <h4>Detected lines:</h4>
          <ul>
            {texts.map((text, idx) => (
              <li key={idx}>{text}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default TitleSuggestion;
