const router = require('express').Router();
const db = require('../db');

// GET /api/properties  — public listing with optional filter/sort
router.get('/properties', (req, res) => {
  const { status, type, search, sort } = req.query;

  let sql = 'SELECT * FROM properties WHERE 1=1';
  const params = [];

  if (status) { sql += ' AND UPPER(status) = ?'; params.push(status.toUpperCase()); }
  if (type)   { sql += ' AND UPPER(jenis) LIKE ?'; params.push(`%${type.toUpperCase()}%`); }
  if (search) {
    sql += ' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(tags) LIKE ?)';
    const s = `%${search.toLowerCase()}%`;
    params.push(s, s, s);
  }

  if (sort === 'price-asc')  sql += ' ORDER BY price ASC';
  else if (sort === 'price-desc') sql += ' ORDER BY price DESC';
  else sql += ' ORDER BY created_at DESC';

  const rows = db.prepare(sql).all(...params);
  rows.forEach(r => {
    r.tags   = JSON.parse(r.tags   || '[]');
    r.images = JSON.parse(r.images || '[]');
  });
  res.json(rows);
});

// GET /api/properties/:id
router.get('/properties/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  row.tags   = JSON.parse(row.tags   || '[]');
  row.images = JSON.parse(row.images || '[]');
  res.json(row);
});

module.exports = router;
