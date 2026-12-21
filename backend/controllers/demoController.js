function amountOf(row, keys) {
  for (const key of keys) {
    if (row[key] === undefined || row[key] === null || row[key] === '') continue;
    const value = Number(row[key]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}

function total(rows, keys) {
  return rows.reduce((sum, row) => sum + amountOf(row, keys), 0);
}

exports.dashboard = async (req, res) => {
  try {
    const db = req.db;
    const userId = req.userId;
    const [income, expenses, withholding, recent] = await Promise.all([
      db.collection('income').find({ userId }).toArray(),
      db.collection('expenses').find({ userId }).toArray(),
      db.collection('withholding').find({ userId }).toArray(),
      db.collection('income').find({ userId }).sort({ createdAt: -1 }).limit(5).toArray()
    ]);
    const totalIncome = total(income, ['grossAmount', 'amount']);
    const totalExpenses = total(expenses, ['amount']);
    const totalWithholding = total(withholding, ['deductedAmount', 'amount']);

    return res.json({ success: true, data: {
      totalIncome,
      totalExpenses,
      totalWithholding,
      estimatedTax: 0,
      estimatedBalance: 0,
      currency: 'PKR',
      recentTransactions: recent.map(row => ({
        ...row,
        source: row.source || row.platform || row.payer || 'Income record',
        date: row.paymentDate || row.date || row.createdAt || null,
        amount: amountOf(row, ['grossAmount', 'amount'])
      })),
      counts: { income: income.length, expenses: expenses.length, withholding: withholding.length },
      demoMode: true,
      disclaimer: 'Dashboard figures use user-entered records. Tax values are demo placeholders.'
    } });
  } catch (error) {
    console.error('Dashboard:', error);
    return res.status(500).json({ success: false, message: 'Dashboard could not be loaded' });
  }
};

exports.calculateDemoTax = async (req, res) => {
  const annualIncome = Number(req.body.annualIncome ?? req.body.income);
  const withholding = Number(req.body.withholding || 0);
  if (!Number.isFinite(annualIncome) || annualIncome < 0 || !Number.isFinite(withholding) || withholding < 0) {
    return res.status(400).json({ success: false, message: 'Enter valid non-negative amounts' });
  }
  const demoEstimatedTax = 0;
  const result = {
    annualIncome,
    withholding,
    estimatedTax: demoEstimatedTax,
    estimatedBalance: demoEstimatedTax - withholding,
    currency: req.body.currency || 'PKR',
    taxYear: req.body.taxYear || 'Demo tax year',
    ruleVersion: 'DEMO-NOT-A-TAX-RULE',
    assumptions: ['Demo calculation only', 'No official Pakistani tax slabs or exemptions are applied'],
    disclaimer: 'This is a demonstration output, not a tax assessment or tax advice.'
  };
  await req.db.collection('calculations').insertOne({ userId: req.userId, ...result, createdAt: new Date() });
  return res.json({ success: true, data: result });
};

exports.reports = async (req, res) => {
  try {
    const db = req.db;
    const userId = req.userId;
    const [income, expenses, withholding] = await Promise.all(
      ['income', 'expenses', 'withholding'].map(name => db.collection(name).find({ userId }).toArray())
    );
    return res.json({ success: true, data: {
      generatedAt: new Date(),
      currency: 'PKR',
      incomeTotal: total(income, ['grossAmount', 'amount']),
      expenseTotal: total(expenses, ['amount']),
      withholdingTotal: total(withholding, ['deductedAmount', 'amount']),
      recordCounts: { income: income.length, expenses: expenses.length, withholding: withholding.length },
      demoMode: true
    } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Report summary failed' });
  }
};

exports.prepareTaxPack = async (req, res) => {
  try {
    const db = req.db;
    const userId = req.userId;
    const [income, expenses, withholding, documents] = await Promise.all(
      ['income', 'expenses', 'withholding', 'documents'].map(name => db.collection(name).find({ userId }).toArray())
    );
    const pack = {
      user: { id: String(userId), username: req.user.username, email: req.user.email },
      generatedAt: new Date(),
      taxYear: String(req.body.taxYear || 'Demo tax year').slice(0, 40),
      income, expenses, withholding, documents,
      notice: 'Preparation demo only. This does not submit a return to FBR.'
    };
    const result = await db.collection('preparationPacks').insertOne({ userId, ...pack });
    return res.status(201).json({ success: true, message: 'Demo preparation pack generated', data: { id: result.insertedId, ...pack } });
  } catch (error) {
    console.error('Prepare tax pack:', error);
    return res.status(500).json({ success: false, message: 'Could not generate preparation pack' });
  }
};
