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
                setLoading(false);

                if (!result) {
                  const msg = "Unknown analysis error.";
                  setAnalysisResult({ error: true, interpretation: msg });
                  return;
                }

                // ✅ Normalize error shape (supports either older llm_* keys or newer keys)
                if (result.error === true) {
                  const msg =
                    result.interpretation ||
                    result.llm_interpretation ||
                    result.error ||
                    "This image could not be analyzed.";

                  setAnalysisResult({
                    error: true,
                    interpretation: msg,
                    ibcs_check:
                      result.ibcs_check ||
                      result.llm_ibcs_check || {
                        what: false,
                        when: false,
                        who_where: false,
                        summary: "",
                      },
                    suggested_title:
                      result.suggested_title || result.llm_suggested_title || "",
                    title_template: result.title_template || null,
                    raw: result.raw || "",
                  });

                  return;
                }

                // ✅ SUCCESS
                setAnalysisResult(result);
              }}
            />
          </div>

          {/* RIGHT SECTION */}
          <div className="right-section">
            <TabsSection
              uploadedImage={uploadedImage}
              analysisResult={analysisResult}
              loading={loading}
              logs={logs}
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