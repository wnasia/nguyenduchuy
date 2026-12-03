// Usage: bun scripts/worklog.mjs
// Reads docs/worklog.csv (UTF-8) and writes docs/worklog.xlsx (sheet "Nhật ký").
// The `xlsx` community build only writes widths + AutoFilter, so bold header, freeze pane and
// wrap text are applied by patching the generated .xlsx (a zip) using Node's built-in zlib.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = path.join(root, "docs", "worklog.csv");
const xlsxPath = path.join(root, "docs", "worklog.xlsx");

// ---------- CSV -> workbook ----------
let csv = fs.readFileSync(csvPath, "utf8");
if (csv.charCodeAt(0) === 0xfeff) csv = csv.slice(1);
const src = XLSX.read(csv, { type: "string", raw: true });
const rows = XLSX.utils.sheet_to_json(src.Sheets[src.SheetNames[0]], { header: 1, raw: true, defval: "" });
const ws = XLSX.utils.aoa_to_sheet(rows);
const nCols = rows[0].length;
const nRows = rows.length;
const colName = (i) => String.fromCharCode(65 + i); // up to 26 columns is plenty here

const maxWidth = [12, 16, 11, 12, 34, 60, 50, 40, 36, 40];
ws["!cols"] = Array.from({ length: nCols }, (_, c) => {
  const longest = Math.max(...rows.map((r) => Math.max(...String(r[c] ?? "").split("\n").map((l) => l.length))));
  return { wch: Math.min(Math.max(longest + 2, 10), maxWidth[c] ?? 40) };
});
ws["!autofilter"] = { ref: `A1:${colName(nCols - 1)}${nRows}` };
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Nhật ký");
const base = Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));

// ---------- minimal zip read/write ----------
const readZip = (buf) => {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = [];
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + csize);
    files.push({ name, data: method === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw) });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
};

const writeZip = (files) => {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, "utf8");
    const comp = zlib.deflateRawSync(data);
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    parts.push(local, nameBuf, comp);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(comp.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const cdBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cdBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cdBuf, end]);
};

// ---------- patch: styles, freeze pane, header style ----------
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7EEF7"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2">
<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

const files = readZip(base);
for (const f of files) {
  if (f.name === "xl/styles.xml") f.data = Buffer.from(STYLES, "utf8");
  if (f.name === "xl/worksheets/sheet1.xml") {
    let x = f.data.toString("utf8");
    x = x.replace(
      /<sheetView workbookViewId="0"\/>/,
      '<sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>'
    );
    // header cells -> style 1 (bold); every other cell -> style 0 (wrap, top aligned)
    x = x.replace(/<c r="([A-Z]+)(\d+)"/g, (_, col, row) => `<c r="${col}${row}" s="${row === "1" ? 1 : 0}"`);
    x = x.replace(/<ignoredErrors>.*?<\/ignoredErrors>/, "");
    f.data = Buffer.from(x, "utf8");
  }
}
fs.writeFileSync(xlsxPath, writeZip(files));
console.log(`Đã ghi ${xlsxPath} (${nRows - 1} dòng)`);
