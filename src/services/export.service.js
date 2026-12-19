const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

exports.xlsx = async (rows, res) => {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Transactions');
  ws.columns = [{ header: 'Code', key: 'code', width: 14 }, { header: 'Date', key: 'tx_date', width: 12 }, { header: 'Time', key: 'tx_time', width: 10 },
    { header: 'Amount (Ksh)', key: 'amount', width: 15 }, { header: 'Name', key: 'name', width: 28 }, { header: 'Phone', key: 'phone', width: 16 }];
  ws.getRow(1).font = { bold: true };
  rows.forEach(r => ws.addRow({ ...r, amount: Number(r.amount) }));
  ws.getColumn('amount').numFmt = '#,##0.00';
  await wb.xlsx.write(res);
  res.end();
};

exports.pdf = (rows, title, res, range = 'All time') => {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  const X = [40, 120, 185, 240, 320, 470];
  const line = (cells, bold) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor('#000');
    const y = doc.y;
    cells.forEach((c, i) => doc.text(String(c ?? ''), X[i], y, { width: (X[i + 1] || 555) - X[i] - 6, lineBreak: false, ellipsis: true }));
    doc.y = y + 15;
  };
  doc.font('Helvetica-Bold').fontSize(16).text(title, 40);
  doc.font('Helvetica').fontSize(9).fillColor('#666')
    .text(`Period: ${range}  |  Generated ${new Date().toISOString().slice(0, 10)}  |  ${rows.length} transactions  |  Total Ksh ${total.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`, 40);
  doc.moveDown();
  const head = () => line(['Code', 'Date', 'Time', 'Amount (Ksh)', 'Name', 'Phone'], true);
  head();
  for (const r of rows) {
    if (doc.y > 780) { doc.addPage(); head(); }
    line([r.code, r.tx_date, r.tx_time, Number(r.amount).toLocaleString('en-KE', { minimumFractionDigits: 2 }), r.name, r.phone]);
  }
  doc.end();
};
