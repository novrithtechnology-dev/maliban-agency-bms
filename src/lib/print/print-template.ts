
export interface PrintColumn {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  width?: string;
}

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
  } = options;

  const tableHeaders = columns
    .map(
      (column) => `
        <th
          style="
            text-align: ${column.align ?? "left"};
            ${column.width ? `width: ${column.width};` : ""}
          "
        >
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
            size: A4 portrait;
            margin: 15mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            font-family: Arial, Helvetica, sans-serif;
            color: #222;
            font-size: 12px;
          }

          .document {
            width: 100%;
          }

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            padding-bottom: 18px;
            border-bottom: 2px solid #222;
            margin-bottom: 22px;
          }

          .company-name {
            font-size: 22px;
            font-weight: 700;
            margin: 0 0 5px;
          }

          .company-details {
            color: #666;
            font-size: 11px;
            line-height: 1.6;
          }

          .document-info {
            text-align: right;
          }

          .document-title {
            font-size: 20px;
            font-weight: 700;
            margin: 0 0 10px;
            text-transform: uppercase;
          }

          .meta {
            color: #555;
            line-height: 1.8;
          }

          .subtitle {
            margin: -10px 0 18px;
            color: #666;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
          }

          thead {
            display: table-header-group;
          }

          th {
            background: #f1f1f1;
            font-weight: 700;
            border: 1px solid #ccc;
            padding: 9px 7px;
          }

          td {
            border: 1px solid #ddd;
            padding: 8px 7px;
            vertical-align: top;
          }

          tr {
            page-break-inside: avoid;
          }

          .row-number {
            width: 35px;
            text-align: center;
            color: #777;
          }

          .summary {
            width: 280px;
            margin: 20px 0 0 auto;
          }

          .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            padding: 7px 0;
            border-bottom: 1px solid #ddd;
          }

          .summary-row:last-child {
            font-size: 14px;
            font-weight: 700;
            border-bottom: 2px solid #222;
          }

          .notes {
            margin-top: 25px;
            padding-top: 12px;
            border-top: 1px solid #ddd;
            line-height: 1.6;
          }

          .footer {
            margin-top: 35px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            display: flex;
            justify-content: space-between;
            color: #777;
            font-size: 10px;
          }

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>

      <body>
        <main class="document">
          <header class="header">
            <div>
              <h1 class="company-name">Maliban Agency Deiyandara</h1>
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
              ? `<div class="notes"><strong>Notes:</strong><br />${escapeHtml(notes)}</div>`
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
