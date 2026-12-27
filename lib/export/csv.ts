const UTF8_BOM = "\uFEFF";
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export type GiaTriO = string | number | boolean | null | undefined;

/**
 * Chuẩn hóa một ô CSV theo RFC 4180 và trung hòa tấn công CSV/formula injection
 * khi mở tệp bằng Excel hoặc Google Sheets.
 */
export function thoatOCsv(value: GiaTriO): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean") {
    return value ? "Có" : "Không";
  }

  let text = value;
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function taoNoiDungCsv(
  tieuDeCot: readonly string[],
  cacDong: readonly (readonly GiaTriO[])[],
): string {
  const header = tieuDeCot.map(thoatOCsv).join(",");
  const rows = cacDong.map((dong) => dong.map(thoatOCsv).join(","));
  return `${UTF8_BOM}${[header, ...rows].join("\r\n")}\r\n`;
}

export function taoPhanHoiCsv(csvContent: string, tenTep: string): Response {
  const safeName = tenTep.replace(/[^a-zA-Z0-9._-]/g, "-");
  return new Response(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
