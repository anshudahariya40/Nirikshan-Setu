export const apiConfig = Object.freeze({
  base: "/api",
  voiceInterpretationMode: "local-demo"
});

const categoryRules = [
  { category: "Roads", words: ["road", "pothole", "सड़क", "गड्ढा", "मार्ग"] },
  { category: "Streetlights", words: ["streetlight", "street light", "बत्ती", "स्ट्रीट लाइट", "खंभे की लाइट"] },
  { category: "Water supply", words: ["water", "leak", "पानी", "रिसाव", "नल"] },
  { category: "Drainage", words: ["drain", "sewage", "नाली", "जलभराव", "सीवर"] },
  { category: "Waste management", words: ["waste", "garbage", "कचरा", "अपशिष्ट"] },
  { category: "Public sanitation", words: ["toilet", "sanitation", "शौचालय", "सफाई"] },
  { category: "Public buildings", words: ["building", "school", "अस्पताल", "इमारत", "विद्यालय"] }
];

function extractLocation(text) {
  const patterns = [
    /(?:in|at|near)\s+([^,.!?]+)/i,
    /([^,.!?]+?)\s+(?:में|पर|के पास)/
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

export function parseLimitedDemo(text) {
  const source = String(text || "").trim();
  const lower = source.toLocaleLowerCase();
  const matched = categoryRules.find(rule => rule.words.some(word => lower.includes(word.toLocaleLowerCase())));
  const urgent = ["danger", "accident", "unsafe", "खतरा", "दुर्घटना", "जोखिम"].some(word => lower.includes(word));
  return {
    category: matched?.category || "",
    issue: matched?.category === "Roads" ? (lower.includes("गड्ढा") || lower.includes("pothole") ? "Pothole" : "Road damage")
      : matched?.category === "Streetlights" ? "Streetlight issue"
        : matched?.category === "Water supply" ? "Water supply issue"
          : matched?.category ? `${matched.category} issue` : "",
    location: extractLocation(source),
    description: source,
    severity: urgent ? "High" : "Medium",
    risk: urgent ? "Potential safety risk" : "",
    interpretationMode: "limited-local-demo"
  };
}

export async function interpretObservation(text, language = "en") {
  if (apiConfig.voiceInterpretationMode === "api") {
    const response = await fetch(`${apiConfig.base}/voice/interpret`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language })
    });
    if (!response.ok) throw new Error(`Voice interpretation service returned ${response.status}.`);
    const result = await response.json();
    return { ...result, interpretationMode: "backend" };
  }
  await Promise.resolve();
  return parseLimitedDemo(text);
}
