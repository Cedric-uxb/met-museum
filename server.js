const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

const DEFAULT_PORT = 8080; // 避开 3000，避免浏览器 HSTS
const PORT = Number.parseInt(process.env.PORT || String(DEFAULT_PORT), 10) || DEFAULT_PORT;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');

// 检查前端文件是否存在
const indexPath = path.join(PUBLIC_DIR, 'index.html');
console.log('Checking frontend file:', indexPath);
console.log('File exists:', fs.existsSync(indexPath));

if (!fs.existsSync(indexPath)) {
  console.error('❌ ERROR: public/index.html not found!');
  console.error('Please create the file at:', indexPath);
  process.exit(1);
}

// 内存数据库
let collections = [
  { id: 1, title: '希腊与罗马艺术', title_en: 'Greek & Roman Art', description: '从新石器时代至罗马帝国时期，涵盖雕塑、陶瓶与青铜器，古典美学的永恒典范', category: 'ancient', image_url: 'https://images.unsplash.com/photo-1545989253-02cc26577f88?q=80&w=800&auto=format&fit=crop', object_id: 248904, era: '公元前900年-公元330年', sort_order: 1 },
  { id: 2, title: '古埃及艺术', title_en: 'Egyptian Art', description: '丹铎神庙与法老时代的永恒艺术，见证尼罗河畔的辉煌文明', category: 'ancient', image_url: 'https://images.unsplash.com/photo-1564399580075-5dfe19c205f3?q=80&w=800&auto=format&fit=crop', object_id: 544864, era: '公元前3000年-公元4世纪', sort_order: 2 },
  { id: 3, title: '欧洲绘画', title_en: 'European Paintings', description: '从文艺复兴到印象派，梵高、维米尔与德加的传世杰作', category: 'painting', image_url: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?q=80&w=800&auto=format&fit=crop', object_id: 436532, era: '13世纪-19世纪', sort_order: 3 },
  { id: 4, title: '亚洲艺术', title_en: 'Asian Art', description: '中国青铜器、日本浮世绘与东南亚佛像的东方美学', category: 'asian', image_url: 'https://images.unsplash.com/photo-1577720580479-7d839d829c73?q=80&w=800&auto=format&fit=crop', object_id: 39735, era: '公元前3000年-现代', sort_order: 4 },
  { id: 5, title: '伊斯兰艺术', title_en: 'Islamic Art', description: '精美的地毯、陶瓷与书法，展现阿拉伯世界的几何之美', category: 'islamic', image_url: 'https://images.unsplash.com/photo-1580136608260-4eb11f4b64fe?q=80&w=800&auto=format&fit=crop', object_id: 451725, era: '7世纪-19世纪', sort_order: 5 },
  { id: 6, title: '现当代艺术', title_en: 'Modern & Contemporary', description: '毕加索、波洛克与沃霍尔，二十世纪艺术的先锋革命', category: 'modern', image_url: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?q=80&w=800&auto=format&fit=crop', object_id: 489992, era: '1900年至今', sort_order: 6 }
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

  // 根路径 -> 前端页面
  if (url === '/' || url === '/index.html') {
    serveFile(res, indexPath, 'text/html; charset=utf-8');
    return;
  }

  // API: 馆藏列表
  if (url === '/api/collections' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, data: collections }));
    return;
  }

  // API: 单个馆藏
  const colMatch = url.match(/^\/api\/collections\/(\d+)$/);
  if (colMatch && method === 'GET') {
    const item = collections.find(c => c.id == colMatch[1]);
    res.writeHead(item ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(item ? { success: true, data: item } : { error: 'Not found' }));
    return;
  }

  // API: Met Museum 代理 - 搜索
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

  // API: Met Museum 代理 - 对象详情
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

  // API: 提交预约
  if (url === '/api/bookings' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!data.name || !data.email || !data.visit_date) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: '请填写完整信息' }));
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
        res.end(JSON.stringify({ success: true, bookingId: booking.id, message: '预约成功' }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // API: 查看预约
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
