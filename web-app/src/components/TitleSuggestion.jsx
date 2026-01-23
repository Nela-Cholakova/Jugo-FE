import React, { useEffect, useState, useRef } from "react";
import "./css/TitleSuggestion.css";

const TitleSuggestion = ({ analysisResult, loading, completing, logs }) => {
  console.log("TITLE DEBUG >>>", analysisResult);

  // ================================
  // PROGRESS BAR (show every step, even if fast)
  // ================================
  const progressMap = [
    { match: "Starting analysis pipeline", percent: 5, label: "Starting analysis" },
    { match: "Loaded image", percent: 10, label: "Loaded image" },
    { match: "Running YOLO", percent: 20, label: "Running YOLO" },
    { match: "YOLO done", percent: 35, label: "YOLO done" },
    { match: "Final box position", percent: 45, label: "Final box position" },
    { match: "Cropped title region", percent: 50, label: "Cropped title region" },
    { match: "Running OCR", percent: 60, label: "Running OCR" },
    { match: "OCR result", percent: 70, label: "OCR result" },
    { match: "OCR done", percent: 75, label: "OCR done" },
    { match: "Running LLM", percent: 85, label: "Running LLM" },
    { match: "LLM done", percent: 95, label: "LLM done" },
    { match: "Pipeline complete", percent: 100, label: "Complete!" },
  ];

  const [progressStep, setProgressStep] = useState({ percent: 0, label: "Waiting for analysis…" });
  const [showResults, setShowResults] = useState(false);
  const animationTimeoutRef = useRef(null);
  const lastProcessedIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const maxProgressRef = useRef(0);

  useEffect(() => {
    // Don't process if already animating
    if (isAnimatingRef.current) {
      return;
    }

    // Find new steps that haven't been processed yet
    const stepsToShow = [];
    
    for (let i = lastProcessedIndexRef.current; i < logs.length; i++) {
      for (let j = 0; j < progressMap.length; j++) {
        if (logs[i].includes(progressMap[j].match)) {
          // Only add if it's higher than our current max progress
          if (progressMap[j].percent > maxProgressRef.current) {
            stepsToShow.push(progressMap[j]);
            maxProgressRef.current = progressMap[j].percent;
          }
          break;
        }
      }
    }

    // Update last processed index
    lastProcessedIndexRef.current = logs.length;

    // If no new steps and no result, do nothing
    if (stepsToShow.length === 0 && !analysisResult) {
      return;
    }

    // Start animation
    if (stepsToShow.length > 0) {
      isAnimatingRef.current = true;
      let currentStepIndex = 0;
      
      const showNextStep = () => {
        if (currentStepIndex < stepsToShow.length) {
          const step = stepsToShow[currentStepIndex];
          setProgressStep({ percent: step.percent, label: step.label });
          currentStepIndex++;
          
          // Show next step after a short delay (150ms per step)
          animationTimeoutRef.current = setTimeout(showNextStep, 150);
        } else {
          isAnimatingRef.current = false;
          
          // If we have a result, finish up
          if (analysisResult && !analysisResult.error) {
            setProgressStep({ percent: 100, label: "Complete!" });
            maxProgressRef.current = 100;
            
            // Wait a bit before showing results
            animationTimeoutRef.current = setTimeout(() => {
              setShowResults(true);
            }, 500);
          }
        }
      };

      showNextStep();
    } else if (analysisResult && !analysisResult.error && maxProgressRef.current < 100) {
      // If we have a result but haven't reached 100%, go to 100%
      setProgressStep({ percent: 100, label: "Complete!" });
      maxProgressRef.current = 100;
      animationTimeoutRef.current = setTimeout(() => {
        setShowResults(true);
      }, 500);
    }

    // Cleanup
    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
    };
  }, [logs, analysisResult]);

  // Reset state when new analysis starts
  const hasStartedRef = useRef(false);
  
  useEffect(() => {
    if ((loading || completing) && !hasStartedRef.current) {
      // First time starting - reset everything
      hasStartedRef.current = true;
      
      // Clear any ongoing animation
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
      
      setShowResults(false);
      setProgressStep({ percent: 0, label: "Waiting for analysis…" });
      lastProcessedIndexRef.current = 0;
      isAnimatingRef.current = false;
      maxProgressRef.current = 0;
    } else if (!loading && !completing && !analysisResult) {
      // Analysis hasn't started yet
      hasStartedRef.current = false;
    }
  }, [loading, completing, analysisResult]);

  const showProgress = (loading || completing || (analysisResult && !showResults));

  if (showProgress) {
    return (
      <div className="title-suggestion">
        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ 
                width: `${progressStep.percent}%`,
                transition: 'width 0.3s ease-in-out'
              }}
            />
          </div>
          <span className="progress-percent">{progressStep.percent}%</span>
        </div>
        <div className="analysis-wait-msg">
          {progressStep.label}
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
          {analysisResult.interpretation ||
            analysisResult.message ||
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