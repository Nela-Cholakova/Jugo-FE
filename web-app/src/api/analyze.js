export async function analyzeImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("http://127.0.0.1:8000/analyze", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    // Read response text to help debugging backend issues
    const errorText = await response.text().catch(() => "");
    throw new Error(`Backend error ${response.status}: ${errorText || response.statusText}`);
  }

  // Always wait for JSON response
  return response.json();
}
