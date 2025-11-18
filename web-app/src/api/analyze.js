export async function analyzeImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  console.group("🧠 [Frontend] Analyzing Image");
  console.log("📁 File name:", file.name);
  console.log("📏 File size:", (file.size / 1024).toFixed(2), "KB");
  console.time("⏱️ Analysis time");

  try {
    const response = await fetch("http://127.0.0.1:8000/analyze", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(`Backend error ${response.status}: ${errorText || response.statusText}`);
    }

    const result = await response.json();

    console.log("✅ Response received from backend");
    console.log("📊 YOLO detections:", result.yolo_detections);
    console.log("📝 OCR combined text:", result.combined_text || "[none]");
    console.log("💬 LLM suggestion:", result.llm_analysis?.suggested_title || "[no suggestion]");
    console.log("📊 LLM IBCS check:", result.llm_analysis?.ibcs_check || "[none]");

    return result;
  } catch (err) {
    console.error("❌ [Frontend] Analysis failed:", err);
    throw err;
  } finally {
    console.timeEnd("⏱️ Analysis time");
    console.groupEnd();
  }
}
