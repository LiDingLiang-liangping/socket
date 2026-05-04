const WebSocket = require('ws');
const http = require('http');

const PORT = process.env.PORT || 8080;

// 创建一个简单的 HTTP 响应（用于 Render 健康检查）
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('CloudLink V4 服务器运行中\n');
});

const wss = new WebSocket.Server({ server });

// 存储所有连接，按 "房间名" 分组
const rooms = {};

wss.on('connection', (ws) => {
    let myRoom = null;

    ws.on('message', (raw) => {
        let data;
        try {
            data = JSON.parse(raw.toString());
        } catch (e) {
            // CloudLink V4 可能发纯文本，也兼容
            data = { type: 'broadcast', text: raw.toString() };
        }

        // CloudLink V4 的格式通常是: {"method":"set","name":"变量名","value":"值"}
        // 或者: {"method":"create","name":"房间名"}
        
        const roomId = data.room || data.name || 'default';
        myRoom = roomId;

        // 确保房间存在
        if (!rooms[roomId]) {
            rooms[roomId] = new Set();
        }
        rooms[roomId].add(ws);

        // 广播给同房间其他人
        const msg = JSON.stringify(data);
        rooms[roomId].forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(msg);
            }
        });
    });

    ws.on('close', () => {
        if (myRoom && rooms[myRoom]) {
            rooms[myRoom].delete(ws);
            if (rooms[myRoom].size === 0) {
                delete rooms[myRoom];
            }
        }
    });
});

server.listen(PORT, () => {
    console.log(`CloudLink V4 服务器运行在端口 ${PORT}`);
});
