const http = require('http');
const WebSocket = require('ws');

// Create both HTTP and WebSocket servers
const server = http.createServer();
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
    console.log('✅ Client connected via WebSocket');

    ws.on('message', (message) => {
        try {
            const raw = message.toString();
            const data = JSON.parse(raw);
            if (!data.sender) {
                data.sender = data.id || 'WhatsApp';
            }

            console.log(`📱 Received WS Message: Sender: ${data.sender}, Text: ${data.text}`);

            // Broadcast to all other connected clients (like index.html)
            wss.clients.forEach(client => {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify(data));
                }
            });
        } catch (e) {
            console.error("Error parsing WS JSON:", e, "raw:", message.toString());
        }
    });

    ws.on('close', () => {
        console.log('❌ Client disconnected');
    });
});

// This function handles the HTTP POST from the Android Phone
server.on('request', (req, res) => {
    if (req.method === 'POST' && req.url === '/send') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            try {
                // Parse the JSON sent by the phone
                const data = JSON.parse(body);
                
                console.log(`📱 Received Message: Sender: ${data.sender}, Text: ${data.text}`);
                
                // Broadcast this message to all connected browsers (like index.html)
                wss.clients.forEach(client => {
                    if (client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify(data));
                    }
                });
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success' }));
                
            } catch (e) {
                console.error("Error parsing JSON:", e);
                res.writeHead(400);
                res.end("Invalid JSON");
            }
        });
    } else {
        // For any other requests (like fetching index.html if you serve it here)
        res.writeHead(404);
        res.end("Not Found");
    }
});

// Start the server on port 8080
server.listen(8080, () => {
    console.log("🚀 Server running at http://192.168.1.2:8080");
});