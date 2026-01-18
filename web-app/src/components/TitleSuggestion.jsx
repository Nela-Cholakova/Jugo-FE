import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading, logs }) => {
  console.log("TITLE DEBUG >>>", analysisResult);

  // ================================
  // LOADING
  // ================================
  if (loading) {
    return (
      <div className="title-suggestion">
        <p className="loading-text">🔄 Analyzing.</p>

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

  // ================================
  // NO RESULT
  // ================================
  if (!analysisResult) {
    return (
      <div className="title-suggestion">
        <p>Upload a dashboard to get started.</p>
      </div>
    );
  }

  // ================================
  // ERROR CASE
  // ================================
  if (analysisResult.error) {
    return (
      <div className="title-suggestion">
        <p className="error">
          {analysisResult.llm_interpretation ||
            analysisResult.error ||
            "This image could not be analyzed."}
        </p>
      </div>
    );
  }

  // ================================
  // SUCCESS CASE
  // ================================
  const ibcs = analysisResult.llm_ibcs_check || {
    what: false,
    when: false,
    who_where: false,
    summary: "",
  };

  // ✅ NEW: prefer the 3-row template if backend provides it
  const tpl = analysisResult.llm_title_template;
  const missing = analysisResult.llm_missing_fields || [];

  const suggested = tpl
    ? [tpl.row_1, tpl.row_2, tpl.row_3].filter(Boolean).join("\n")
    : analysisResult.llm_suggested_title || "— (no suggestion)";

  return (
    <div className="title-suggestion">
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

      {ibcs.summary && <p className="ibcs-summary">{ibcs.summary}</p>}

      <h3>Title suggestion:</h3>
      <p className="suggested-title">{suggested}</p>

      {/* ✅ NEW: show what the user must fill in */}
      {missing.length > 0 && (
        <p className="missing-fields">
          Missing info: {missing.join(", ")}
        </p>
      )}
    </div>
  );
};

export default TitleSuggestion;