// ===== 大富翁 - 游戏模式 =====

// 模式名称
export const name = "大富翁";

// 初始 gameState
export const initialState = {
    currentPlayer: null,
    positions: {},
    diceValue: null,
    turn: 0
};

// 渲染游戏 UI
export function renderUI(gameState, isAdmin) {
    const diceValue = gameState.diceValue;

    return `
        <div class="monopoly-game">
            <h2>🏘️ 大富翁</h2>

            <div id="monopolyDisplay" class="monopoly-display">
                ${diceValue ? "🎲 骰子点数：" + diceValue : "等待掷骰子"}
            </div>

            ${isAdmin ? `
            <button id="drawBtn" onclick="window.rollDice()" class="btn-action btn-draw">
                掷骰子
            </button>
            ` : ``}

            <div class="monopoly-info">
                <h4>游戏信息</h4>
                <p style="color:#5a6a8a;font-size:13px">大富翁模式开发中...</p>
            </div>
        </div>
    `;
}

// 渲染后回调
export function afterRender(gameState) {
    // 大富翁暂无需要动态处理的内容
}

// 掷骰子（占位，后续实现）
async function rollDiceInner(roomId) {
    // TODO: 实现大富翁掷骰子逻辑
    console.log("Monopoly rollDice - 待实现, roomId:", roomId);
}

// 暴露 actions
export const actions = {
    rollDice: rollDiceInner
};
