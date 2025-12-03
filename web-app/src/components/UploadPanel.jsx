import React, { useState, useRef } from "react";
import "./css/UploadPanel.css";
import { analyzeStream } from "../api/analyzeStream";

const UploadPanel = ({ onStreamStart, onStreamLog, onStreamFinish }) => {
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);
  const cameraRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);
    setFileName(file.name);

    onStreamStart(); // Notify parent that streaming starts

    try {
      const result = await analyzeStream(file, (msg) => {
        onStreamLog(msg);
      });
      // const result = null;

      // --- JSON parse / malformed / empty result check ---
      if (!result || typeof result !== "object") {
        onStreamFinish({
          error:
            "The analyzer failed to process the image. Please try again or upload a clearer dashboard.",
        });
        return;
      }

      onStreamFinish(result); // valid JSON → send final result
    } catch (err) {
      console.error("Analyze stream failed:", err);

      onStreamLog(`❌ ${err.message}`);

      onStreamFinish({
        error:
          "The analyzer failed to process the image. Please try again or ensure the image is valid.",
      });
    }
  };


  const handleFileChange = (e) => handleFile(e.target.files?.[0]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="upload-panel">
      <h3>Upload Dashboard</h3>

      <div
        className={`upload-box ${dragActive ? "drag-active" : ""}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        {!preview ? (
          <>
            <p>Drag & Drop PNG/JPG</p>
            <div className="upload-actions">
              <label className="upload-button">
                Choose file
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
              <label className="camera-button">
                📷
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
            </div>
          </>
        ) : (
          <>
            <img
              src={preview}
              alt="Uploaded preview"
              className="preview-image"
              onClick={() => setModalOpen(true)}
            />
            {/* Mobile file name display */}
            <div className="mobile-file-display">
              <span className="file-icon">📄</span>
              <span className="file-name">{fileName || "Uploaded image"}</span>
            </div>
            <div className="upload-actions">
              <label className="upload-button mobile-change-btn">
                Change
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
              <label className="camera-button">
                📷
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
            </div>
          </>
        )}
      </div>

      <p className="upload-helper-text">Upload a dashboard to get started.</p>

      {modalOpen && (
        <div className="image-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <img src={preview} alt="Full view" />
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadPanel;