import React, { useState } from "react";
import UploadPanel from "../components/UploadPanel";
import TabsSection from "../components/TabsSection";
import { analyzeImage } from "../api/analyze";
import "./Homepage.css";
import logo from "../assets/jugo-logo.png";

const Homepage = () => {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // called when a file is selected or dropped
  const handleUpload = async (file) => {
    if (!file) return;

    // ✅ Create preview (just for display)
    const fileUrl = URL.createObjectURL(file);
    setUploadedImage(fileUrl);

    // ✅ Upload original file to backend
    setLoading(true);
    setError(null);

    console.log("📁 Uploading file:", file.name, file.type, file.size / 1024, "KB");

    try {
      const result = await analyzeImage(file); // POST /analyze
      console.log("✅ Backend result:", result);
      setAnalysisResult(result);
    } catch (err) {
      console.error("❌ Error analyzing image:", err);
      setError("Failed to analyze image.");
      setAnalysisResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="homepage-wrapper">
      {/* === HEADER === */}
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
            <strong>IBCS Rule B — Standardized Titles</strong> ensures that every
            dashboard title clearly answers <strong>What</strong> the chart
            shows, <strong>When</strong> the data applies, and optionally{" "}
            <strong>Who/Where</strong> it refers to. Titles should be concise,
            left-aligned, and use neutral, business-oriented language.
          </p>
        </div>
      </header>

      {/* === MAIN === */}
      <div className="homepage-container">
        {/* LEFT SIDE — Upload */}
        <div className="left-section">
          <UploadPanel onUpload={handleUpload} />

          {/* {loading && <p className="loading-text">Analyzing image...</p>} */}
          {/* {error && <p className="error-text">{error}</p>} */}
        </div>

        {/* RIGHT SIDE — Results */}
        <div className="right-section">
          <TabsSection
            uploadedImage={uploadedImage}
            analysisResult={analysisResult}
            loading={loading} // 👈 add this line
          />

        </div>
      </div>
    </div>
  );
};

export default Homepage;
