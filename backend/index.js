const express = require('express');
const cors = require('cors');
const multer = require('multer');
const admin = require('firebase-admin');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// ── Initialize Firebase Admin SDK ──
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: `${serviceAccount.project_id}.firebasestorage.app`,
});

const bucket = admin.storage().bucket();
const db = admin.firestore();

// ── Express Setup ──
const app = express();
const PORT = 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());

// ── Multer — store uploads in memory for streaming to Firebase ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
});

// ══════════════════════════════════════════════════════════════
// ROUTES
// ══════════════════════════════════════════════════════════════

// Root route — backend status page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Secure File Config Manager — Backend</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: #0F172A; color: #F1F5F9; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .container { text-align: center; padding: 2rem; }
        .shield { font-size: 4rem; margin-bottom: 1rem; }
        h1 { font-size: 1.8rem; margin-bottom: 0.5rem; color: #818CF8; }
        p { color: #94A3B8; margin-bottom: 0.3rem; }
        .status { display: inline-block; margin-top: 1.5rem; padding: 0.5rem 1.5rem; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.4); border-radius: 8px; color: #6EE7B7; font-weight: 600; }
        .endpoints { margin-top: 2rem; text-align: left; display: inline-block; background: #1E293B; padding: 1.5rem; border-radius: 12px; border: 1px solid #334155; }
        .endpoints h3 { color: #818CF8; margin-bottom: 0.75rem; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .ep { display: flex; gap: 0.75rem; padding: 0.4rem 0; font-size: 0.9rem; }
        .method { font-weight: 700; min-width: 60px; }
        .post { color: #FBBF24; }
        .get { color: #34D399; }
        .del { color: #F87171; }
        .path { color: #CBD5E1; }
        a { color: #818CF8; text-decoration: none; margin-top: 1.5rem; display: inline-block; }
        a:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="shield">🛡️</div>
        <h1>Secure File Config Manager</h1>
        <p>Backend API Server</p>
        <p>Firebase Project: <strong>${serviceAccount.project_id}</strong></p>
        <div class="status">● Server Online</div>
        <div class="endpoints">
          <h3>API Endpoints</h3>
          <div class="ep"><span class="method get">GET</span> <span class="path">/api/health</span></div>
          <div class="ep"><span class="method post">POST</span> <span class="path">/api/upload</span></div>
          <div class="ep"><span class="method get">GET</span> <span class="path">/api/files</span></div>
          <div class="ep"><span class="method del">DELETE</span> <span class="path">/api/files/:id</span></div>
        </div>
        <br/>
        <a href="http://localhost:3000" target="_blank">→ Open Frontend App</a>
      </div>
    </body>
    </html>
  `);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Secure File Config Manager — Backend Running' });
});

// ── Upload File to Firebase Storage ──
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const file = req.file;
    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.originalname}`;
    const storagePath = `uploads/${fileName}`;
    const token = uuidv4();

    // Upload to Firebase Storage
    const fileRef = bucket.file(storagePath);

    await fileRef.save(file.buffer, {
      metadata: {
        contentType: file.mimetype,
        metadata: {
          firebaseStorageDownloadTokens: token,
        },
      },
    });

    // Construct download URL
    const downloadURL = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(storagePath)}?alt=media&token=${token}`;

    // Save metadata to Firestore
    const docRef = await db.collection('file_uploads').add({
      fileName: file.originalname,
      fileSize: file.size,
      fileType: file.mimetype,
      storagePath,
      downloadURL,
      uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log(`✅ File uploaded: ${file.originalname} (${(file.size / 1024).toFixed(1)} KB)`);

    res.json({
      success: true,
      downloadURL,
      docId: docRef.id,
      fileName: file.originalname,
      fileSize: file.size,
      storagePath,
    });
  } catch (error) {
    console.error('❌ Upload error:', error.message);
    res.status(500).json({ error: 'Upload failed', details: error.message });
  }
});

// ── Get All Uploaded Files ──
app.get('/api/files', async (req, res) => {
  try {
    const snapshot = await db
      .collection('file_uploads')
      .orderBy('uploadedAt', 'desc')
      .limit(50)
      .get();

    const files = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      uploadedAt: doc.data().uploadedAt?.toDate?.()?.toISOString() || null,
    }));

    res.json({ success: true, files });
  } catch (error) {
    console.error('❌ Fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch files', details: error.message });
  }
});

// ── Delete a File ──
app.delete('/api/files/:docId', async (req, res) => {
  try {
    const { docId } = req.params;

    // Get document to find storage path
    const doc = await db.collection('file_uploads').doc(docId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'File not found' });
    }

    const data = doc.data();

    // Delete from Storage
    try {
      await bucket.file(data.storagePath).delete();
    } catch (storageErr) {
      console.warn('Storage delete warning:', storageErr.message);
    }

    // Delete from Firestore
    await db.collection('file_uploads').doc(docId).delete();

    console.log(`🗑️ File deleted: ${data.fileName}`);
    res.json({ success: true, message: 'File deleted' });
  } catch (error) {
    console.error('❌ Delete error:', error.message);
    res.status(500).json({ error: 'Delete failed', details: error.message });
  }
});

// ══════════════════════════════════════════════════════════════
// START SERVER
// ══════════════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`\n🛡️  Secure File Config Manager — Backend`);
  console.log(`   Server running on http://localhost:${PORT}`);
  console.log(`   Firebase Project: ${serviceAccount.project_id}`);
  console.log(`   Storage Bucket:   ${bucket.name}`);
  console.log(`   Endpoints:`);
  console.log(`     POST /api/upload   — Upload a file`);
  console.log(`     GET  /api/files    — List uploaded files`);
  console.log(`     GET  /api/health   — Health check\n`);
});
