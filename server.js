const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

const DEFAULT_PORT = 8080; // Avoid 3000 to reduce localhost HSTS issues.
const PORT = Number.parseInt(process.env.PORT || String(DEFAULT_PORT), 10) || DEFAULT_PORT;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');

// Check that the frontend entry exists.
const indexPath = path.join(PUBLIC_DIR, 'index.html');
console.log('Checking frontend file:', indexPath);
console.log('File exists:', fs.existsSync(indexPath));

if (!fs.existsSync(indexPath)) {
  console.error('❌ ERROR: public/index.html not found!');
  console.error('Please create the file at:', indexPath);
  process.exit(1);
}

// In-memory data store.
let collections = [
  { id: 1, title: 'Greek and Roman Art', title_en: 'Greek and Roman Art', description: 'Sculpture, painted pottery, bronze objects, and classical ideals from the Neolithic era through the Roman Empire.', category: 'ancient', image_url: 'https://images.unsplash.com/photo-1545989253-02cc26577f88?q=80&w=800&auto=format&fit=crop', object_id: 248904, era: '900 BCE-330 CE', sort_order: 1 },
  { id: 2, title: 'Egyptian Art', title_en: 'Egyptian Art', description: 'Monumental works, temple architecture, and objects from the world of the pharaohs along the Nile.', category: 'ancient', image_url: 'https://images.unsplash.com/photo-1564399580075-5dfe19c205f3?q=80&w=800&auto=format&fit=crop', object_id: 544864, era: '3000 BCE-4th century CE', sort_order: 2 },
  { id: 3, title: 'European Paintings', title_en: 'European Paintings', description: 'Masterpieces from the Renaissance through Impressionism, including works associated with Vermeer, Degas, and Van Gogh.', category: 'painting', image_url: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?q=80&w=800&auto=format&fit=crop', object_id: 436532, era: '13th-19th century', sort_order: 3 },
  { id: 4, title: 'Asian Art', title_en: 'Asian Art', description: 'Bronzes, prints, ceramics, sculpture, and sacred objects from across East, South, and Southeast Asia.', category: 'asian', image_url: 'https://images.unsplash.com/photo-1577720580479-7d839d829c73?q=80&w=800&auto=format&fit=crop', object_id: 39735, era: '3000 BCE-present', sort_order: 4 },
  { id: 5, title: 'Islamic Art', title_en: 'Islamic Art', description: 'Carpets, ceramics, calligraphy, metalwork, and architecture shaped by geometry, pattern, and devotion.', category: 'islamic', image_url: 'https://images.unsplash.com/photo-1580136608260-4eb11f4b64fe?q=80&w=800&auto=format&fit=crop', object_id: 451725, era: '7th-19th century', sort_order: 5 },
  { id: 6, title: 'Modern and Contemporary Art', title_en: 'Modern and Contemporary Art', description: 'A changing field of twentieth- and twenty-first-century art, from modernist experiments to contemporary practice.', category: 'modern', image_url: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?q=80&w=800&auto=format&fit=crop', object_id: 489992, era: '1900-present', sort_order: 6 }
];

let bookings = [];
let nextBookingId = 1;

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function serveFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      console.error('File read error:', err);
      res.writeHead(404);
      res.end('Not found: ' + filePath);
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url;
  const method = req.method;
  
  console.log(new Date().toISOString(), method, url);

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // Root path -> frontend page.
  if (url === '/' || url === '/index.html') {
    serveFile(res, indexPath, 'text/html; charset=utf-8');
    return;
  }

  // API: collection list.
  if (url === '/api/collections' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, data: collections }));
    return;
  }

  // API: collection detail.
  const colMatch = url.match(/^\/api\/collections\/(\d+)$/);
  if (colMatch && method === 'GET') {
    const item = collections.find(c => c.id == colMatch[1]);
    res.writeHead(item ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(item ? { success: true, data: item } : { error: 'Not found' }));
    return;
  }

  // API: Met Museum proxy - search.
  const searchMatch = url.match(/^\/api\/met\/search\?q=(.+)$/);
  if (searchMatch && method === 'GET') {
    try {
      const data = await fetchJSON('https://collectionapi.metmuseum.org/public/collection/v1/search?q=' + searchMatch[1] + '&hasImages=true');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, data }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: e.message }));
    }
    return;
  }

  // API: Met Museum proxy - object detail.
  const objMatch = url.match(/^\/api\/met\/object\/(\d+)$/);
  if (objMatch && method === 'GET') {
    try {
      const data = await fetchJSON('https://collectionapi.metmuseum.org/public/collection/v1/objects/' + objMatch[1]);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, data }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: e.message }));
    }
    return;
  }

  // API: create a reservation.
  if (url === '/api/bookings' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!data.name || !data.email || !data.visit_date) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Please complete all required fields.' }));
          return;
        }
        const booking = {
          id: nextBookingId++,
          name: data.name,
          email: data.email,
          visit_date: data.visit_date,
          ticket_type: data.ticket_type || 'general',
          created_at: new Date().toISOString()
        };
        bookings.push(booking);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, bookingId: booking.id, message: 'Reservation confirmed.' }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // API: list reservations.
  if (url === '/api/bookings' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, data: bookings }));
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.on('error', (err) => {
  console.error('');
  console.error('❌ Server failed to start:', err?.message || err);
  if (err && (err.code === 'EADDRINUSE' || err.code === 'EPERM')) {
    console.error('');
    console.error('Try:');
    console.error('  1) PORT=9090 node server.js');
    console.error('  2) HOST=127.0.0.1 PORT=9090 node server.js');
    console.error('  3) Make sure the port is allowed and not blocked by your environment');
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('🏛️  Metropolitan Museum Server');
  console.log('🚀  http://' + HOST + ':' + PORT);
  console.log('📁  Frontend: ' + indexPath);
  console.log('✅  File exists: ' + fs.existsSync(indexPath));
  console.log('');
  console.log('If browser says "secure connection", try:');
  console.log('   1. http://127.0.0.1:' + PORT);
  console.log('   2. Clear browser cache for localhost');
  console.log('   3. Use Incognito/Private mode');
  console.log('');
});
