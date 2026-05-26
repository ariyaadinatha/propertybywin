require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const session = require('express-session');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 8 * 60 * 60 * 1000 } // 8 hours
}));

app.use('/api',       require('./routes/api'));
app.use('/api/admin', require('./routes/admin'));

// SPA fallback for /admin/*
app.get('/admin', (req, res) =>
  res.sendFile(path.join(__dirname, '../public/admin/index.html'))
);

app.listen(PORT, () =>
  console.log(`PropertyByWin running → http://localhost:${PORT}`)
);
