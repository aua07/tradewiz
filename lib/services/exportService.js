import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx-js-style';

export class ExportService {
  static generateCSV(data) {
    // Convert data to CSV format
    const csvContent = [
      // Headers
      ['HS Code', 'Reporter', 'Date', 'Quantity', 'Unit', 'Value (USD)', 'Unit Price (USD)', 'Status', 'Risk Score'].join(','),
      // Data rows
      ...data.map(row => [
        row.hs_code,
        row.reporter,
        row.shipment_date,
        row.quantity,
        row.quantity_unit,
        row.declared_value_usd,
        (row.declared_value_usd / row.quantity_standard).toFixed(2),
        row.status,
        row.composite_score.toFixed(2)
      ].join(','))
    ].join('\\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'analysis_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  static generatePDF(data, stats) {
    const pdf = new jsPDF();
    let y = 20;

    // Title
    pdf.setFontSize(16);
    pdf.text('Trade Analysis Report', 20, y);
    y += 15;

    // Summary statistics
    pdf.setFontSize(12);
    pdf.text('Summary Statistics', 20, y);
    y += 10;

    pdf.setFontSize(10);
    pdf.text([
      `Sample Size: ${stats.sample_count}`,
      `Median Price: $${stats.median.toFixed(2)}`,
      `Mean Price: $${stats.mean.toFixed(2)}`,
      `Standard Deviation: $${stats.stddev.toFixed(2)}`,
      `Price Range: $${stats.p25.toFixed(2)} - $${stats.p75.toFixed(2)}`
    ], 30, y);
    y += 35;

    // Table header
    const headers = ['HS Code', 'Date', 'Unit Price', 'Status', 'Risk Score'];
    const headerWidths = [30, 30, 30, 30, 30];
    
    pdf.setFillColor(240, 240, 240);
    pdf.rect(20, y - 5, 150, 8, 'F');
    headers.forEach((header, i) => {
      pdf.text(header, 20 + (i * 30), y);
    });
    y += 10;

    // Table data
    pdf.setFontSize(9);
    data.forEach(row => {
      const unitPrice = (row.declared_value_usd / row.quantity_standard).toFixed(2);
      pdf.text([
        row.hs_code,
        row.shipment_date,
        `$${unitPrice}`,
        row.status,
        row.composite_score.toFixed(2)
      ].map(String), 20, y);
      y += 7;

      if (y > 270) { // Add new page if near bottom
        pdf.addPage();
        y = 20;
      }
    });

    // Save PDF
    pdf.save('analysis_report.pdf');
  }

  static generateExcel(data, stats) {
    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    
    // Summary sheet
    const summaryData = [
      ['Trade Analysis Summary'],
      [],
      ['Metric', 'Value'],
      ['Sample Size', stats.sample_count],
      ['Median Price', `$${stats.median.toFixed(2)}`],
      ['Mean Price', `$${stats.mean.toFixed(2)}`],
      ['Standard Deviation', `$${stats.stddev.toFixed(2)}`],
      ['25th Percentile', `$${stats.p25.toFixed(2)}`],
      ['75th Percentile', `$${stats.p75.toFixed(2)}`]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

    // Style the summary sheet
    const titleStyle = {
      font: { bold: true, sz: 14 },
      alignment: { horizontal: 'center' }
    };
    const headerStyle = {
      font: { bold: true },
      fill: { fgColor: { rgb: 'CCCCCC' } }
    };

    summaryWs['A1'] = { v: 'Trade Analysis Summary', s: titleStyle };
    summaryWs['A3'] = { v: 'Metric', s: headerStyle };
    summaryWs['B3'] = { v: 'Value', s: headerStyle };

    // Data sheet
    const headers = [
      'HS Code',
      'Reporter',
      'Date',
      'Quantity',
      'Unit',
      'Value (USD)',
      'Unit Price (USD)',
      'Status',
      'Risk Score'
    ];

    const wsData = [
      headers,
      ...data.map(row => [
        row.hs_code,
        row.reporter,
        row.shipment_date,
        row.quantity,
        row.quantity_unit,
        row.declared_value_usd,
        (row.declared_value_usd / row.quantity_standard).toFixed(2),
        row.status,
        row.composite_score.toFixed(2)
      ])
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Analysis Data');

    // Style the data sheet
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let col = range.s.c; col <= range.e.c; col++) {
      const addr = XLSX.utils.encode_cell({ r: 0, c: col });
      ws[addr].s = headerStyle;
    }

    // Auto-size columns
    const colWidths = headers.map(h => ({ wch: Math.max(h.length, 10) }));
    ws['!cols'] = colWidths;

    // Save workbook
    XLSX.writeFile(wb, 'analysis_report.xlsx');
  }
}