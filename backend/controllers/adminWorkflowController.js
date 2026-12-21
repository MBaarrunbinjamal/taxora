const { ObjectId } = require('mongodb');

const RESOURCE_FIELDS = {
  announcements: ['title', 'message', 'audience', 'publishAt'],
  'tax-rules': ['name', 'taxYear', 'version', 'regime', 'brackets', 'sourceUrl', 'effectiveFrom', 'effectiveTo', 'notes'],
  content: ['title', 'category', 'summary', 'body', 'sourceUrl', 'tags'],
  settings: ['key', 'value', 'description']
};

const validId = id => ObjectId.isValid(id);

async function audit(req, action, target, details = {}) {
  try {
    await req.db.collection('audit-logs').insertOne({ actorId: req.userId, action, target, details, createdAt: new Date() });
  } catch (error) {
    console.error('Workflow audit write failed:', error.message);
  }
}

function cleanBody(body, allowed) {
  const output = {};
  for (const key of allowed) {
    if (body?.[key] === undefined) continue;
    const value = body[key];
    if (typeof value === 'string') output[key] = value.trim().slice(0, 20000);
    else if (typeof value === 'number' && Number.isFinite(value)) output[key] = value;
    else if (typeof value === 'boolean' || value === null) output[key] = value;
    else if (Array.isArray(value)) output[key] = value.slice(0, 100);
    else if (value && typeof value === 'object') {
      const json = JSON.stringify(value);
      if (json.length > 50000 || /"\$[^\"]+"|"__proto__"|"constructor"/.test(json)) throw new Error(`Invalid nested value for ${key}`);
      output[key] = value;
    } else throw new Error(`Invalid value for ${key}`);
  }
  return output;
}

exports.listPrivacyRequests = async (req, res) => {
  try {
    const data = await req.db.collection('privacy-requests').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load privacy requests' });
  }
};

exports.updatePrivacyRequest = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid request ID' });
    const status = String(req.body.status || '');
    if (!['pending', 'in-progress', 'completed', 'rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid request status' });
    const result = await req.db.collection('privacy-requests').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { status, adminNote: String(req.body.adminNote || '').slice(0, 2000), reviewedBy: req.userId, updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(404).json({ success: false, message: 'Request not found' });
    await audit(req, 'privacy.request.status.updated', req.params.id, { status });
    return res.json({ success: true, message: 'Privacy request updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update request' });
  }
};

exports.updateSupportTicket = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ticket ID' });
    const allowed = ['new', 'in-progress', 'waiting-for-user', 'escalated', 'resolved', 'closed'];
    const update = { $set: { updatedAt: new Date(), assignedAdmin: req.userId } };
    if (req.body.status !== undefined) {
      if (!allowed.includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid ticket status' });
      update.$set.status = req.body.status;
    }
    if (req.body.internalNote !== undefined && String(req.body.internalNote).trim()) {
      update.$push = { internalNotes: { note: String(req.body.internalNote).trim().slice(0, 3000), authorId: req.userId, createdAt: new Date() } };
    }
    const result = await req.db.collection('support-tickets').updateOne({ _id: new ObjectId(req.params.id) }, update);
    if (!result.matchedCount) return res.status(404).json({ success: false, message: 'Ticket not found' });
    await audit(req, 'support.ticket.updated', req.params.id, { status: update.$set.status || null });
    return res.json({ success: true, message: 'Support ticket updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update support ticket' });
  }
};

