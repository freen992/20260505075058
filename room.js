// ===== 房间页逻辑 =====
import { db } from './firebase.js';
import { ref, set, push, onValue, onDisconnect, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import * as martinMode from './modes/martin.js';
import * as bingoMode from './modes/bingo.js';
import * as monopolyMode from './modes/monopoly.js';

// 游戏模式注册表
const gameModes = {
    martin: martinMode,
    bingo: bingoMode,
    monopoly: monopolyMode
};

// 游戏名称映射
const gameNames = {
    martin: "百变马丁",
    monopoly: "大富翁",
    bingo: "BINGO"
};

// 获取 URL 参数
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get("room") || "00000";
const gameType = urlParams.get("type") || "unknown";
const isAdmin = urlParams.get("admin") === "1";

// 当前玩家信息
const playerId = "p_" + Math.random().toString(36).substr(2, 8);
const playerNames = ["疾风", "星辰", "破晓", "雷霆", "幻影", "极光", "霜月", "烈焰"];
const playerName = playerNames[Math.floor(Math.random() * playerNames.length)];

// 状态
let isReady = false;
let roomData = null;

// ===== 初始化页面 =====
function initRoom() {
    document.getElementById("roomIdDisplay").textContent = roomId;
    document.getElementById("gameNameDisplay").textContent = gameNames[gameType] || gameType;

    // 管理员显示开始按钮
    if (isAdmin) {
        document.getElementById("btnStart").style.display = "inline-block";
    }

    // 粒子背景
    initParticlesRoom();

    // 连接 Firebase
    joinRoomInFirebase();
    listenRoomData();
    listenChatMessages();

    // 注册游戏模式的 actions 到 window
    registerModeActions(gameType);

    // 聊天回车发送
    document.getElementById("chatInput").addEventListener("keydown", (e) => {
        if (e.key === "Enter") sendMessage();
    });

    // 关闭页面时移除玩家
    window.addEventListener("beforeunload", () => {
        leaveRoom();
    });
}

// ===== 注册游戏模式的 actions =====
function registerModeActions(mode) {
    const modeModule = gameModes[mode];
    if (!modeModule || !modeModule.actions) return;

    Object.entries(modeModule.actions).forEach(([actionName, actionFn]) => {
        window[actionName] = () => actionFn(roomId);
    });
}

// ===== Firebase 房间操作 =====
function joinRoomInFirebase() {
    const playerRef = ref(db, `rooms/${roomId}/players/${playerId}`);
    set(playerRef, {
        name: playerName,
        ready: false,
        isAdmin: isAdmin,
        joinedAt: Date.now()
    });

    onDisconnect(playerRef).remove();
}

function leaveRoom() {
    remove(ref(db, `rooms/${roomId}/players/${playerId}`));
}

function listenRoomData() {
    const roomRef = ref(db, `rooms/${roomId}`);
    onValue(roomRef, (snapshot) => {
        roomData = snapshot.val();
        if (!roomData) {
            showNotification("房间不存在或已关闭");
            return;
        }
        updatePlayerList(roomData.players);
        updateOnlineCount(roomData.players);

        // 更新游戏名称（从 Firebase 数据获取）
        const currentMode = roomData.game || roomData.type || gameType;
        const nameEl = document.getElementById("gameNameDisplay");
        if (nameEl) nameEl.textContent = gameNames[currentMode] || currentMode;

        // 更新游戏内容
        if (roomData.status === "playing") {
            renderGame(currentMode, roomData.gameState || {});
        }
    });
}

// ===== 游戏渲染（通过模式动态加载）=====
function renderGame(mode, gameState) {
    const modeModule = gameModes[mode];

    if (modeModule) {
        // 有注册的模式 → 用模式的 renderUI
        document.getElementById("gameContent").innerHTML = modeModule.renderUI(gameState, isAdmin);
        modeModule.afterRender(gameState);
    } else {
        // 未注册的模式 → 显示占位
        document.getElementById("gameContent").innerHTML = `
            <div class="game-active">
                <div style="font-size:48px;margin-bottom:16px">🎮</div>
                <h3>游戏进行中</h3>
                <p style="color:#5a6a8a;margin-top:8px">${gameNames[mode] || mode}</p>
            </div>
        `;
    }
}

function listenChatMessages() {
    const chatRef = ref(db, `rooms/${roomId}/chat`);
    onValue(chatRef, (snapshot) => {
        const chatContainer = document.getElementById("chatMessages");
        chatContainer.innerHTML = "";
        snapshot.forEach((child) => {
            const msg = child.val();
            appendChatMessage(msg.name, msg.text);
        });
    });
}

// ===== 玩家列表更新 =====
function updatePlayerList(players) {
    const list = document.getElementById("playerList");
    list.innerHTML = "";

    if (!players) {
        list.innerHTML = '<div style="color:#3a4a6a;font-size:13px">等待玩家加入...</div>';
        return;
    }

    Object.entries(players).forEach(([id, player]) => {
        const div = document.createElement("div");
        div.className = "player-item" + (player.ready ? " ready" : "") + (player.isAdmin ? " is-admin" : "");
        div.innerHTML = `
            <div class="player-avatar">${player.isAdmin ? "👑" : "🎮"}</div>
            <div class="player-name">${player.name}${id === playerId ? " (你)" : ""}</div>
            <span class="player-status ${player.isAdmin ? 'admin' : player.ready ? 'ready-status' : 'waiting'}">
                ${player.isAdmin ? "房主" : player.ready ? "已准备" : "等待中"}
            </span>
        `;
        list.appendChild(div);
    });
}

function updateOnlineCount(players) {
    const count = players ? Object.keys(players).length : 0;
    document.getElementById("onlineCount").textContent = count;
}

// ===== 操作按钮 =====
function toggleReady() {
    isReady = !isReady;
    const btn = document.getElementById("btnReady");

    if (isReady) {
        btn.textContent = "取消准备";
        btn.classList.add("is-ready");
    } else {
        btn.textContent = "准备";
        btn.classList.remove("is-ready");
    }

    set(ref(db, `rooms/${roomId}/players/${playerId}/ready`), isReady);
}

function startGame() {
    if (!isAdmin) {
        showNotification("只有管理员可以开始游戏");
        return;
    }

    if (roomData && roomData.players) {
        const allReady = Object.values(roomData.players).every(p => p.ready || p.isAdmin);
        if (!allReady) {
            showNotification("请等待所有玩家准备");
            return;
        }
    }

    // 获取当前模式的初始 gameState
    const mode = roomData.game || roomData.type || gameType;
    const modeModule = gameModes[mode];
    const initialGameState = modeModule ? modeModule.initialState : {};

    // 更新游戏状态 + 初始 gameState
    set(ref(db, `rooms/${roomId}`), {
        ...roomData,
        status: "playing",
        gameState: initialGameState
    });
    showNotification("游戏开始！");
}

function exitRoom() {
    leaveRoom();
    location.href = "index.html";
}

// ===== 聊天 =====
function sendMessage() {
    const input = document.getElementById("chatInput");
    const text = input.value.trim();
    if (!text) return;

    input.value = "";

    const chatRef = ref(db, `rooms/${roomId}/chat`);
    push(chatRef, {
        name: playerName,
        text: text,
        timestamp: Date.now(),
        playerId: playerId
    });
}

function appendChatMessage(name, text) {
    const container = document.getElementById("chatMessages");
    const div = document.createElement("div");
    div.className = "chat-msg";
    div.innerHTML = `<span class="msg-name">${name}</span>${escapeHtml(text)}`;
    container.appendChild(div);

    while (container.children.length > 20) {
        container.removeChild(container.firstChild);
    }

    container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// ===== 通知 =====
function showNotification(msg) {
    const div = document.createElement("div");
    div.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 195, 255, 0.15);
        border: 1px solid rgba(0, 195, 255, 0.3);
        color: #00c3ff;
        padding: 12px 28px;
        border-radius: 12px;
        font-size: 14px;
        z-index: 200;
        animation: fadeIn 0.3s ease;
        backdrop-filter: blur(10px);
    `;
    div.textContent = msg;
    document.body.appendChild(div);

    setTimeout(() => {
        div.style.opacity = "0";
        div.style.transition = "opacity 0.3s";
        setTimeout(() => div.remove(), 300);
    }, 2500);
}

// ===== 粒子背景（房间版） =====
function initParticlesRoom() {
    const canvas = document.getElementById("particles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let particles = [];
    let w, h;

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 40; i++) {
        particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            size: Math.random() * 1.5 + 0.5,
            speedX: (Math.random() - 0.5) * 0.3,
            speedY: (Math.random() - 0.5) * 0.3,
            opacity: Math.random() * 0.3 + 0.05
        });
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => {
            p.x += p.speedX;
            p.y += p.speedY;
            if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) {
                p.x = Math.random() * w;
                p.y = Math.random() * h;
            }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 195, 255, ${p.opacity})`;
            ctx.fill();
        });
        requestAnimationFrame(animate);
    }

    animate();
}

// ===== 暴露函数到 window（供 HTML onclick 调用）=====
window.toggleReady = toggleReady;
window.startGame = startGame;
window.exitRoom = exitRoom;
window.sendMessage = sendMessage;

// ===== 启动 =====
initRoom();
