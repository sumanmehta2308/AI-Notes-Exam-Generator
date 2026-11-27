import PdfDocument from "pdfkit";

const writeValue = (doc, value) => {
  if (!value) {
    doc.fontSize(11).text("N/A");
    return;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      doc.fontSize(11).text("N/A");
      return;
    }
    value.forEach((item) => doc.fontSize(11).text(`- ${String(item)}`));
    return;
  }
  if (typeof value === "object") {
    doc.fontSize(10).text(JSON.stringify(value, null, 2));
    return;
  }
  doc.fontSize(11).text(String(value), { lineGap: 4 });
};

const writeSection = (doc, title, value) => {
  doc.moveDown();
  doc.fontSize(15).text(title, { underline: true });
  doc.moveDown(0.4);
  writeValue(doc, value);
};

export const buildNotesPdfBuffer = ({ notesData = {}, topic }) => {
  return new Promise((resolve, reject) => {
    try {
      const safeData =
        notesData && typeof notesData === "object" ? notesData : {};
      const doc = new PdfDocument({ margin: 40, size: "A4" });
      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      doc.fontSize(20).text("ExamNotes AI", { align: "center" });
      doc.moveDown();
      doc.fontSize(16).text(topic || "Generated Notes", { align: "center" });

      writeSection(doc, "Importance", safeData.importance);
      writeSection(doc, "Notes", safeData.notes);
      writeSection(doc, "Short Questions", safeData.shortQuestions);
      writeSection(doc, "Long Questions", safeData.longQuestions);
      writeSection(doc, "Diagram Question", safeData.diagramQuestion);
      writeSection(doc, "Mermaid Chart", safeData.mermaidChart);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