exports.submitTaxRuleForReview = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid tax rule ID' });
    const result = await req.db.collection('tax-rules').updateOne(
      { _id: new ObjectId(req.params.id), status: { $in: ['draft', 'rejected'] } },
      { $set: { status: 'pending-review', submittedBy: req.userId, submittedAt: new Date(), updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Only draft or rejected rules can be submitted for review' });
    await audit(req, 'tax-rule.submitted-for-review', req.params.id);
    return res.json({ success: true, message: 'Tax rule submitted for review' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not submit tax rule' });
  }
};

exports.reviewTaxRule = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid tax rule ID' });
    const decision = String(req.body.decision || '');
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ success: false, message: 'Decision must be approved or rejected' });
    const result = await req.db.collection('tax-rules').updateOne(
      { _id: new ObjectId(req.params.id), status: 'pending-review', submittedBy: { $ne: req.userId } },
      { $set: { status: decision, reviewedBy: req.userId, reviewedAt: new Date(), reviewNote: String(req.body.note || '').slice(0, 2000), updatedAt: new Date(), ...(decision === 'approved' ? { approvedAt: new Date() } : {}) } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Pending rule not found or author cannot review their own rule' });
    await audit(req, `tax-rule.${decision}`, req.params.id);
    return res.json({ success: true, message: `Tax rule ${decision}` });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not review tax rule' });
  }
};

exports.publishTaxRule = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid tax rule ID' });
    const result = await req.db.collection('tax-rules').updateOne(
      { _id: new ObjectId(req.params.id), status: 'approved' },
      { $set: { status: 'published', publishedBy: req.userId, publishedAt: new Date(), updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Only approved rules can be published' });
    await audit(req, 'tax-rule.published', req.params.id);
    return res.json({ success: true, message: 'Tax rule published' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not publish tax rule' });
  }
};

exports.submitContentForReview = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid content ID' });
    const result = await req.db.collection('content').updateOne(
      { _id: new ObjectId(req.params.id), status: { $in: ['draft', 'rejected'] } },
      { $set: { status: 'pending-review', submittedBy: req.userId, submittedAt: new Date(), updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Only draft or rejected content can be submitted' });
    await audit(req, 'content.submitted-for-review', req.params.id);
    return res.json({ success: true, message: 'Content submitted for review' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not submit content' });
  }
};

exports.reviewContent = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid content ID' });
    const decision = String(req.body.decision || '');
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ success: false, message: 'Decision must be approved or rejected' });
    const result = await req.db.collection('content').updateOne(
      { _id: new ObjectId(req.params.id), status: 'pending-review', submittedBy: { $ne: req.userId } },
      { $set: { status: decision, reviewedBy: req.userId, reviewedAt: new Date(), reviewNote: String(req.body.note || '').slice(0, 2000), updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Pending content not found or author cannot review their own content' });
    await audit(req, `content.${decision}`, req.params.id);
    return res.json({ success: true, message: `Content ${decision}` });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not review content' });
  }
};

exports.publishContent = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid content ID' });
    const result = await req.db.collection('content').updateOne(
      { _id: new ObjectId(req.params.id), status: 'approved' },
      { $set: { status: 'published', publishedBy: req.userId, publishedAt: new Date(), updatedAt: new Date() } }
    );
    if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Only approved content can be published' });
    await audit(req, 'content.published', req.params.id);
    return res.json({ success: true, message: 'Content published' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not publish content' });
  }
};

exports.adminResourceList = async (req, res) => {
  try {
    const name = req.params.resource;
    if (!Object.prototype.hasOwnProperty.call(RESOURCE_FIELDS, name)) return res.status(404).json({ success: false, message: 'Unknown resource' });
    const data = await req.db.collection(name).find({}).sort({ updatedAt: -1, createdAt: -1 }).limit(300).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load admin resource' });
  }
};

exports.saveAdminResource = async (req, res) => {
  try {
    const name = req.params.resource;
    const allowed = RESOURCE_FIELDS[name];
    if (!allowed) return res.status(404).json({ success: false, message: 'Unknown resource' });
    const body = cleanBody(req.body, allowed);
    if (!Object.keys(body).length) return res.status(400).json({ success: false, message: 'No supported fields supplied' });
    if (name === 'tax-rules' && body.version !== undefined && (!Number.isInteger(Number(body.version)) || Number(body.version) < 1)) {
      return res.status(400).json({ success: false, message: 'Tax rule version must be a positive integer' });
    }
    if (name === 'tax-rules' && body.version !== undefined) body.version = Number(body.version);
    const now = new Date();
    let id = req.params.id;
    if (id) {
      if (!validId(id)) return res.status(400).json({ success: false, message: 'Invalid record ID' });
      const filter = { _id: new ObjectId(id) };
      if (name === 'tax-rules' || name === 'content') filter.status = { $in: ['draft', 'rejected'] };
      const result = await req.db.collection(name).updateOne(filter, { $set: { ...body, updatedAt: now } });
      if (!result.matchedCount) return res.status(409).json({ success: false, message: 'Record not found or no longer editable in its current workflow state' });
    } else {
      const doc = { ...body, createdBy: req.userId, createdAt: now, updatedAt: now };
      if (name === 'tax-rules' || name === 'content') {
        doc.status = 'draft';
        if (name === 'tax-rules') doc.version = Number(doc.version || 1);
      }
      const result = await req.db.collection(name).insertOne(doc);
      id = result.insertedId;
    }
    await audit(req, `${name}.${req.params.id ? 'updated' : 'created'}`, String(id));
    return res.status(req.params.id ? 200 : 201).json({ success: true, message: 'Admin record saved', data: { _id: id, ...body, updatedAt: now } });
  } catch (error) {
    console.error('Save admin resource:', error);
    return res.status(400).json({ success: false, message: error.message || 'Could not save admin resource' });
  }
};
