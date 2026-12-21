exports.submitContact = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const message = String(req.body.message || '').trim();
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 5 || message.length > 5000) {
      return res.status(400).json({ success: false, message: 'Provide a valid name, email address and message (5–5000 characters).' });
    }
    const now = new Date();
    const record = {
      name,
      email,
      subject: 'Website contact request',
      message,
      source: 'public-contact-form',
      priority: 'normal',
      status: 'new',
      createdAt: now,
      updatedAt: now
    };
    const result = await req.db.collection('support-tickets').insertOne(record);
    return res.status(201).json({ success: true, message: 'Your message has been sent to the TAXORA support team.', data: { id: result.insertedId } });
  } catch (error) {
    console.error('Public contact submission:', error);
    return res.status(500).json({ success: false, message: 'Could not submit your message. Please try again later.' });
  }
};
