const text = await response.text();

let data;
try {
  data = JSON.parse(text);
} catch {
  throw new Error("Server से HTML मिला। Gemini Function का URL या Deploy जाँचें।");
}