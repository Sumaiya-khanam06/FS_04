require("dotenv").config();

const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const mongoose = require("mongoose");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static("public"));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ DB connected"))
    .catch(err => console.log("❌ DB error:", err));

const Message = mongoose.model("Message", new mongoose.Schema({
    username: String,
    message: String,
    time: { type: Date, default: Date.now }
}));

let clients = new Set();
let users = {};

wss.on("connection", async (ws) => {
    clients.add(ws);
    ws.username = null;

    console.log("🔌 Connected");

    const history = await Message.find().sort({ time: 1 }).limit(50);
    ws.send(JSON.stringify({ type: "history", messages: history }));

    ws.on("message", async (data) => {
        const parsed = JSON.parse(data);

        // LOGIN
        if (parsed.type === "login") {
            ws.username = parsed.username;
            users[ws.username] = ws;

            ws.send(JSON.stringify({ type: "auth", success: true }));
            sendUserList();
            return;
        }

        if (!ws.username) return;

        if (!parsed.message) return;

        const msg = {
            username: ws.username,
            message: parsed.message
        };

        await Message.create(msg);
        broadcast(msg);
    });

    ws.on("close", () => {
        clients.delete(ws);
        if (ws.username) delete users[ws.username];
        sendUserList();
    });
});

function broadcast(data) {
    clients.forEach(c => {
        if (c.readyState === WebSocket.OPEN) {
            c.send(JSON.stringify(data));
        }
    });
}

function sendUserList() {
    broadcast({
        type: "users",
        users: Object.keys(users)
    });
}

server.listen(3000, () => {
    console.log("🌐 http://localhost:3000");
});