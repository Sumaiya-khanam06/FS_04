let ws;

document.addEventListener("DOMContentLoaded", () => {

    ws = new WebSocket("ws://localhost:3000");

    const authOverlay = document.getElementById("authOverlay");
    const app = document.getElementById("app");
    const authUser = document.getElementById("authUser");

    const messagesDiv = document.getElementById("messages");
    const usernameInput = document.getElementById("username");
    const messageInput = document.getElementById("messageInput");
    const userList = document.getElementById("userList");

    let chats = [];

    // 🎨 USER COLOR
    function getUserColor(username) {
        let hash = 0;
        for (let i = 0; i < username.length; i++) {
            hash = username.charCodeAt(i) + ((hash << 5) - hash);
        }
        return `hsl(${hash % 360},70%,45%)`;
    }

    // LOGIN
    window.login = () => {
        const username = authUser.value.trim();

        if (!username) {
            alert("Enter username");
            return;
        }

        ws.send(JSON.stringify({
            type: "login",
            username: username
        }));
    };

    // RECEIVE
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);

        // AUTH
        if (data.type === "auth") {
            if (data.success) {
                authOverlay.style.display = "none";
                app.style.display = "flex";
                usernameInput.value = authUser.value;
            }
            return;
        }

        // HISTORY FIX
        if (data.type === "history") {
            chats = data.messages || [];
            render();
            return;
        }

        // USERS
        if (data.type === "users") {
            userList.innerHTML = data.users.map(u => `<li>${u}</li>`).join("");
            return;
        }

        // MESSAGE
        if (!data.username || !data.message) return;

        chats.push(data);
        render();
    };

    // RENDER
    function render() {
        messagesDiv.innerHTML = "";

        chats.forEach(m => {
            const div = document.createElement("div");

            const isMe = m.username === usernameInput.value;

            div.className = "message " + (isMe ? "my-message" : "other-message");

            const color = getUserColor(m.username);

            div.innerHTML = `
                <div style="font-size:11px;color:${color}">
                    ${m.username}
                </div>
                ${m.message}
            `;

            if (isMe) div.style.background = color;

            messagesDiv.appendChild(div);
        });

        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    // SEND
    window.sendMessage = () => {
        const msg = messageInput.value.trim();
        if (!msg) return;

        ws.send(JSON.stringify({ message: msg }));
        messageInput.value = "";
    };

    messageInput.addEventListener("keypress", e => {
        if (e.key === "Enter") sendMessage();
    });
});