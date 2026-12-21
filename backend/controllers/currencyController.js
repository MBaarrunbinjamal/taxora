const CODE = /^[A-Z]{3}$/;

const DEFAULT_CURRENCIES = [
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'SAR', name: 'Saudi Riyal' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' }
];

const DEFAULT_NAMES = new Map(DEFAULT_CURRENCIES.map(item => [item.code, item.name]));

async function getRateMap(db) {
  const records = await db.collection('currency-rates').find({ active: { $ne: false } }).toArray();
  const map = new Map([['PKR', { code: 'PKR', name: 'Pakistani Rupee', rateToPKR: 1, updatedAt: null }]]);
  for (const record of records) {
    const code = String(record.code || '').toUpperCase();
    const rateToPKR = Number(record.rateToPKR);
    if (CODE.test(code) && code !== 'PKR' && Number.isFinite(rateToPKR) && rateToPKR > 0) {
      map.set(code, { ...record, code, rateToPKR });
    }
  }
  return map;
}

exports.convert = async (req, res) => {
  try {
    const from = String(req.query.from || '').trim().toUpperCase();
    const to = String(req.query.to || '').trim().toUpperCase();
    const amount = Number(req.query.amount ?? 1);

    if (!CODE.test(from) || !CODE.test(to) || !Number.isFinite(amount) || amount < 0 || amount > 1e15) {
      return res.status(400).json({ success: false, message: 'Provide valid 3-letter currency codes and a non-negative amount' });
    }
    if (req.query.date) {
      return res.status(400).json({ success: false, message: 'Historical rates are not stored. TAXORA uses the latest manually maintained rate.' });
    }

    if (from === to) {
      return res.json({ success: true, data: { from, to, amount, rate: 1, convertedAmount: amount, rateDate: null, source: 'same-currency', disclaimer: 'No conversion is required because both currency codes are identical.' } });
    }

    const rates = await getRateMap(req.db);
    const fromRecord = rates.get(from);
    const toRecord = rates.get(to);
    if (!fromRecord || !toRecord) {
      return res.status(404).json({ success: false, message: `No active manual exchange rate available for ${!fromRecord ? from : to}` });
    }

    const rate = fromRecord.rateToPKR / toRecord.rateToPKR;
    if (!Number.isFinite(rate) || rate <= 0) {
      return res.status(500).json({ success: false, message: 'Stored exchange rate is invalid' });
    }

    return res.json({
      success: true,
      data: {
        from,
        to,
        amount,
        rate,
        convertedAmount: Number((amount * rate).toFixed(6)),
        rateDate: fromRecord.updatedAt || toRecord.updatedAt || null,
        source: 'TAXORA manually maintained rates (PKR base)',
        disclaimer: 'Indicative manual rate only. Not a bank, card, remittance or official tax-settlement rate.'
      }
    });
  } catch (error) {
    console.error('Currency conversion error:', error);
    return res.status(500).json({ success: false, message: 'Could not convert currency' });
  }
};

exports.currencies = async (req, res) => {
  try {
    const stored = await req.db.collection('currency-rates').find({}).toArray();
    const all = new Map(DEFAULT_CURRENCIES.map(item => [item.code, {
      code: item.code,
      name: item.name,
      rateToPKR: item.code === 'PKR' ? 1 : null,
      active: item.code === 'PKR',
      updatedAt: null
    }]));
    for (const item of stored) {
      const code = String(item.code || '').toUpperCase();
      if (!CODE.test(code) || code === 'PKR') continue;
      all.set(code, {
        code,
        name: item.name || DEFAULT_NAMES.get(code) || code,
        rateToPKR: Number.isFinite(Number(item.rateToPKR)) ? Number(item.rateToPKR) : null,
        active: item.active !== false && Number(item.rateToPKR) > 0,
        updatedAt: item.updatedAt || null
      });
    }
    const data = [...all.values()].sort((a, b) => a.code.localeCompare(b.code));
    return res.json({ success: true, baseCurrency: 'PKR', data, source: 'TAXORA manual rates' });
  } catch (error) {
    console.error('Currency list error:', error);
    return res.status(500).json({ success: false, message: 'Could not load currencies' });
  }
};

exports.listRates = async (req, res) => {
  try {
    const stored = await req.db.collection('currency-rates').find({}).sort({ code: 1 }).toArray();
    const all = new Map(DEFAULT_CURRENCIES.map(item => [item.code, {
      code: item.code,
      name: item.name,
      rateToPKR: item.code === 'PKR' ? 1 : null,
      active: item.code === 'PKR',
      updatedAt: null
    }]));
    for (const item of stored) {
      const code = String(item.code || '').toUpperCase();
      if (!CODE.test(code) || code === 'PKR') continue;
      all.set(code, {
        code,
        name: item.name || DEFAULT_NAMES.get(code) || code,
        rateToPKR: Number(item.rateToPKR),
        active: item.active !== false && Number.isFinite(Number(item.rateToPKR)) && Number(item.rateToPKR) > 0,
        updatedAt: item.updatedAt || null
      });
    }
    return res.json({ success: true, baseCurrency: 'PKR', count: all.size, data: [...all.values()].sort((a, b) => a.code.localeCompare(b.code)) });
  } catch (error) {
    console.error('List manual currency rates:', error);
    return res.status(500).json({ success: false, message: 'Could not load manual currency rates' });
  }
};

exports.saveRate = async (req, res) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const rateToPKR = Number(req.body.rateToPKR);
    if (!CODE.test(code) || code === 'PKR' || !Number.isFinite(rateToPKR) || rateToPKR <= 0 || rateToPKR > 1e12) {
      return res.status(400).json({ success: false, message: 'Provide a valid non-PKR currency code and positive rateToPKR' });
    }
    if (req.body.active !== undefined && typeof req.body.active !== 'boolean') {
      return res.status(400).json({ success: false, message: 'active must be a boolean' });
    }

    const name = String(req.body.name || DEFAULT_NAMES.get(code) || code).trim().slice(0, 80);
    if (!name) return res.status(400).json({ success: false, message: 'Currency name is required' });

    const now = new Date();
    const record = {
      code,
      name,
      rateToPKR,
      active: req.body.active === undefined ? true : req.body.active,
      updatedBy: req.userId,
      updatedAt: now
    };

    await req.db.collection('currency-rates').updateOne(
      { code },
      { $set: record, $setOnInsert: { createdAt: now } },
      { upsert: true }
    );

    try {
      await req.db.collection('audit-logs').insertOne({
        actorId: req.userId,
        action: 'currency.rate.updated',
        currency: code,
        rateToPKR,
        active: record.active,
        createdAt: now
      });
    } catch (auditError) {
      console.error('Currency rate audit write failed:', auditError.message);
    }

    return res.json({ success: true, message: 'Manual currency rate saved', data: record });
  } catch (error) {
    console.error('Save currency rate:', error);
    return res.status(500).json({ success: false, message: 'Could not save currency rate' });
  }
};
