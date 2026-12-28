
export interface PrintColumn {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  width?: string;
}

export type PrintPaperSize = "A4" | "A5" | "A3";

export interface PrintDocumentOptions {
  title: string;
  documentNumber?: string;
  date?: string;
  subtitle?: string;
  columns: PrintColumn[];
  rows: Record<string, string | number | null | undefined>[];
  summary?: {
    label: string;
    value: string | number;
  }[];
  notes?: string;
  paperSize?: PrintPaperSize;
  orientation?: "portrait" | "landscape";
  compact?: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function printDocument(options: PrintDocumentOptions) {
  const printWindow = window.open("", "_blank", "width=1000,height=800");

  if (!printWindow) {
    alert("Please allow pop-ups to print this document.");
    return;
  }

  const {
    title,
    documentNumber,
    date,
    subtitle,
    columns,
    rows,
    summary,
    notes,
    paperSize = "A4",
    orientation = "portrait",
    compact = false,
  } = options;

  const tableHeaders = columns
    .map(
      (column) => `
        <th style="
          text-align: ${column.align ?? "left"};
          ${column.width ? `width: ${escapeHtml(column.width)};` : ""}
        ">
          ${escapeHtml(column.label)}
        </th>
      `,
    )
    .join("");

  const tableRows = rows
    .map(
      (row, index) => `
        <tr>
          <td class="row-number">${index + 1}</td>

          ${columns
            .map(
              (column) => `
                <td style="text-align: ${column.align ?? "left"}">
                  ${escapeHtml(row[column.key])}
                </td>
              `,
            )
            .join("")}
        </tr>
      `,
    )
    .join("");

  const summaryHtml = summary?.length
    ? `
      <div class="summary">
        ${summary
          .map(
            (item) => `
              <div class="summary-row">
                <span>${escapeHtml(item.label)}</span>
                <strong>${escapeHtml(item.value)}</strong>
              </div>
            `,
          )
          .join("")}
      </div>
    `
    : "";

  printWindow.document.open();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(title)}</title>

        <style>
          @page {
            size: ${paperSize} ${orientation};
            margin: ${compact ? "8mm" : "12mm"};
          }

          * {
            box-sizing: border-box;
          }

          html, body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 10pt;
            color: #222;
            line-height: 1.4;
          }

          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .document {
            width: 100%;
          }

          /* Document Header */

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 15px;
            padding-bottom: 10px;
            border-bottom: 1.5px solid #222;
            margin-bottom: 14px;
          }

          .company-name {
            font-size: 15pt;
            font-weight: 700;
            margin: 0 0 3px;
          }

          .company-details {
            color: #666;
            font-size: 9pt;
            line-height: 1.5;
          }

          .document-info {
            text-align: right;
            flex-shrink: 0;
          }

          .document-title {
            font-size: 14pt;
            font-weight: 700;
            margin: 0 0 5px;
            text-transform: uppercase;
          }

          .meta {
            color: #555;
            font-size: 9pt;
            line-height: 1.6;
          }

          .subtitle {
            margin: 0 0 12px;
            color: #666;
            font-size: 9pt;
          }

          /* Table */

          table {
            width: 100%;
            max-width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-top: 8px;
            font-size: 9pt;
          }

          thead {
            display: table-header-group;
          }

          th {
            background: #f1f1f1;
            font-weight: 700;
            border: 1px solid #ccc;
            padding: 6px 5px;
            text-align: left;
            overflow-wrap: anywhere;
          }

          td {
            border: 1px solid #ddd;
            padding: 5px;
            vertical-align: top;
            overflow-wrap: anywhere;
            word-break: normal;
          }

          tr {
            page-break-inside: avoid;
            break-inside: avoid;
          }

          .row-number {
            width: 30px;
            text-align: center;
            color: #777;
          }

          /* Summary */

          .summary {
            width: min(260px, 100%);
            margin: 15px 0 0 auto;
            font-size: 9pt;
          }

          .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            padding: 5px 0;
            border-bottom: 1px solid #ddd;
          }

          .summary-row strong {
            text-align: right;
          }

          .summary-row:last-child {
            font-size: 10pt;
            font-weight: 700;
            border-bottom: 1.5px solid #222;
          }

          /* Notes */

          .notes {
            margin-top: 18px;
            padding-top: 8px;
            border-top: 1px solid #ddd;
            font-size: 9pt;
            line-height: 1.5;
            overflow-wrap: anywhere;
          }

          /* Footer */

          .footer {
            margin-top: 25px;
            padding-top: 7px;
            border-top: 1px solid #ddd;
            display: flex;
            justify-content: space-between;
            gap: 10px;
            color: #777;
            font-size: 8pt;
          }

          @media print {
            body {
              width: 100%;
            }

            table {
              width: 100%;
            }

            thead {
              display: table-header-group;
            }

            tfoot {
              display: table-footer-group;
            }
          }
        </style>
      </head>

      <body>
        <main class="document">

          <header class="header">
            <div>
              <h1 class="company-name">
                Maliban Agency Deiyandara
              </h1>

              <div class="company-details">
                Business Management System<br />
                Official Business Document
              </div>
            </div>

            <div class="document-info">
              <h2 class="document-title">
                ${escapeHtml(title)}
              </h2>

              <div class="meta">
                ${
                  documentNumber
                    ? `<div>Document No: ${escapeHtml(documentNumber)}</div>`
                    : ""
                }

                ${
                  date
                    ? `<div>Date: ${escapeHtml(date)}</div>`
                    : ""
                }
              </div>
            </div>
          </header>

          ${
            subtitle
              ? `<p class="subtitle">${escapeHtml(subtitle)}</p>`
              : ""
          }

          <table>
            <thead>
              <tr>
                <th class="row-number">#</th>
                ${tableHeaders}
              </tr>
            </thead>

            <tbody>
              ${tableRows}
            </tbody>
          </table>

          ${summaryHtml}

          ${
            notes
              ? `<div class="notes">
                  <strong>Notes:</strong><br />
                  ${escapeHtml(notes)}
                </div>`
              : ""
          }

          <footer class="footer">
            <span>Generated by Business Management System</span>
            <span>Printed: ${escapeHtml(new Date().toLocaleString())}</span>
          </footer>

        </main>

        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };

          window.onafterprint = function () {
            window.close();
          };
        </script>

      </body>
    </html>
  `);

  printWindow.document.close();
}
