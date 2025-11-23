const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function handleJsonResponse(response) {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Backend error ${response.status}: ${text || response.statusText}`
    );
  }
  return response.json();
}

/**
 * GET /yolo/health
 */
export async function getYoloHealth() {
  const res = await fetch(`${API_BASE_URL}/yolo/health`);
  return handleJsonResponse(res);
}

/**
 * GET /ocr/health
 */
export async function getOcrHealth() {
  const res = await fetch(`${API_BASE_URL}/ocr/health`);
  return handleJsonResponse(res);
}

/**
 * POST /yolo/detect
 * @param {File} file
 * @param {{conf?: number, iou?: number, imgsz?: number, returnImage?: boolean}} opts
 */
export async function detectYolo(
  file,
  { conf = 0.25, iou = 0.7, imgsz = 640, returnImage = false } = {}
) {
  const formData = new FormData();
  formData.append("file", file);

  const url = new URL(`${API_BASE_URL}/yolo/detect`);
  url.searchParams.set("conf", String(conf));
  url.searchParams.set("iou", String(iou));
  url.searchParams.set("imgsz", String(imgsz));
  url.searchParams.set("return_image", String(returnImage));

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });
  return handleJsonResponse(res);
}

/**
 * POST /yolo/crops
 * @param {File} file
 * @param {{conf?: number, iou?: number, imgsz?: number, includeImages?: boolean}} opts
 */
export async function getYoloCrops(
  file,
  { conf = 0.25, iou = 0.7, imgsz = 640, includeImages = true } = {}
) {
  const formData = new FormData();
  formData.append("file", file);

  const url = new URL(`${API_BASE_URL}/yolo/crops`);
  url.searchParams.set("conf", String(conf));
  url.searchParams.set("iou", String(iou));
  url.searchParams.set("imgsz", String(imgsz));
  url.searchParams.set("include_images", String(includeImages));

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });
  return handleJsonResponse(res);
}

/**
 * POST /ocr/run
 * @param {File} file
 * @param {{visualize?: boolean}} opts
 */
export async function runOcr(file, { visualize = false } = {}) {
  const formData = new FormData();
  formData.append("file", file);

  const url = new URL(`${API_BASE_URL}/ocr/run`);
  url.searchParams.set("visualize", String(visualize));

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });
  return handleJsonResponse(res);
}

/**
 * POST /analyze
 * Main chart analysis entry point used by the UI.
 * @param {File} file
 */
export async function analyzeChart(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    body: formData,
  });
  return handleJsonResponse(res);
}

/**
 * POST /rule-checker/check
 * @param {object} payload
 */
export async function ruleCheckTitle(payload) {
  const res = await fetch(`${API_BASE_URL}/rule-checker/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleJsonResponse(res);
}

// Backwards-compatible wrapper used by existing code
export async function analyzeImage(file) {
  return analyzeChart(file);
}
