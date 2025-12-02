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

  return (
    <div className="homepage-wrapper">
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
            <strong>IBCS Rule — Standardized Titles</strong> requires titles to clearly state{" "}
            <strong>What</strong>, <strong>When</strong>, and <strong>Who</strong>.
          </p>
        </div>
      </header>

      <div className="homepage-container">
        <div className="left-section">
          <UploadPanel
            onStreamStart={() => {
              setLoading(true);
              setLogs([]);
              setAnalysisResult(null);
            }}
            onStreamLog={(msg) => setLogs((prev) => [...prev, msg])}
            onStreamFinish={(result) => {
              setAnalysisResult(result);
              setLoading(false);
            }}
            onImagePreview={(url) => setUploadedImage(url)}
          />

        </div>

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
  );
};

export default Homepage;