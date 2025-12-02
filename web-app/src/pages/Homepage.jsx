import React, { useState } from "react";
import UploadPanel from "../components/UploadPanel";
import TabsSection from "../components/TabsSection";
import "./Homepage.css";
import logo from "../assets/jugo-logo.png";

const Homepage = () => {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Store the first ChatBot message (LLM summary / error explanation)
  const [firstBotMessage, setFirstBotMessage] = useState(null);

  return (
    <div className="homepage-wrapper">

      {/* HEADER */}
      <header className="header">
        <div className="header-top">
          <div className="header-left">
            <img src={logo} alt="Logo" className="logo" />
          </div>
          <div className="header-right">
            <h1>Compliance Dashboard</h1>
          </div>
        </div>

        <div className="rule-box">
          <p>
            <strong>IBCS Rule B — Standardized Titles</strong> requires every title to clearly state{" "}
            <strong>Who</strong> the data refers to, <strong>What</strong> is being measured, and{" "}
            <strong>When</strong> the time period applies.
          </p>
        </div>
      </header>

      {/* MAIN */}
      <div className="page-content">
        <div className="homepage-container">

          {/* LEFT SECTION */}
          <div className="left-section">
            <UploadPanel
              onStreamStart={() => {
                setLoading(true);
                setLogs([]);
                setAnalysisResult(null);
                setFirstBotMessage(null);
              }}
              onStreamLog={(msg) => setLogs((prev) => [...prev, msg])}
              onStreamFinish={(result) => {
                setLoading(false);

                // If JSON parsing failed
                if (!result) {
                  setAnalysisResult({
                    error: firstBotMessage || "Unknown analysis error",
                  });
                  return;
                }

                // If backend returned an error (not a dashboard, OCR empty, etc.)
                if (result.error || result.disclaimer || result.interpretation) {
                  const msg =
                    result.disclaimer ||
                    result.interpretation ||
                    result.error ||
                    "Unknown analysis error";

                  // Set chatbot first message IMMEDIATELY
                  setFirstBotMessage(msg);

                  // Set analysis result error mode
                  setAnalysisResult({
                    error: true,          // <— IMPORTANT: always truthy
                    disclaimer: msg,
                    ocr_text: result.ocr_text || [],
                    ocr_combined: result.ocr_combined || "",
                  });

                  return;
                }


                // Success: full data
                setAnalysisResult(result);
              }}
              onImagePreview={(url) => setUploadedImage(url)}
            />
          </div>

          {/* RIGHT SECTION */}
          <div className="right-section">
            <TabsSection
              uploadedImage={uploadedImage}
              analysisResult={analysisResult}
              loading={loading}
              logs={logs}
              firstBotMessage={firstBotMessage}
              setFirstBotMessage={setFirstBotMessage}
            />
          </div>

        </div>
      </div>

      {/* FOOTER */}
      <footer className="footer">
        © 2025 JUGO Data Experts — Automated Title Compliance
      </footer>

    </div>
  );
};

export default Homepage;
