import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading, completing, logs }) => {
  console.log("TITLE DEBUG >>>", analysisResult);

  // ================================
  // COMPLETING (100% state)
  // ================================
  if (completing) {
    return (
      <div className="title-suggestion">
        <p className="loading-text">Analyzing...</p>

        <div className="progress-container">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: "100%" }} />
          </div>
          <span className="progress-percent">100%</span>
        </div>

        <div className="current-step">Complete!</div>
      </div>
    );
  }

  // ================================
  // LOADING
  // ================================
  if (loading) {
    const totalSteps = 6;
    const currentStep = Math.min(logs.length, totalSteps - 1);
    const progressPercent = Math.min(
      Math.round((currentStep / totalSteps) * 100),
      90
    );

    return (
      <div className="title-suggestion">
        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="progress-percent">{progressPercent}%</span>
        </div>

        <div className="analysis-wait-msg">⏳ Analyzing… please wait.</div>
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
  // NORMALIZE (supports clean keys + legacy llm_* keys)
  // ================================
  const ibcs =
    analysisResult.ibcs_check ||
    analysisResult.llm_ibcs_check || {
      what: false,
      when: false,
      who_where: false,
      structure: false,
      position: false,  
      summary: "",
    };

  // ✅ Compliance now includes the new booleans
  const isCompliant = !!(
    ibcs.what &&
    ibcs.when &&
    ibcs.who_where &&
    ibcs.structure &&
    ibcs.position
  );

  const suggestedTitle =
    analysisResult.suggested_title ||
    analysisResult.llm_suggested_title ||
    "— (no suggestion)";

  const tpl =
    analysisResult.title_template || analysisResult.llm_title_template || null;

  const renderWhatRow = (text) => {
    if (!text) return null;

    const parts = text.split(/(\s+in\s+.*)/i);

    if (parts.length > 1) {
      return (
        <div>
          <span className="bold-text">{parts[0]}</span>
          <span>{parts[1]}</span>
        </div>
      );
    }

    return <div className="bold-text">{text}</div>;
  };

  // ================================
  // SUCCESS CASE (render)
  // ================================
  
  // ✅ If fully compliant, show success message only
  if (isCompliant) {
    return (
      <div className="title-suggestion">
        <h3>Is it compliant?</h3>

        <div className="ibcs-checklist">
          <div className="check-item ok">
            <span className="dot" /> Who
          </div>
          <div className="check-item ok">
            <span className="dot" /> What
          </div>
          <div className="check-item ok">
            <span className="dot" /> When
          </div>
          <div className="check-item ok">
            <span className="dot" /> Structure
          </div>
          <div className="check-item ok">
            <span className="dot" /> Position
          </div>
        </div>

        <p className="compliance-success">This title is fully IBCS compliant!</p>
      </div>
    );
  }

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
        <div className={`check-item ${ibcs.structure ? "ok" : "no"}`}>
          <span className="dot" /> Structure
        </div>
        <div className={`check-item ${ibcs.position ? "ok" : "no"}`}>
          <span className="dot" /> Position
        </div>
      </div>

      {/* ✅ only show summary if not compliant */}
      {ibcs.summary && (
        <p className="ibcs-summary">{ibcs.summary}</p>
      )}

      <h3>Title suggestion:</h3>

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