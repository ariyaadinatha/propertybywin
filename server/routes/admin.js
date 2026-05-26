const router  = require('express').Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const bcrypt  = require('bcryptjs');
const db      = require('../db');

// ── Multer setup ──
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../../public/uploads');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/image\/(jpeg|png|webp|gif)/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only images allowed'));
  }
});

// ── Auth guard ──
function requireAuth(req, res, next) {
  if (req.session && req.session.admin) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// ── Auth endpoints ──
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminHash = process.env.ADMIN_PASSWORD || 'admin123';

  if (username !== adminUser) return res.status(401).json({ error: 'Invalid credentials' });

  // Support plain-text password in .env (compare directly) or bcrypt hash
  const valid = adminHash.startsWith('$2')
    ? bcrypt.compareSync(password, adminHash)
    : password === adminHash;

  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  req.session.admin = true;
  res.json({ ok: true });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get('/me', (req, res) => {
  res.json({ loggedIn: !!(req.session && req.session.admin) });
});

// ── Properties CRUD ──
router.get('/properties', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM properties ORDER BY created_at DESC').all();
  rows.forEach(r => {
    r.tags   = JSON.parse(r.tags   || '[]');
    r.images = JSON.parse(r.images || '[]');
  });
  res.json(rows);
});

router.post('/properties', requireAuth, upload.array('images', 10), (req, res) => {
  const body = req.body;
  const uploadedImages = (req.files || []).map(f => `/uploads/${f.filename}`);

  // Merge with any existing image paths passed as JSON string
  let existingImages = [];
  try { existingImages = JSON.parse(body.images || '[]'); } catch {}
  const allImages = [...existingImages, ...uploadedImages];

  let tags = [];
  try { tags = JSON.parse(body.tags || '[]'); } catch {
    tags = (body.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  }

  const stmt = db.prepare(`
    INSERT INTO properties
      (status, jenis, title, description, price, price_label, negotiable,
       land_size, building_size, bedrooms, floors, certificate, facing, tags, images)
    VALUES
      (@status,@jenis,@title,@description,@price,@price_label,@negotiable,
       @land_size,@building_size,@bedrooms,@floors,@certificate,@facing,@tags,@images)
  `);

  const info = stmt.run({
    status:        body.status        || 'DIJUAL',
    jenis:         body.jenis         || '',
    title:         body.title         || '',
    description:   body.description   || '',
    price:         parseInt(body.price) || 0,
    price_label:   body.price_label   || '',
    negotiable:    body.negotiable === 'true' || body.negotiable === '1' ? 1 : 0,
    land_size:     body.land_size     || '',
    building_size: body.building_size || '',
    bedrooms:      body.bedrooms      || '',
    floors:        parseInt(body.floors) || null,
    certificate:   body.certificate   || '',
    facing:        body.facing        || '',
    tags:          JSON.stringify(tags),
    images:        JSON.stringify(allImages)
  });

  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(info.lastInsertRowid);
  row.tags   = JSON.parse(row.tags);
  row.images = JSON.parse(row.images);
  res.status(201).json(row);
});

router.put('/properties/:id', requireAuth, upload.array('images', 10), (req, res) => {
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const body = req.body;
  const newImages = (req.files || []).map(f => `/uploads/${f.filename}`);

  let keepImages = [];
  try { keepImages = JSON.parse(body.images || '[]'); } catch {}
  const allImages = [...keepImages, ...newImages];

  let tags = [];
  try { tags = JSON.parse(body.tags || '[]'); } catch {
    tags = (body.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  }

  db.prepare(`
    UPDATE properties SET
      status=@status, jenis=@jenis, title=@title, description=@description,
      price=@price, price_label=@price_label, negotiable=@negotiable,
      land_size=@land_size, building_size=@building_size, bedrooms=@bedrooms,
      floors=@floors, certificate=@certificate, facing=@facing,
      tags=@tags, images=@images
    WHERE id=@id
  `).run({
    id:            req.params.id,
    status:        body.status        || existing.status,
    jenis:         body.jenis         || existing.jenis,
    title:         body.title         || existing.title,
    description:   body.description   || existing.description,
    price:         parseInt(body.price) || existing.price,
    price_label:   body.price_label   || existing.price_label,
    negotiable:    body.negotiable === 'true' || body.negotiable === '1' ? 1 : 0,
    land_size:     body.land_size     || existing.land_size,
    building_size: body.building_size || existing.building_size,
    bedrooms:      body.bedrooms      || existing.bedrooms,
    floors:        parseInt(body.floors) || existing.floors,
    certificate:   body.certificate   || existing.certificate,
    facing:        body.facing        || existing.facing,
    tags:          JSON.stringify(tags),
    images:        JSON.stringify(allImages)
  });

  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  row.tags   = JSON.parse(row.tags);
  row.images = JSON.parse(row.images);
  res.json(row);
});

router.delete('/properties/:id', requireAuth, (req, res) => {
  // Clean up image files
  const row = db.prepare('SELECT images FROM properties WHERE id = ?').get(req.params.id);
  if (row) {
    const imgs = JSON.parse(row.images || '[]');
    imgs.forEach(img => {
      const fp = path.join(__dirname, '../../public', img);
      try { fs.unlinkSync(fp); } catch {}
    });
  }
  db.prepare('DELETE FROM properties WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ── Image delete helper ──
router.delete('/images', requireAuth, (req, res) => {
  const { propertyId, imagePath } = req.body;
  const row = db.prepare('SELECT images FROM properties WHERE id = ?').get(propertyId);
  if (!row) return res.status(404).json({ error: 'Not found' });

  const imgs = JSON.parse(row.images || '[]').filter(i => i !== imagePath);
  db.prepare('UPDATE properties SET images = ? WHERE id = ?').run(JSON.stringify(imgs), propertyId);

  const fp = path.join(__dirname, '../../public', imagePath);
  try { fs.unlinkSync(fp); } catch {}
  res.json({ ok: true });
});

module.exports = router;
