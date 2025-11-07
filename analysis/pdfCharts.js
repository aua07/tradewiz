const PDFDocument = require('pdfkit');

/**
 * Creates a simple horizontal bar chart
 * @param {PDFKit.PDFDocument} doc - The PDF document
 * @param {number} x - Starting x position
 * @param {number} y - Starting y position
 * @param {number} width - Chart width
 * @param {number} height - Chart height
 * @param {number} value - Value between 0 and 1
 * @param {string} label - Chart label
 * @param {string} barColor - Color for the bar
 */
function drawScoreBar(doc, x, y, width, height, value, label, barColor = '#4CAF50') {
    // Draw background bar
    doc.save()
       .rect(x, y, width, height)
       .fillAndStroke('#E0E0E0', '#BDBDBD');

    // Draw value bar
    const barWidth = Math.max(0, Math.min(width * value, width));
    doc.rect(x, y, barWidth, height)
       .fillAndStroke(barColor);

    // Add label
    doc.fillColor('#000000')
       .fontSize(10)
       .text(label, x + width + 10, y + (height / 2) - 5);

    // Add percentage
    doc.fillColor('#000000')
       .fontSize(9)
       .text(`${Math.round(value * 100)}%`, x + 5, y + (height / 2) - 4);

    doc.restore();
}

/**
 * Creates a box plot
 * @param {PDFKit.PDFDocument} doc - The PDF document
 * @param {number} x - Starting x position
 * @param {number} y - Starting y position
 * @param {number} width - Chart width
 * @param {number} height - Chart height
 * @param {Object} stats - Statistics object containing p25, median, p75, etc.
 * @param {number} value - The value to highlight
 * @param {string} label - Chart label
 */
function drawBoxPlot(doc, x, y, width, height, stats, value, label) {
    if (!stats || !stats.p25 || !stats.median || !stats.p75) {
        doc.fontSize(10)
           .text('Insufficient data for box plot', x, y + (height / 2) - 5);
        return;
    }

    const scale = (v) => {
        const min = stats.p05 || stats.p10 || stats.p25 * 0.5;
        const max = stats.p95 || stats.p90 || stats.p75 * 1.5;
        return x + ((v - min) / (max - min)) * width;
    };

    // Draw box
    const x25 = scale(stats.p25);
    const x75 = scale(stats.p75);
    const xMedian = scale(stats.median);
    
    doc.save()
       // Draw whiskers
       .moveTo(x, y + height/2)
       .lineTo(x + width, y + height/2)
       .stroke('#BDBDBD')
       
       // Draw box
       .rect(x25, y + height/4, x75 - x25, height/2)
       .fillAndStroke('#E3F2FD', '#2196F3')
       
       // Draw median line
       .moveTo(xMedian, y + height/4)
       .lineTo(xMedian, y + height*3/4)
       .stroke('#1565C0');

    // Draw value marker if within range
    const xValue = scale(value);
    if (xValue >= x && xValue <= x + width) {
        doc.circle(xValue, y + height/2, 3)
           .fillAndStroke('#F44336');
    }

    // Add label
    doc.fillColor('#000000')
       .fontSize(10)
       .text(label, x, y + height + 5);

    doc.restore();
}

/**
 * Creates a comparison chart showing value vs expected
 * @param {PDFKit.PDFDocument} doc - The PDF document
 * @param {number} x - Starting x position
 * @param {number} y - Starting y position
 * @param {number} width - Chart width
 * @param {number} height - Chart height
 * @param {number} value - Actual value
 * @param {number} expected - Expected value
 * @param {string} label - Chart label
 */
function drawComparisonBars(doc, x, y, width, height, value, expected, label) {
    const barHeight = height / 3;
    const maxValue = Math.max(value, expected) * 1.2; // Add 20% margin

    doc.save();

    // Draw actual value bar
    const actualWidth = (value / maxValue) * width;
    doc.rect(x, y, actualWidth, barHeight)
       .fillAndStroke('#2196F3', '#1976D2');
    doc.fillColor('#000000')
       .fontSize(9)
       .text('Actual', x + actualWidth + 5, y + barHeight/3);

    // Draw expected value bar
    const expectedWidth = (expected / maxValue) * width;
    doc.rect(x, y + barHeight * 1.5, expectedWidth, barHeight)
       .fillAndStroke('#4CAF50', '#388E3C');
    doc.fillColor('#000000')
       .fontSize(9)
       .text('Expected', x + expectedWidth + 5, y + barHeight * 1.8);

    // Add label
    doc.fillColor('#000000')
       .fontSize(10)
       .text(label, x, y + height + 5);

    doc.restore();
}

module.exports = {
    drawScoreBar,
    drawBoxPlot,
    drawComparisonBars
};
```