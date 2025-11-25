import React from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading }) => {
  if (loading) {
    return <p className="loading-text">🔍 Analyzing dashboard</p>;
  }

  if (!analysisResult) {
    return <p>Upload an image to get started.</p>;
  }

  if (analysisResult.error) {
    return <p className="error">❌ {analysisResult.error}</p>;
  }

  const texts = analysisResult.ocr_text || [];
  const combined = analysisResult.combined_text || "";

  // LLM fields (added by backend)
  const suggested = analysisResult.llm_suggested_title || "";
  const interp = analysisResult.llm_interpretation || "";
  const ibcs = analysisResult.llm_ibcs_check || {
    what: false,
    when: false,
    who_where: false,
    summary: "",
  };

  return (
    <div className="title-suggestion">
      {/* <h3>What I found:</h3> */}
      {/* <p className="combined-text">{combined || "—"}</p> */}

      {/* Optional: quick interpretation line */}
      {/* {interp && (
        <p className="interpretation">
          <span className="label"></span> {interp}
        </p>
      )} */}

      {/* Is it compliant */}
      <h3>Is it compliant</h3>
      <div className="ibcs-checklist">

        {/* Who/Where FIRST */}
        <div className={`check-item ${ibcs.who_where ? "ok" : "no"}`}>
          <span className="dot" /> Who
        </div>

        {/* What SECOND */}
        <div className={`check-item ${ibcs.what ? "ok" : "no"}`}>
          <span className="dot" /> What
        </div>

        {/* When THIRD */}
        <div className={`check-item ${ibcs.when ? "ok" : "no"}`}>
          <span className="dot" /> When
        </div>

      </div>

      {ibcs.summary && <p className="ibcs-summary">{ibcs.summary}</p>}

      {/* Title suggestion */}
      <h3>Title suggestion:</h3>
      <p className="suggested-title">
        {suggested || "— (no suggestion yet) "}
      </p>

      {/* (Optional) show lines if useful for debugging */}
      {/* {texts.length > 1 && (
        <>
          <h4>Detected lines:</h4>
          <ul className="detected-lines">
            {texts.map((text, idx) => (
              <li key={idx}>{text}</li>
            ))}
          </ul>
        </>
      )} */}
    </div>
  );
};

export default TitleSuggestion;
