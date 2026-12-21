const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { ObjectId } = require('mongodb');

const uploadDir = path.resolve(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const allowedExtensions = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx', '.xls', '.xlsx', '.csv']);
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } }).single('file');

function cleanFilename(value) {
  return path.basename(String(value || 'document'))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .slice(0, 180) || 'document';
}

function validSignature(buffer, extension) {
  if (!buffer || buffer.length < 4) return false;
  if (extension === '.pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
  if (extension === '.png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (extension === '.jpg' || extension === '.jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (['.doc', '.xls'].includes(extension)) return buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (['.docx', '.xlsx'].includes(extension)) return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  if (extension === '.csv') return !buffer.includes(0) && buffer.toString('utf8').includes(',');
  return false;
}

function safeStoredPath(storedName) {
  if (!/^[a-f0-9-]{36}\.(pdf|png|jpg|jpeg|doc|docx|xls|xlsx|csv)$/i.test(String(storedName || ''))) return null;
  const resolved = path.resolve(uploadDir, storedName);
  return resolved.startsWith(`${uploadDir}${path.sep}`) ? resolved : null;
}

exports.list = async (req, res) => {
  try {
    const data = await req.db.collection('documents').find({ userId: req.userId }).sort({ createdAt: -1 }).limit(200).toArray();
    const safe = data.map(({ storedName, ...item }) => item);
    return res.json({ success: true, count: safe.length, data: safe });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load documents' });
  }
};

exports.upload = (req, res) => uploader(req, res, async error => {
  if (error) return res.status(400).json({ success: false, message: error.message || 'Upload failed' });
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose a file using form field "file"' });

  const filename = cleanFilename(req.file.originalname);
  const extension = path.extname(filename).toLowerCase();
  if (!allowedExtensions.has(extension) || !validSignature(req.file.buffer, extension)) {
    return res.status(400).json({ success: false, message: 'File type or file signature is not supported' });
  }

  const storedName = `${crypto.randomUUID()}${extension}`;
  const filePath = safeStoredPath(storedName);
  try {
    await fs.promises.writeFile(filePath, req.file.buffer, { flag: 'wx', mode: 0o600 });
    const now = new Date();
    const doc = {
      userId: req.userId,
      filename,
      storedName,
      mimeType: req.file.mimetype || 'application/octet-stream',
      size: req.file.size,
      tags: [],
      createdAt: now,
      updatedAt: now
    };
    const result = await req.db.collection('documents').insertOne(doc);
    const { storedName: hidden, ...safe } = doc;
    return res.status(201).json({ success: true, message: 'Document uploaded', data: { _id: result.insertedId, ...safe } });
  } catch (writeError) {
    await fs.promises.unlink(filePath).catch(() => {});
    console.error('Document upload:', writeError);
    return res.status(500).json({ success: false, message: 'Could not save document' });
  }
});

exports.download = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid document ID' });
    const doc = await req.db.collection('documents').findOne({ _id: new ObjectId(req.params.id), userId: req.userId });
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    const filePath = safeStoredPath(doc.storedName);
    if (!filePath || !fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'File is not available' });
    return res.download(filePath, cleanFilename(doc.filename));
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not download document' });
  }
};

exports.remove = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid document ID' });
    const doc = await req.db.collection('documents').findOne({ _id: new ObjectId(req.params.id), userId: req.userId });
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    await req.db.collection('documents').deleteOne({ _id: doc._id, userId: req.userId });
    const filePath = safeStoredPath(doc.storedName);
    if (filePath) await fs.promises.unlink(filePath).catch(() => {});
    return res.json({ success: true, message: 'Document deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not delete document' });
  }
};
