// Usage: bun scripts/worklog.mjs
// Reads docs/worklog.csv (UTF-8) and writes docs/worklog.xlsx (sheet "Nhật ký") using exceljs:
// bold header, frozen header row, autofilter, wrapped text, column widths.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = path.join(root, "docs", "worklog.csv");
const xlsxPath = path.join(root, "docs", "worklog.xlsx");

// Minimal RFC 4180 parser (quoted fields, "" escapes, newlines inside quotes).
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ""));
};

let csv = fs.readFileSync(csvPath, "utf8");
if (csv.charCodeAt(0) === 0xfeff) csv = csv.slice(1);
const rows = parseCsv(csv);
const nCols = rows[0].length;

const wb = new ExcelJS.Workbook();
const ws = wb.addWorksheet("Nhật ký", { views: [{ state: "frozen", ySplit: 1 }] });
const maxWidth = [12, 16, 11, 12, 34, 60, 50, 40, 36, 40];

ws.columns = Array.from({ length: nCols }, (_, c) => {
  const longest = Math.max(...rows.map((r) => Math.max(...String(r[c] ?? "").split("\n").map((l) => l.length))));
  return { width: Math.min(Math.max(longest + 2, 10), maxWidth[c] ?? 40) };
});

rows.forEach((r, i) => {
  const row = ws.addRow(Array.from({ length: nCols }, (_, c) => String(r[c] ?? "")));
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.numFmt = "@"; // keep text as-is (dates, hashes)
    cell.alignment = { vertical: i === 0 ? "middle" : "top", wrapText: true };
    if (i === 0) {
      cell.font = { bold: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7EEF7" } };
    }
  });
});
ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: nCols } };

await wb.xlsx.writeFile(xlsxPath);
console.log(`Đã ghi ${xlsxPath} (${rows.length - 1} dòng)`);
