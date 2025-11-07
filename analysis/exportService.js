import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export class ExportService {
  static async exportToCSV(data, filename = 'export.csv') {
    // Convert data to CSV format
    const csvContent = this.convertToCSV(data);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, filename);
  }

  static async exportToPDF(data, filename = 'export.pdf') {
    const doc = new jsPDF();
    
    // Convert data to table format
    const tableData = this.convertToTableData(data);
    doc.autoTable({
      head: [tableData.headers],
      body: tableData.rows,
      margin: { top: 10 },
      styles: { overflow: 'linebreak' },
      columnStyles: { 
        0: { cellWidth: 30 },
        1: { cellWidth: 'auto' }
      }
    });

    doc.save(filename);
  }

  static async exportToExcel(data, filename = 'export.xlsx') {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    XLSX.writeFile(wb, filename);
  }

  // Helper methods
  static convertToCSV(data) {
    if (!Array.isArray(data) || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => 
          JSON.stringify(row[header] ?? '')
        ).join(',')
      )
    ];
    
    return csvRows.join('\n');
  }

  static convertToTableData(data) {
    if (!Array.isArray(data) || data.length === 0) {
      return { headers: [], rows: [] };
    }

    const headers = Object.keys(data[0]);
    const rows = data.map(row => 
      headers.map(header => row[header] ?? '')
    );

    return { headers, rows };
  }

  static downloadBlob(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}