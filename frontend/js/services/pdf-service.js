const textEncoder = new TextEncoder();
const pageWidth = 1275;
const pageHeight = 1650;
const hindiCategories = {
  Roads: "सड़कें", Streetlights: "स्ट्रीट लाइट", "Water supply": "जल आपूर्ति",
  Drainage: "जल निकासी", "Waste management": "कचरा प्रबंधन",
  "Public sanitation": "सार्वजनिक स्वच्छता", "Public buildings": "सार्वजनिक इमारतें", Other: "अन्य"
};
const hindiSeverities = { Low: "कम", Medium: "मध्यम", High: "उच्च", Critical: "गंभीर" };

function createPage() {
  const canvas = document.createElement("canvas");
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const context = canvas.getContext("2d");
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, pageWidth, pageHeight);
  context.textBaseline = "top";
  return { canvas, context, y: 0 };
}

function drawHeader(page, language, report, index) {
  const { context: ctx } = page;
  ctx.fillStyle = "#102C3C";
  ctx.fillRect(0, 0, pageWidth, 190);
  ctx.fillStyle = "#087F72";
  ctx.fillRect(0, 190, pageWidth, 10);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 42px 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  ctx.fillText("Nirikshan AI", 76, 46);
  ctx.font = "24px 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  ctx.fillText(language === "hi" ? "बोलें। निरीक्षण करें। कार्रवाई करें।" : "Speak. Inspect. Act.", 76, 103);
  ctx.fillStyle = "#C83F49";
  ctx.font = "700 19px 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  ctx.fillText(language === "hi" ? "उपयोगकर्ता रिपोर्ट — आधिकारिक प्रमाणपत्र नहीं" : "USER-GENERATED REPORT — NOT AN OFFICIAL CERTIFICATE", 76, 224);
  ctx.fillStyle = "#102C3C";
  ctx.font = "700 28px 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  ctx.fillText(`${report.id || "NIR-DRAFT"}${index ? ` · ${index + 1}` : ""}`, 76, 278);
  page.y = 335;
}

function wrapText(context, value, maxWidth) {
  const words = String(value || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawLabelValue(page, label, value, language) {
  if (value === undefined || value === null || String(value).trim() === "") return;
  const ctx = page.context;
  const font = "'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  ctx.font = `700 19px ${font}`;
  const labelText = `${label}:`;
  ctx.fillStyle = "#647984";
  ctx.fillText(labelText, 76, page.y);
  ctx.font = `22px ${font}`;
  const labelWidth = Math.min(ctx.measureText(labelText).width + 20, 350);
  ctx.fillStyle = "#19333F";
  const lines = wrapText(ctx, value, 1000 - labelWidth);
  lines.forEach((line, index) => ctx.fillText(line, 76 + labelWidth, page.y + index * 32));
  page.y += Math.max(42, lines.length * 32 + 10);
}

function ensureSpace(page, height, pages, language, report) {
  if (page.y + height <= pageHeight - 170) return page;
  page = createPage();
  drawHeader(page, language, report, pages.length);
  pages.push(page);
  return page;
}

function drawWrappedBlock(page, title, body, pages, language, report) {
  const font = "'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
  page = ensureSpace(page, 80, pages, language, report);
  page.context.font = `700 22px ${font}`;
  page.context.fillStyle = "#087F72";
  page.context.fillText(title, 76, page.y);
  page.y += 38;
  page.context.font = `22px ${font}`;
  page.context.fillStyle = "#19333F";
  const lines = wrapText(page.context, body, 1100);
  for (const line of lines) {
    page = ensureSpace(page, 36, pages, language, report);
    page.context.fillStyle = "#19333F";
    page.context.fillText(line, 76, page.y);
    page.y += 32;
  }
  page.y += 18;
  return page;
}

function canvasBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not render the PDF page.")), "image/jpeg", .9);
  });
}

function appendBytes(parts) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

