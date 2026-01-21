import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading, logs }) => {
  console.log("TITLE DEBUG >>>", analysisResult);

  // ================================
  // LOADING (lock/refresh UX: show wait + live logs)
  // ================================
  if (loading) {
    return (
      <div className="title-suggestion">
        <p className="loading-text">🔄 Analyzing...</p>

        {/* ✅ merged from txt: shows while analysis runs */}
        <div className="analysis-wait-msg">⏳ Analyzing… please wait.</div>

        <div className="live-logs">
          {(logs || []).map((line, i) => (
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
  // NORMALIZE (supports clean keys + legacy llm_* keys)
  // ================================
  const ibcs =
    analysisResult.ibcs_check ||
    analysisResult.llm_ibcs_check || {
      what: false,
      when: false,
      who_where: false,
      summary: "",
    };

  const isCompliant = !!(ibcs.what && ibcs.when && ibcs.who_where);

  const interpretation =
    analysisResult.interpretation ||
    analysisResult.llm_interpretation ||
    (typeof analysisResult.error === "string" ? analysisResult.error : "") ||
    "";

  const suggestedTitle =
    analysisResult.suggested_title ||
    analysisResult.llm_suggested_title ||
    "— (no suggestion)";

  const tpl =
    analysisResult.title_template ||
    analysisResult.llm_title_template ||
    null;

  const renderWhatRow = (text) => {
    if (!text) return null;

    // Split by " in " (case-insensitive) to separate measure from unit
    const parts = text.split(/(\s+in\s+.*)/i);

    if (parts.length > 1) {
      return (
        <div>
          <span className="bold-text">{parts[0]}</span>
          <span>{parts[1]}</span>
        </div>
      );
    }

    // If no " in " found, bold the whole row as it's likely just the measure
    return <div className="bold-text">{text}</div>;
  };

  // ================================
  // ERROR CASE
  // ================================
  if (analysisResult.error) {
    return (
      <div className="title-suggestion">
        <p className="error">
          {interpretation || "This image could not be analyzed."}
        </p>
      </div>
    );
  }

  // ================================
  // SUCCESS CASE
  // ================================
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

      {/* ✅ keep your newer behavior: only show summary if not compliant */}
      {ibcs.summary && !isCompliant && (
        <p className="ibcs-summary">{ibcs.summary}</p>
      )}

      <h3>Title suggestion:</h3>

      {/* ✅ If compliant and no template is needed, this will still show suggestedTitle.
          If you want to HIDE the suggestion when fully compliant, tell me and I’ll apply it here. */}
      <div className="suggested-title">
        {tpl ? (
          <>
            {tpl.row_1 && <div>{tpl.row_1}</div>}
            {renderWhatRow(tpl.row_2)}
            {tpl.row_3 && <div>{tpl.row_3}</div>}
          </>
        ) : (
          suggestedTitle
        )}
      </div>
    </div>
  );
};

export default TitleSuggestion;