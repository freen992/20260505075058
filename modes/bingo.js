// ===== BINGO - 游戏模式 =====

// 模式名称
export const name = "BINGO";

// 初始 gameState
export const initialState = {
    numbers: [],
    currentNumber: null,
    calledNumbers: [],
    drawIndex: 0
};

// 渲染游戏 UI
export function renderUI(gameState, isAdmin) {
    const currentNumber = gameState.currentNumber;
    const calledNumbers = gameState.calledNumbers || [];

    return `
        <div class="bingo-game">
            <h2>🎯 BINGO</h2>

            <div id="bingoDisplay" class="bingo-display">
                ${currentNumber !== null && currentNumber !== undefined ? "👉 当前号码：" + currentNumber : "等待抽取"}
            </div>

            ${isAdmin ? `
            <button id="drawBtn" onclick="window.drawBingoNumber()" class="btn-action btn-draw">
                抽取号码
            </button>
            ` : ``}

            <div class="bingo-history">
                <h4>已抽号码</h4>
                <div id="bingoHistory" class="bingo-numbers">
                    ${calledNumbers.length > 0 ? calledNumbers.map(n => `<span class="bingo-ball">${n}</span>`).join("") : "暂无"}
                </div>
            </div>
        </div>
    `;
}

// 渲染后回调
export function afterRender(gameState) {
    // BINGO 暂无需要动态处理的内容
}

// 抽取号码（占位，后续实现）
async function drawBingoNumberInner(roomId) {
    // TODO: 实现 BINGO 抽号逻辑
    console.log("BINGO drawNumber - 待实现, roomId:", roomId);
}

// 暴露 actions
export const actions = {
    drawBingoNumber: drawBingoNumberInner
};
