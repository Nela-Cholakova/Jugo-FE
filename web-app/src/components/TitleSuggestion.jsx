import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading, logs, disclaimer }) => {

  // Add debug logging
  console.log("TitleSuggestion render:", { analysisResult, disclaimer });

  // ============================================
  // LOADING
  // ============================================
  if (loading) {
    return (
      <div className="title-suggestion">
        <p className="loading-text">🔄 Analyzing...</p>

        <div className="live-logs">
          {logs.map((line, i) => (
            <div key={i} className="log-line">
              {line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================
  // NO ANALYSIS YET
  // ============================================
  if (!analysisResult) {
    return (
      <div className="title-suggestion">
        <p>Upload a dashboard to get started.</p>
      </div>
    );
  }

  // ============================================
  // UNIVERSAL ERROR HANDLER (ENHANCED)
  // This CATCHES ANY error-like text from backend.
  // ============================================
  const extractedError =
    analysisResult?.error ||
    analysisResult?.disclaimer ||
    analysisResult?.interpretation ||
    disclaimer;

  console.log("Extracted error:", extractedError);

  if (extractedError && typeof extractedError === 'string') {
    return (
      <div className="title-suggestion">
        <p className="error">{extractedError}</p>
      </div>
    );
  }

  // If error exists but is not a string (e.g., true), show generic message
  if (extractedError) {
    return (
      <div className="title-suggestion">
        <p className="error">
          {analysisResult?.disclaimer || 
           "This image could not be analyzed. Please upload a dashboard image with text."}
        </p>
      </div>
    );
  }

  // ============================================
  // SUCCESS PATH (ONLY if NO ERROR EXISTS)
  // ============================================
  const suggested = analysisResult.llm_suggested_title || "";
  const ibcs = analysisResult.llm_ibcs_check || {
    what: false,
    when: false,
    who_where: false,
    summary: "",
  };

  return (
    <div className="title-suggestion">

      {/* Optional LLM summary */}
      {disclaimer && (
        <p className="disclaimer">{disclaimer}</p>
      )}

      <h3>Is it compliant?</h3>

      <div className="ibcs-checklist">
        <div className={`check-item ${ibcs.who_where ? "ok" : "no"}`}>
          <span className="dot" /> Who
        </div>

        <div className={`check-item ${ibcs.what ? "ok" : "no"}`}>
          <span className="dot" /> What
        </div>

        <div className={`check-item ${ibcs.when ? "ok" : "no"}`}>
          <span className="dot" /> When
        </div>
      </div>

      {ibcs.summary && (
        <p className="ibcs-summary">{ibcs.summary}</p>
      )}

      <h3>Title suggestion:</h3>
      <p className="suggested-title">
        {suggested || "— (no suggestion)"}
      </p>

    </div>
  );
};

export default TitleSuggestion;