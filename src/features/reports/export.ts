import type { ReportData } from "@/features/reports/queries";
import type { DateFormatPreference } from "@/types/database.types";
import { formatDateID, formatIDR } from "@/lib/format";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function xmlCell(value: string | number, type: "String" | "Number" = "String", styleId?: string) {
  const styleAttr = styleId ? ` ss:StyleID="${styleId}"` : "";
  const content = type === "Number" ? String(value) : escapeXml(String(value));
  return `<Cell${styleAttr}><Data ss:Type="${type}">${content}</Data></Cell>`;
}

export function exportReportToExcel(
  report: ReportData,
  dateFormat: DateFormatPreference = "dd MMM yyyy"
) {
  const summaryRows = [
    `<Row>${xmlCell("DomTrack - Laporan Keuangan", "String", "Title")}</Row>`,
    `<Row>${xmlCell("Periode", "String", "Header")}${xmlCell(report.rangeLabel)}</Row>`,
    `<Row>${xmlCell("Rentang Tanggal", "String", "Header")}${xmlCell(`${formatDateID(report.startDate, dateFormat)} s.d. ${formatDateID(report.endDate, dateFormat)}`)}</Row>`,
    `<Row>${xmlCell("Jumlah Transaksi", "String", "Header")}${xmlCell(report.transactionCount, "Number")}</Row>`,
    `<Row/>`,
    `<Row>${xmlCell("Ringkasan", "String", "Header")}${xmlCell("Nominal (IDR)", "String", "Header")}</Row>`,
    `<Row>${xmlCell("Total Pemasukan")}${xmlCell(report.totalIncome, "Number", "Money")}</Row>`,
    `<Row>${xmlCell("Total Pengeluaran")}${xmlCell(report.totalExpense, "Number", "Money")}</Row>`,
    `<Row>${xmlCell("Arus Kas Bersih", "String", "Bold")}${xmlCell(report.netCashflow, "Number", "MoneyBold")}</Row>`,
    `<Row/>`,
    `<Row>${xmlCell(`Perbandingan (${report.previousRangeLabel})`, "String", "Header")}${xmlCell("Nominal (IDR)", "String", "Header")}</Row>`,
    `<Row>${xmlCell("Pemasukan Periode Lalu")}${xmlCell(report.previousIncome, "Number", "Money")}</Row>`,
    `<Row>${xmlCell("Pengeluaran Periode Lalu")}${xmlCell(report.previousExpense, "Number", "Money")}</Row>`,
    `<Row>${xmlCell("Arus Kas Bersih Periode Lalu")}${xmlCell(report.previousNetCashflow, "Number", "Money")}</Row>`,
  ].join("");

  const categoryRows = [
    `<Row>${xmlCell("Jenis", "String", "Header")}${xmlCell("Kategori", "String", "Header")}${xmlCell("Jumlah Transaksi", "String", "Header")}${xmlCell("Nominal (IDR)", "String", "Header")}${xmlCell("Persentase (%)", "String", "Header")}</Row>`,
    ...report.expenseByCategory.map(
      (item) =>
        `<Row>${xmlCell("Pengeluaran")}${xmlCell(item.name)}${xmlCell(item.count, "Number")}${xmlCell(item.total, "Number", "Money")}${xmlCell(Number(item.percentage.toFixed(1)), "Number")}</Row>`
    ),
    ...report.incomeByCategory.map(
      (item) =>
        `<Row>${xmlCell("Pemasukan")}${xmlCell(item.name)}${xmlCell(item.count, "Number")}${xmlCell(item.total, "Number", "Money")}${xmlCell(Number(item.percentage.toFixed(1)), "Number")}</Row>`
    ),
  ].join("");

  const txRows = [
    `<Row>${xmlCell("Tanggal", "String", "Header")}${xmlCell("Judul", "String", "Header")}${xmlCell("Jenis", "String", "Header")}${xmlCell("Kategori", "String", "Header")}${xmlCell("Dompet", "String", "Header")}${xmlCell("Nominal (IDR)", "String", "Header")}${xmlCell("Catatan", "String", "Header")}</Row>`,
    ...report.transactions.map(
      (tx) =>
        `<Row>${xmlCell(formatDateID(tx.transaction_date, dateFormat))}${xmlCell(tx.title)}${xmlCell(tx.type === "income" ? "Pemasukan" : "Pengeluaran")}${xmlCell(tx.category_name)}${xmlCell(tx.account_name)}${xmlCell(tx.amount, "Number", "Money")}${xmlCell(tx.note ?? "")}</Row>`
    ),
  ].join("");

  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Title"><Font ss:Bold="1" ss:Size="13"/></Style>
  <Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#C1E8FF" ss:Pattern="Solid"/></Style>
  <Style ss:ID="Bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="Money"><NumberFormat ss:Format="#,##0"/></Style>
  <Style ss:ID="MoneyBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0"/></Style>
 </Styles>
 <Worksheet ss:Name="Ringkasan"><Table>${summaryRows}</Table></Worksheet>
 <Worksheet ss:Name="Rincian Kategori"><Table>${categoryRows}</Table></Worksheet>
 <Worksheet ss:Name="Daftar Transaksi"><Table>${txRows}</Table></Worksheet>
</Workbook>`;

  const blob = new Blob([workbook], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `DomTrack-Laporan-${report.period}-${report.startDate}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToPDF(
  report: ReportData,
  dateFormat: DateFormatPreference = "dd MMM yyyy"
) {
  const expenseCatRows =
    report.expenseByCategory.length > 0
      ? report.expenseByCategory
          .map(
            (item) => `<tr>
              <td>${escapeHtml(item.name)}</td>
              <td class="num">${item.count}x</td>
              <td class="num">${item.percentage.toFixed(1)}%</td>
              <td class="num neg">-${escapeHtml(formatIDR(item.total))}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" class="muted">Tidak ada transaksi pengeluaran.</td></tr>`;

  const incomeCatRows =
    report.incomeByCategory.length > 0
      ? report.incomeByCategory
          .map(
            (item) => `<tr>
              <td>${escapeHtml(item.name)}</td>
              <td class="num">${item.count}x</td>
              <td class="num">${item.percentage.toFixed(1)}%</td>
              <td class="num pos">+${escapeHtml(formatIDR(item.total))}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" class="muted">Tidak ada transaksi pemasukan.</td></tr>`;

  const txTableRows =
    report.transactions.length > 0
      ? report.transactions
          .map(
            (tx) => `<tr>
              <td>${escapeHtml(formatDateID(tx.transaction_date, dateFormat))}</td>
              <td><strong>${escapeHtml(tx.title)}</strong>${tx.note ? `<div class="note">${escapeHtml(tx.note)}</div>` : ""}</td>
              <td>${escapeHtml(tx.category_name)}</td>
              <td>${escapeHtml(tx.account_name)}</td>
              <td class="num ${tx.type === "income" ? "pos" : "neg"}">${tx.type === "income" ? "+" : "-"}${escapeHtml(formatIDR(tx.amount))}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="5" class="muted">Tidak ada transaksi pada periode ini.</td></tr>`;

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Keuangan DomTrack - ${escapeHtml(report.rangeLabel)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #171717; margin: 0; padding: 24px; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #171717; padding-bottom: 12px; margin-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    .badge { display: inline-block; background: #C1E8FF; border: 2px solid #171717; padding: 2px 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; margin-bottom: 6px; }
    .muted { color: #54524c; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .card { border: 2px solid #171717; padding: 12px; }
    .card-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #54524c; }
    .card-value { font-family: Consolas, monospace; font-size: 18px; font-weight: 800; margin-top: 4px; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; margin: 20px 0 8px; border-left: 4px solid #C1E8FF; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #171717; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #EFECE3; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
    .num { text-align: right; font-family: Consolas, monospace; white-space: nowrap; }
    .pos { color: #1f6e4e; font-weight: 700; }
    .neg { color: #b53d2a; font-weight: 700; }
    .note { font-size: 10px; color: #54524c; margin-top: 2px; }
    .footer { margin-top: 24px; border-top: 1px solid #ccc; padding-top: 8px; font-size: 10px; color: #54524c; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="badge">Laporan DomTrack</div>
      <div class="brand">Laporan Keuangan</div>
      <div class="muted">Periode: <strong>${escapeHtml(report.rangeLabel)}</strong> (${escapeHtml(formatDateID(report.startDate, dateFormat))} s.d. ${escapeHtml(formatDateID(report.endDate, dateFormat))})</div>
    </div>
    <div style="text-align:right">
      <div class="muted">Total Transaksi: <strong>${report.transactionCount}</strong></div>
      <div class="muted">Transfer antardompet dikecualikan</div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-label">Arus Kas Bersih</div>
      <div class="card-value ${report.netCashflow >= 0 ? "pos" : "neg"}">${report.netCashflow >= 0 ? "+" : "-"}${escapeHtml(formatIDR(Math.abs(report.netCashflow)))}</div>
    </div>
    <div class="card">
      <div class="card-label">Total Pemasukan</div>
      <div class="card-value pos">+${escapeHtml(formatIDR(report.totalIncome))}</div>
    </div>
    <div class="card">
      <div class="card-label">Total Pengeluaran</div>
      <div class="card-value neg">-${escapeHtml(formatIDR(report.totalExpense))}</div>
    </div>
  </div>

  <h2>Rincian Kategori Pengeluaran</h2>
  <table>
    <thead><tr><th>Kategori</th><th class="num">Transaksi</th><th class="num">Porsi</th><th class="num">Total</th></tr></thead>
    <tbody>${expenseCatRows}</tbody>
  </table>

  <h2>Rincian Kategori Pemasukan</h2>
  <table>
    <thead><tr><th>Kategori</th><th class="num">Transaksi</th><th class="num">Porsi</th><th class="num">Total</th></tr></thead>
    <tbody>${incomeCatRows}</tbody>
  </table>

  <h2>Daftar Transaksi</h2>
  <table>
    <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Kategori</th><th>Dompet</th><th class="num">Nominal</th></tr></thead>
    <tbody>${txTableRows}</tbody>
  </table>

  <div class="footer">
    <span>Dicetak dari DomTrack Personal Finance</span>
    <span>Periode ${escapeHtml(report.rangeLabel)}</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 500);
  };

  iframe.contentWindow.onafterprint = cleanup;
  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 150);
}
