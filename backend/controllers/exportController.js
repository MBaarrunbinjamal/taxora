const csvCell = value => `"${String(value ?? '').replace(/"/g,'""')}"`;
exports.exportCsv = async (req,res) => {
 try {
  const rows=await req.db.collection('income').find({userId:req.userId}).sort({paymentDate:-1,createdAt:-1}).toArray();
  const headers=['Date','Source','Payer','Description','Amount','Currency','Reference'];
  const lines=[headers,...rows.map(x=>[x.paymentDate || x.date || '',x.source || '',x.payer || '',x.description || '',x.amount ?? x.grossAmount ?? '',x.currency || 'PKR',x.reference || ''])];
  const csv=lines.map(row=>row.map(csvCell).join(',')).join('\r\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="taxora-income-report.csv"');
  res.send('\uFEFF'+csv);
 } catch(e){res.status(500).json({success:false,message:'Could not export report'});}
};