async function buildPdf(canvases) {
  const imageBlobs = await Promise.all(canvases.map(canvasBlob));
  const objects = new Map();
  const pageRefs = [];
  const pageObjectStart = 3;
  for (let index = 0; index < imageBlobs.length; index += 1) {
    const pageObject = pageObjectStart + index * 3;
    const contentObject = pageObject + 1;
    const imageObject = pageObject + 2;
    pageRefs.push(`${pageObject} 0 R`);
    const stream = textEncoder.encode(`q\n612 0 0 792 0 0 cm\n/Im0 Do\nQ`);
    const imageBytes = new Uint8Array(await imageBlobs[index].arrayBuffer());
    objects.set(pageObject, textEncoder.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 ${imageObject} 0 R >> >> /Contents ${contentObject} 0 R >>`));
    objects.set(contentObject, appendBytes([textEncoder.encode(`<< /Length ${stream.length} >>\nstream\n`), stream, textEncoder.encode("\nendstream")]));
    objects.set(imageObject, appendBytes([
      textEncoder.encode(`<< /Type /XObject /Subtype /Image /Width ${pageWidth} /Height ${pageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`),
      imageBytes,
      textEncoder.encode("\nendstream")
    ]));
  }
  objects.set(1, textEncoder.encode("<< /Type /Catalog /Pages 2 0 R >>"));
  objects.set(2, textEncoder.encode(`<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pageRefs.length} >>`));
  const maxObject = Math.max(...objects.keys());
  const parts = [textEncoder.encode("%PDF-1.4\n")];
  const offsets = [0];
  let offset = parts[0].length;
  for (let id = 1; id <= maxObject; id += 1) {
    const wrapped = appendBytes([textEncoder.encode(`${id} 0 obj\n`), objects.get(id), textEncoder.encode("\nendobj\n")]);
    offsets[id] = offset;
    parts.push(wrapped);
    offset += wrapped.length;
  }
  const xrefOffset = offset;
  const xref = [`xref\n0 ${maxObject + 1}\n`, "0000000000 65535 f \n"];
  for (let id = 1; id <= maxObject; id += 1) xref.push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  xref.push(`trailer\n<< /Size ${maxObject + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  parts.push(textEncoder.encode(xref.join("")));
  return new Blob(parts, { type: "application/pdf" });
}

export async function downloadReportPdf(report, language = "en") {
  if (!report || !report.id) throw new Error("Save the report before exporting a PDF.");
  const pages = [createPage()];
  drawHeader(pages[0], language, report, 0);
  const labels = language === "hi"
    ? { type: "रिपोर्ट प्रकार", date: "निरीक्षण तिथि", reporter: "निरीक्षक / रिपोर्टकर्ता", organization: "संस्था", category: "श्रेणी", issue: "समस्या", location: "स्थान", landmark: "नज़दीकी पहचान", severity: "सुझाई गंभीरता", verifiedSeverity: "पर्यवेक्षक द्वारा सत्यापित गंभीरता", verification: "सत्यापन", action: "अनुशंसित कार्य", safety: "सुरक्षा अवलोकन", description: "निरीक्षण विवरण", evidence: "फ़ोटो प्रमाण", footer: "उपयोगकर्ता द्वारा तैयार रिपोर्ट — आधिकारिक प्रमाणपत्र नहीं" }
    : { type: "Report type", date: "Inspection date", reporter: "Inspector / reporter", organization: "Organization", category: "Category", issue: "Issue", location: "Location", landmark: "Landmark", severity: "Suggested severity", verifiedSeverity: "Supervisor-verified severity", verification: "Verification", action: "Recommended action", safety: "Safety observation", description: "Observation details", evidence: "Photo evidence", footer: "User-generated report — not an official certificate" };
  const values = [
    [labels.type, report.type === "complaint" ? (language === "hi" ? "नागरिक शिकायत" : "Citizen complaint") : (language === "hi" ? "निरीक्षण रिपोर्ट" : "Inspection report")],
    [labels.date, new Date(report.createdAt || report.inspectionDate).toLocaleString(language === "hi" ? "hi-IN" : "en-IN")],
    [labels.reporter, report.inspectorName || report.reporterName],
    [labels.organization, report.organization],
    [labels.category, language === "hi" ? (hindiCategories[report.category] || report.category) : report.category],
    [labels.issue, report.issue],
    [labels.location, report.location],
    [language === "hi" ? "निर्देशांक" : "Coordinates", report.coordinates?.label],
    [labels.landmark, report.landmark],
    [labels.severity, `${language === "hi" ? (hindiSeverities[report.severity] || report.severity || "मध्यम") : (report.severity || "Medium")} — ${language === "hi" ? "सुझाव; सत्यापित नहीं" : "suggested; not verified"}`],
    [labels.verifiedSeverity, report.severityVerified
      ? (language === "hi" ? hindiSeverities[report.verifiedSeverity] || report.verifiedSeverity : report.verifiedSeverity)
      : ""],
    [labels.verification, report.severityVerified
      ? (language === "hi" ? "पर्यवेक्षक द्वारा सत्यापित" : "Supervisor verified")
      : (language === "hi" ? "अभी सत्यापित नहीं" : "Not verified")]
  ];
  let page = pages[0];
  for (const [label, value] of values) {
    page = ensureSpace(page, 60, pages, language, report);
    drawLabelValue(page, label, value, language);
  }
  for (const key of ["description", "safetyObservation", "recommendedAction"]) {
    const body = report[key];
    if (!body) continue;
    const label = key === "description" ? labels.description : key === "safetyObservation" ? labels.safety : labels.action;
    page = drawWrappedBlock(page, label, body, pages, language, report);
  }
  if (report.evidence?.length) {
    page = drawWrappedBlock(page, labels.evidence, `${report.evidence.length}`, pages, language, report);
    for (const photo of report.evidence.slice(0, 4)) {
      if (!photo.dataUrl) continue;
      page = ensureSpace(page, 300, pages, language, report);
      const image = new Image();
      image.src = photo.dataUrl;
      await image.decode();
      const ratio = Math.min(500 / image.width, 250 / image.height);
      page.context.drawImage(image, 76, page.y, image.width * ratio, image.height * ratio);
      page.y += image.height * ratio + 16;
    }
  }
  for (const documentPage of pages) {
    const ctx = documentPage.context;
    ctx.strokeStyle = "#DCE6EA";
    ctx.beginPath();
    ctx.moveTo(76, pageHeight - 110);
    ctx.lineTo(pageWidth - 76, pageHeight - 110);
    ctx.stroke();
    ctx.fillStyle = "#647984";
    ctx.font = "18px 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";
    ctx.fillText(labels.footer, 76, pageHeight - 84);
    ctx.fillText(language === "hi" ? "हस्ताक्षर स्थान" : "Signature placeholder", pageWidth - 310, pageHeight - 84);
  }
  const blob = await buildPdf(pages.map(item => item.canvas));
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${report.id}.pdf`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return blob;
}
