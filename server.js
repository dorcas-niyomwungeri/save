const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const SECRET = 'DBPJ';
const messages = [];
const clients = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/login', (req, res) => {
  const { code } = req.body;
  if (code === SECRET) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: 'Wrong secret code 🙅‍♀️' });
  }
});

app.get('/api/messages', (req, res) => {
  res.json(messages.slice(-100));
});

wss.on('connection', (ws) => {
  ws.on('message', (data) => {
    try {
      const parsed = JSON.parse(data);

      if (parsed.type === 'join') {
        clients.set(ws, parsed.user);
        broadcast({ type: 'system', text: `${parsed.user} joined the chat 💕`, time: now() });
      }

      if (parsed.type === 'message') {
        const msg = {
          type: 'message',
          user: parsed.user,
          text: parsed.text,
          time: now()
        };
        messages.push(msg);
        broadcast(msg);
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    const user = clients.get(ws);
    if (user) {
      clients.delete(ws);
      broadcast({ type: 'system', text: `${user} left the chat`, time: now() });
    }
  });
});

function broadcast(data) {
  const str = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(str);
  });
}

function now() {
  const d = new Date();
  let h = d.getHours(), m = d.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n💕 Girls Chat running at http://localhost:${PORT}\n`);
});
