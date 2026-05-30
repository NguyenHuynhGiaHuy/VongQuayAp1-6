import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'db.json');

app.use(express.json());

// Initialize local JSON Database if it doesn't exist
function initDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const defaultData = {
      spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/1nS0t1v6eJSOLyKmY-32LfqNEYDnKlNeNUGoL000Sh3k/edit?usp=sharing',
      sheetTabName: 'Trúng thưởng',
      winners: [],
      config: {
        soundEffectsEnabled: true,
        logoUrl: ''
      }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), 'utf-8');
    console.log('Successfully initialized local database db.json');
  }
}

// Read database helper
function readDatabase() {
  initDatabase();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading db.json:', error);
    return {
      spreadsheetUrl: '',
      sheetTabName: 'Trúng thưởng',
      winners: [],
      config: {}
    };
  }
}

// Write database helper
function writeDatabase(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('Error writing to db.json:', error);
    return false;
  }
}

// =========================================================
// API ENDPOINTS FOR LOCAL DATABASE PERSISTENCE
// =========================================================

// Get complete database (config + winners list)
app.get('/api/db', (req, res) => {
  const db = readDatabase();
  res.json(db);
});

// Save configurations from the admin panel
app.post('/api/config', (req, res) => {
  const { spreadsheetUrl, sheetTabName, logoUrl } = req.body;
  const db = readDatabase();
  
  if (spreadsheetUrl !== undefined) db.spreadsheetUrl = spreadsheetUrl;
  if (sheetTabName !== undefined) db.sheetTabName = sheetTabName;
  if (!db.config) db.config = {};
  if (logoUrl !== undefined) db.config.logoUrl = logoUrl;
  
  writeDatabase(db);
  res.json({ success: true, db });
});

// Get winners list
app.get('/api/winners', (req, res) => {
  const db = readDatabase();
  res.json(db.winners || []);
});

// Save a single winner
app.post('/api/winners', (req, res) => {
  const winner = req.body;
  if (!winner || !winner.id) {
    return res.status(400).json({ error: 'Dữ liệu người trúng thưởng không hợp lệ' });
  }

  const db = readDatabase();
  if (!db.winners) db.winners = [];
  
  // Find and update or insert
  const index = db.winners.findIndex((w: any) => w.id === winner.id);
  if (index !== -1) {
    db.winners[index] = { ...db.winners[index], ...winner };
  } else {
    db.winners.unshift(winner); // New winners on top
  }

  writeDatabase(db);
  res.json({ success: true, winner, allWinners: db.winners });
});

// Mark winners as synced
app.post('/api/winners/sync', (req, res) => {
  const { ids, sheetSynced } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ error: 'Thiếu mảng ids người trúng thưởng' });
  }

  const db = readDatabase();
  if (!db.winners) db.winners = [];

  db.winners = db.winners.map((w: any) => {
    if (ids.includes(w.id)) {
      return { ...w, sheetSynced };
    }
    return w;
  });

  writeDatabase(db);
  res.json({ success: true, allWinners: db.winners });
});

// Clear list of winners (for reset/admin utility)
app.post('/api/winners/clear', (req, res) => {
  const db = readDatabase();
  db.winners = [];
  writeDatabase(db);
  res.json({ success: true, message: 'Đã xóa toàn bộ lịch sử trúng thưởng' });
});

// Serve Vite files or assets
async function startServer() {
  initDatabase();

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Local Database Server] running of http://localhost:${PORT}`);
  });
}

startServer();
