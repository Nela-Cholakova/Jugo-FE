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
            <div 
              className="progress-fill" 
              style={{ width: '100%' }}
            />
          </div>
          <span className="progress-percent">100%</span>
        </div>

        <div className="current-step">
          Complete!
        </div>
      </div>
    );
  }

  // ================================
  // LOADING
  // ================================
  if (loading) {
    // Cap at 90% during loading, 100% only when completing
    const totalSteps = 6;
    const currentStep = Math.min(logs.length, totalSteps - 1);
    const progressPercent = Math.min(Math.round((currentStep / totalSteps) * 100), 90);
    const currentLog = logs.length > 0 ? logs[logs.length - 1] : "Starting analysis...";

    return (
      <div className="title-suggestion">
        <p className="loading-text">Analyzing...</p>
        
        <div className="progress-container">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="progress-percent">{progressPercent}%</span>
        </div>

        <div className="current-step">
          {currentLog}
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
  const suggested = analysisResult.llm_suggested_title || "— (no suggestion)";
  const ibcs = analysisResult.llm_ibcs_check || {
    what: false,
    when: false,
    who_where: false,
    summary: "",
  };

  // Check if title is fully compliant
  const isCompliant = ibcs.what && ibcs.when && ibcs.who_where;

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

      {ibcs.summary && (
        <p className="ibcs-summary">{ibcs.summary}</p>
      )}

      <h3>Title suggestion:</h3>
      <p className="suggested-title">{suggested}</p>

    </div>
  );
};

export default TitleSuggestion;