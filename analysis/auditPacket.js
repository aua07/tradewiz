const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { drawScoreBar, drawBoxPlot, drawComparisonBars } = require('./pdfCharts');

/**
 * Generates an audit packet PDF for an invoice analysis
 * @param {string} invoiceId - Invoice ID to generate audit packet for
 * @param {string} outputDir - Directory to save PDF in
 * @returns {Promise<{path: string}>} Path to generated PDF
 */
async function generatePDF(invoiceId, outputDir) {
  if (!invoiceId) throw new Error('Invoice ID required');
  
  // Set up paths
  if (!outputDir) {
    outputDir = path.join(process.env.USERPROFILE || '.', 'Documents', 'TradeWiz Audit Packets');
  }
  
  // Ensure output directory exists
  fs.mkdirSync(outputDir, { recursive: true });

  // Generate unique filename with timestamp
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseFilename = `${invoiceId}_${timestamp}.pdf`;
  const outPath = path.join(outputDir, baseFilename);

  // Create PDF document
  const doc = new PDFDocument({
    size: 'A4',
    margin: 50,
    bufferPages: true
  });

  // Pipe output to file
  const stream = fs.createWriteStream(outPath);
  doc.pipe(stream);

  try {
    // Add header
    doc.fontSize(24)
       .text('TradeWiz Audit Report', { align: 'center' })
       .moveDown();

    // Add metadata
    doc.fontSize(12)
       .text(`Invoice ID: ${invoiceId}`)
       .text(`Generated: ${new Date().toLocaleString()}`)
       .text(`Report Version: 1.0`)
       .moveDown(2);

    // Invoice Details Section
    doc.fontSize(16)
       .fillColor('#1976D2')
       .text('Invoice Details')
       .moveDown()
       .fontSize(12)
       .fillColor('#000000');

    // TODO: Add invoice details from database

    // Analysis Results Section
    doc.addPage()
       .fontSize(16)
       .fillColor('#1976D2')
       .text('Analysis Results')
       .moveDown()
       .fontSize(12)
       .fillColor('#000000');

    // Add composite risk score
    drawScoreBar(doc, 50, doc.y, 300, 20, 0.75, 'Composite Risk Score', '#F44336');
    doc.moveDown(2);

    // Price Fairness Model results
    doc.fontSize(14)
       .text('Price Fairness Analysis')
       .moveDown();

    // Add box plot of price distribution
    const mockStats = { p05: 10, p25: 20, median: 30, p75: 40, p95: 50 };
    drawBoxPlot(doc, 50, doc.y, 300, 60, mockStats, 25, 'Price Distribution (USD/kg)');
    doc.moveDown(3);

    // Partner Comparison Model results
    doc.fontSize(14)
       .text('Partner Country Comparison')
       .moveDown();

    // Add comparison bars
    drawComparisonBars(doc, 50, doc.y, 300, 60, 100000, 120000, 'Trade Value Comparison (USD)');
    doc.moveDown(2);

    // UN Comtrade Data Section
    doc.addPage()
       .fontSize(16)
       .fillColor('#1976D2')
       .text('Trade Data Sources')
       .moveDown()
       .fontSize(12)
       .fillColor('#000000')
       .text('Data provided by UN Comtrade Database')
       .moveDown();

    // Add footer to all pages
    let pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.fontSize(8)
         .fillColor('#666666')
         .text(
           `TradeWiz Audit Report - Page ${i + 1} of ${pages.count}`,
           50,
           doc.page.height - 50,
           { align: 'center' }
         );
    }

    // Finalize the PDF
    doc.end();

    // Wait for writing to finish
    await new Promise((resolve, reject) => {
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    return { path: outPath };
  } catch (err) {
    // Clean up on error
    stream.end();
    if (fs.existsSync(outPath)) {
      fs.unlinkSync(outPath);
    }
    throw err;
  }
}

module.exports = { generatePDF };
