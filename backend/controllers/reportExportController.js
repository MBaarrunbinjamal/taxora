const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { collectReportData, amountOf } = require('../utils/reportData');
const TYPES = ['income','expenses','withholding'];
function typeFromQuery(req,res) {
  const type = String(req.query.type || 'all').toLowerCase();
  if (!['all', ...TYPES].includes(type)) { res.status(400).json({success:false,message:'type must be all, income, expenses or withholding'}); return null; }
  return type === 'all' ? TYPES : [type];
}
function rowsFor(data, types) {
  const rows=[];
  for (const type of types) for (const item of data[type]) rows.push({
    type, date:item.paymentDate || item.date || item.createdAt || null,
    description:item.description || item.businessPurpose || '',
    party:item.payer || item.vendor || item.client || item.source || item.platform || '',
    amount:amountOf(item,type), currency:String(item.currency || 'PKR').toUpperCase(),
    reference:item.reference || item.transactionReference || ''
  });
  return rows;
}
exports.exportPdf = async (req,res) => {
  try {
    const types=typeFromQuery(req,res); if(!types) return;
    const data=await collectReportData(req.db,req.userId,req.query); const rows=rowsFor(data,types);
    const doc=new PDFDocument({margin:42,size:'A4',bufferPages:true});
    res.setHeader('Content-Type','application/pdf');
    res.setHeader('Content-Disposition',`attachment; filename="taxora-${types.join('-')}-report.pdf"`);
    doc.pipe(res);
    doc.fontSize(20).text('TAXORA Financial Report');
    doc.moveDown(0.4).fontSize(9).fillColor('#555').text(`Period: ${req.query.from || 'Beginning'} to ${req.query.to || 'Present'}`);
    doc.text(`Generated: ${new Date().toISOString()}`);
    doc.text('Currency note: amounts remain in their original currencies; no automatic conversion is applied.');
    doc.moveDown().fillColor('#111').fontSize(11).text(`Records: ${rows.length}`);
    doc.moveDown();
    rows.forEach((row,index)=>{
      if(doc.y>735) doc.addPage();
      doc.fontSize(9).fillColor('#111').text(`${index+1}. ${row.type.toUpperCase()} | ${row.date ? new Date(row.date).toLocaleDateString() : '-'} | ${row.party || row.description || '-'} | ${row.amount.toFixed(2)} ${row.currency}`);
      if(row.reference) doc.fontSize(8).fillColor('#666').text(`Reference: ${row.reference}`);
      doc.moveDown(0.35);
    });
    doc.moveDown().fontSize(8).fillColor('#777').text('Disclaimer: This report is generated from user-entered TAXORA records. It is not an official tax assessment or filing.');
    doc.end();
  } catch(error) { console.error('PDF export:',error); if(!res.headersSent) res.status(400).json({success:false,message:error.message || 'Could not generate PDF'}); }
};
exports.exportXlsx = async (req,res) => {
  try {
    const types=typeFromQuery(req,res); if(!types) return;
    const data=await collectReportData(req.db,req.userId,req.query);
    const workbook=new ExcelJS.Workbook(); workbook.creator='TAXORA'; workbook.created=new Date();
    const summary=workbook.addWorksheet('Summary');
    summary.addRows([['TAXORA Financial Report'],['Generated',new Date().toISOString()],['From',req.query.from || 'Beginning'],['To',req.query.to || 'Present'],['Currency note','Original currencies retained; no automatic conversion.'],['Disclaimer','User-entered records only; not an official tax assessment.']]);
    for(const type of types){
      const sheet=workbook.addWorksheet(type[0].toUpperCase()+type.slice(1));
      sheet.columns=[{header:'Date',key:'date',width:16},{header:'Party / Source',key:'party',width:26},{header:'Description',key:'description',width:36},{header:'Amount',key:'amount',width:16},{header:'Currency',key:'currency',width:12},{header:'Reference',key:'reference',width:24}];
      for(const item of data[type]) sheet.addRow({date:item.paymentDate || item.date || item.createdAt || '',party:item.payer || item.vendor || item.client || item.source || item.platform || '',description:item.description || item.businessPurpose || '',amount:amountOf(item,type),currency:String(item.currency || 'PKR').toUpperCase(),reference:item.reference || item.transactionReference || ''});
      sheet.getRow(1).font={bold:true}; sheet.views=[{state:'frozen',ySplit:1}];
    }
    summary.getColumn(1).width=24; summary.getColumn(2).width=85;
    const buffer=await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition',`attachment; filename="taxora-${types.join('-')}-report.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch(error) { console.error('XLSX export:',error); if(!res.headersSent) res.status(400).json({success:false,message:error.message || 'Could not generate XLSX'}); }
};
