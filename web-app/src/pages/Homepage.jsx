import React, { useState, useEffect } from "react";
import UploadPanel from "../components/UploadPanel";
import TabsSection from "../components/TabsSection";
import "./Homepage.css";
import logo from "../assets/jugo-logo.png";

const Homepage = () => {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState(false);

  // ✅ Confirm refresh/close while analysis is running (merged from homepage.txt)
  useEffect(() => {
    const handler = (e) => {
      if (!loading) return;
      e.preventDefault();
      e.returnValue = ""; // required to trigger the browser dialog
      return "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [loading]);

  // ✅ Lock chatbot until analysis is finished successfully
  const chatLocked = loading || !analysisResult || analysisResult.error === true;

  // ✅ Confirm refresh/close while analysis is running
  useEffect(() => {
    const handler = (e) => {
      if (!loading) return;
      e.preventDefault();
      e.returnValue = ""; // required to trigger dialog
      return "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [loading]);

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
            <strong>IBCS Rule B — Standardized Titles</strong> requires every title
            to clearly state <strong>Who</strong> the data refers to,{" "}
            <strong>What</strong> is being measured, and <strong>When</strong>{" "}
            the time period applies.
          </p>
        </div>
      </header>

      {/* MAIN */}
      <div className="page-content">
        <div className="homepage-container">
          {/* LEFT SECTION */}
          <div className="left-section">
            <UploadPanel
              disabled={loading} // ✅ lock upload while analysis running
              onImageSelected={(file) => setUploadedImage(file)} // harmless if UploadPanel ignores it
              onStreamStart={() => {
                setLoading(true);
                setLogs([]);
                setAnalysisResult(null);
              }}
              onStreamLog={(msg) => setLogs((prev) => [...prev, msg])}
              onStreamFinish={(result) => {
                // First show 100% completing state
                setCompleting(true);
                setLoading(false);

                // Wait 1.5 seconds then show result
                setTimeout(() => {
                  setCompleting(false);

                  if (!result) {
                    const msg = "Unknown analysis error.";
                    setAnalysisResult({ error: true, llm_interpretation: msg });
                    return;
                  }

                  // ❌ FIXED: Now only true backend errors count
                  if (result.error === true) {
                    const msg =
                      result.message ||
                      result.llm_interpretation ||
                      result.error ||
                      "This image could not be analyzed.";

                    setAnalysisResult({
                      error: true,
                      llm_interpretation: msg,
                      llm_ibcs_check: result.llm_ibcs_check || {
                        what: false,
                        when: false,
                        who_where: false,
                        summary: "",
                      },
                      llm_suggested_title: "",
                      raw: result.raw || "",
                    });

                    return;
                  }

                  // ✅ SUCCESS
                  setAnalysisResult(result);
                }, 1500);
              }}
            />
          </div>

          {/* RIGHT SECTION */}
          <div className="right-section">
            <TabsSection
              uploadedImage={uploadedImage}
              analysisResult={analysisResult}
              loading={loading}
              completing={completing}
              logs={logs}
              chatLocked={chatLocked} // ✅ NEW prop
            />
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="footer">© 2025 JUGO — Automated Title Compliance</footer>
    </div>
  );
};

export default Homepage;