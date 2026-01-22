import React, { useState, useRef } from "react";
import "./css/UploadPanel.css";
import { analyzeStream } from "../api/analyzeStream";
import cameraIcon from "../assets/camera-icon.png";

const UploadPanel = ({
  disabled = false,
  onStreamStart,
  onStreamLog,
  onStreamFinish,
}) => {
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const inputRef = useRef(null);
  const cameraRef = useRef(null);

  // ✅ instant lock (prevents second upload before React rerender)
  const busyRef = useRef(false);

  // Handle file upload (auto-upload for both desktop and mobile)
  const handleFile = async (file, resetInputEl = null) => {
    if (!file) return;

    if (disabled || busyRef.current) {
      if (resetInputEl) resetInputEl.value = "";
      onStreamLog?.("⛔ Please wait — analysis is still running.");
      return;
    }

    busyRef.current = true; // lock immediately

    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);
    setFileName(file.name);

    onStreamStart?.();

    try {
      const result = await analyzeStream(file, (msg) => {
        onStreamLog?.(msg);
      });

      if (!result || typeof result !== "object") {
        onStreamFinish?.({
          error:
            "The analyzer failed to process the image. Please try again or upload a clearer dashboard.",
        });
        return;
      }

      onStreamFinish?.(result);
    } catch (err) {
      console.error("Analyze stream failed:", err);
      onStreamLog?.(`❌ ${err?.message || String(err)}`);

      onStreamFinish?.({
        error:
          "The analyzer failed to process the image. Please try again or ensure the image is valid.",
      });
    } finally {
      busyRef.current = false; // unlock when finished (success or error)

      // ✅ refresh-friendly: allows selecting the exact same file again
      if (resetInputEl) resetInputEl.value = "";
    }
  };

  const handleFileChange = (e) => handleFile(e.target.files?.[0], e.target);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (disabled || busyRef.current) return;

    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled || busyRef.current) {
      onStreamLog?.("⛔ Please wait — analysis is still running.");
      return;
    }

    handleFile(e.dataTransfer.files?.[0]);
  };

  const isLocked = disabled || busyRef.current;

  return (
    <div className="upload-panel">
      <h3>Upload Dashboard</h3>

      {/* ✅ Lock banner (matches the TXT CSS classes) */}
      {isLocked && (
        <div className="upload-locked-banner">
          ⛔ Upload locked — analysis is still running.
        </div>
      )}

      {/* ✅ Wait message (matches the TXT CSS classes) */}
      {isLocked && (
        <div className="analysis-wait-msg">
          Please wait until the analysis finishes before uploading again.
        </div>
      )}

      <div
        className={`upload-box ${dragActive ? "drag-active" : ""} ${
          isLocked ? "is-disabled" : ""
        }`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        {!preview ? (
          <>
            <p>Drag & Drop PNG/JPG</p>

            <div className="upload-actions">
              <label className={`upload-button ${isLocked ? "disabled" : ""}`}>
                Choose file
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  hidden
                  disabled={isLocked}
                />
              </label>

              <label className={`camera-button ${isLocked ? "disabled" : ""}`}>
                <img src={cameraIcon} alt="Camera" className="camera-icon" />
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  hidden
                  disabled={isLocked}
                />
              </label>
            </div>
          </>
        ) : (
          <>
            {/* Desktop preview */}
            <img
              src={preview}
              alt="Uploaded preview"
              className="preview-image desktop-preview"
              onClick={() => !isLocked && setModalOpen(true)}
              style={isLocked ? { cursor: "not-allowed", opacity: 0.75 } : undefined}
            />

            {/* Mobile file display with preview icon */}
            <div className="mobile-file-display">
              <button
                type="button"
                className="photo-preview-btn"
                onClick={() => setModalOpen(true)}
                title="View photo"
              >
                🖼️
              </button>
              <span className="file-name">{fileName || "Uploaded image"}</span>
            </div>

            {/* Change/Camera buttons */}
            <div className="upload-actions">
              <label className={`upload-button mobile-change-btn ${isLocked ? "disabled" : ""}`}>
                Change
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  hidden
                  disabled={isLocked}
                />
              </label>

              <label className={`camera-button ${isLocked ? "disabled" : ""}`}>
                <img src={cameraIcon} alt="Camera" className="camera-icon" />
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  hidden
                  disabled={isLocked}
                />
              </label>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div
          className="image-modal-backdrop"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="image-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={preview} alt="Full view" />
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadPanel;