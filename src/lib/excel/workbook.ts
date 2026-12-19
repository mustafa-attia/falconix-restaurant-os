import ExcelJS from "exceljs";
import { money } from "@/lib/money";

export async function buildWorkbook(input: {
  title: string;
  locale: "en" | "ar";
  currency: string;
  sheets: {
    name: string;
    columns: { header: string; key: string; width?: number }[];
    rows: Record<string, string | number | Date | null | undefined>[];
    totals?: Record<string, string | number>;
  }[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "FalconiX Restaurant OS";
  workbook.created = new Date();

  for (const sheet of input.sheets) {
    const ws = workbook.addWorksheet(sheet.name);
    ws.columns = sheet.columns.map((column) => ({
      header: column.header,
      key: column.key,
      width: column.width ?? 18,
    }));
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B1F3A" },
    };
    sheet.rows.forEach((row) => ws.addRow(row));
    if (sheet.totals) {
      ws.addRow({});
      ws.addRow({ [sheet.columns[0].key]: input.locale === "ar" ? "الإجمالي" : "Totals", ...sheet.totals });
    }
  }

  const summary = workbook.addWorksheet(input.locale === "ar" ? "ملخص" : "Summary");
  summary.addRow([input.title]);
  summary.addRow([input.locale === "ar" ? "العملة" : "Currency", input.currency]);
  summary.addRow([input.locale === "ar" ? "التاريخ" : "Generated", new Date().toISOString()]);
  summary.getRow(1).font = { bold: true, size: 14 };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export function sumColumn(rows: { amount?: string | number }[]) {
  return rows
    .reduce((acc, row) => acc.plus(row.amount ?? 0), money(0))
    .toFixed(2);
}
