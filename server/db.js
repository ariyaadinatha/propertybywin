const Database = require('better-sqlite3');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
require('fs').mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'data.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS properties (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    status      TEXT    NOT NULL DEFAULT 'DIJUAL',
    jenis       TEXT    NOT NULL,
    title       TEXT    NOT NULL,
    description TEXT    NOT NULL,
    price       INTEGER,
    price_label TEXT,
    negotiable  INTEGER DEFAULT 0,
    land_size   TEXT,
    building_size TEXT,
    bedrooms    TEXT,
    floors      INTEGER,
    certificate TEXT,
    facing      TEXT,
    tags        TEXT    DEFAULT '[]',
    images      TEXT    DEFAULT '[]',
    created_at  TEXT    DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS admin (
    id       INTEGER PRIMARY KEY,
    username TEXT    UNIQUE NOT NULL,
    password TEXT    NOT NULL
  );
`);

// Seed the 3 initial properties if table is empty
const count = db.prepare('SELECT COUNT(*) as n FROM properties').get();
if (count.n === 0) {
  const insert = db.prepare(`
    INSERT INTO properties
      (status, jenis, title, description, price, price_label, negotiable,
       land_size, building_size, bedrooms, floors, certificate, facing, tags, images)
    VALUES
      (@status,@jenis,@title,@description,@price,@price_label,@negotiable,
       @land_size,@building_size,@bedrooms,@floors,@certificate,@facing,@tags,@images)
  `);

  insert.run({
    status:'DIJUAL', jenis:'Rumah', title:'Rumah Semi Furnished — Hadap Selatan',
    description:'Luas tanah 8×18 m², luas bangunan 250 m². Semi furnished lengkap: AC, kitchen set, dipan, sofa & meja makan. Sertifikat SHM, lokasi strategis hadap selatan.',
    price:0, price_label:'Hubungi Kami', negotiable:0,
    land_size:'8x18', building_size:'250', bedrooms:null, floors:null,
    certificate:'SHM', facing:'Selatan',
    tags:JSON.stringify(['AC','Kitchen Set','Dipan','Sofa','Meja Makan','SHM']),
    images:'[]'
  });

  insert.run({
    status:'DIJUAL', jenis:'Rumah PIK 2 Tahap 1', title:'Rumah PIK 2 Tahap 1 — 3+1 KT, 2 Lantai',
    description:'Rumah di kawasan PIK 2 Tahap 1. Luas tanah 6×15 m², 3+1 kamar tidur, 2 lantai. Semi furnished. Harga 3,2 M, dapat dinegosiasikan.',
    price:3200000000, price_label:'Rp 3,2 Miliar', negotiable:1,
    land_size:'6x15', building_size:null, bedrooms:'3+1', floors:2,
    certificate:null, facing:null,
    tags:JSON.stringify(['Semi Furnished','PIK 2','Nego']),
    images:'[]'
  });

  insert.run({
    status:'DIJUAL', jenis:'Rumah PIK 2 Tahap 2', title:'Rumah PIK 2 Tahap 2 — 3+1 KT, 2 Lantai',
    description:'Rumah di kawasan PIK 2 Tahap 2. Luas tanah 8×15 m², 3+1 kamar tidur, 2 lantai. Sertifikat PPJB. Harga 4,3 M.',
    price:4300000000, price_label:'Rp 4,3 Miliar', negotiable:0,
    land_size:'8x15', building_size:null, bedrooms:'3+1', floors:2,
    certificate:'PPJB', facing:null,
    tags:JSON.stringify(['PIK 2','PPJB']),
    images:'[]'
  });
}

module.exports = db;
