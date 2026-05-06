// ===== 百变马丁 - 游戏模式 =====
import { db } from '../firebase.js';
import { ref, get, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 身份池
const roles = [
    "女巫",
    "小老鼠",
    "小矮人",
    "圣诞老人",
    "囚犯",
    "灯神",
    "预言家"
];

// 模式名称
export const name = "百变马丁";

// 初始 gameState
export const initialState = {
    currentRole: "",
    history: [],
    drawIndex: 0
};

// 渲染游戏 UI（返回 HTML）
export function renderUI(gameState, isAdmin) {
    const currentRole = gameState.currentRole || "";
    const history = gameState.history || [];

    return `
        <div class="martin-game">
            <h2>🎭 百变马丁</h2>

            <div id="roleDisplay" class="role-display">
                ${currentRole ? "👉 当前身份：" + currentRole : "点击抽取身份"}
            </div>

            ${isAdmin ? `
            <button id="drawBtn" onclick="window.drawRole()" class="btn-action btn-draw">
                抽取身份
            </button>
            ` : ``}

            <div class="role-history">
                <h4>抽取记录</h4>
                <div id="roleHistory"></div>
            </div>
        </div>
    `;
}

// 渲染后回调（处理动态内容）
export function afterRender(gameState) {
    const history = gameState.history || [];
    if (history.length > 0) {
        renderRoleHistory(history);
    }
}

// 抽取身份
async function drawRoleInner(roomId) {
    if (window.isDrawing) return;
    window.isDrawing = true;

    const role = roles[Math.floor(Math.random() * roles.length)];

    if (!db) {
        const el = document.getElementById("roleDisplay");
        if (el) el.innerText = "👉 当前身份：" + role;
        setTimeout(() => { window.isDrawing = false; }, 500);
        return;
    }

    try {
        const roomRef = ref(db, 'rooms/' + roomId);
        const snapshot = await get(roomRef);
        const data = snapshot.val();

        const gameState = data.gameState || { history: [], drawIndex: 0 };
        const newHistory = [...(gameState.history || []), role];

        await update(roomRef, {
            gameState: {
                currentRole: role,
                history: newHistory,
                drawIndex: newHistory.length
            }
        });

        setTimeout(() => { window.isDrawing = false; }, 500);
    } catch (err) {
        console.error("抽身份失败:", err);
        const el = document.getElementById("roleDisplay");
        if (el) el.innerText = "👉 当前身份：" + role;
        window.isDrawing = false;
    }
}

// 历史记录渲染
function renderRoleHistory(history) {
    const container = document.getElementById("roleHistory");
    if (!container) return;

    container.innerHTML = "";

    history.slice().reverse().forEach((role, index) => {
        const div = document.createElement("div");
        div.className = "role-item";
        const roundNum = history.length - index;

        div.innerHTML = `
            <span class="role-index">第${roundNum}轮</span>
            <span class="role-name">${role}</span>
        `;
        container.appendChild(div);
    });
}

// 暴露给 room.js 注册的 action
export const actions = {
    drawRole: drawRoleInner
};
