// ===== 主页逻辑 =====
import { db } from './firebase.js';
import { ref, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 管理员密码（自己改）
const ADMIN_PASSWORD = "666666";

// 当前选择的游戏类型
let currentGameType = "";

// ===== 粒子背景 =====
(function initParticles() {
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

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * w;
            this.y = Math.random() * h;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.opacity = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > w || this.y < 0 || this.y > h) {
                this.reset();
            }
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 195, 255, ${this.opacity})`;
            ctx.fill();
        }
    }

    for (let i = 0; i < 80; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => {
            p.update();
            p.draw();
        });

        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(0, 195, 255, ${0.1 * (1 - dist / 120)})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(animate);
    }

    animate();
})();

// ===== 卡片 3D 倾斜效果 =====
document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = (y - centerY) / 10;
        const rotateY = (centerX - x) / 10;
        card.style.transform = `translateY(-12px) scale(1.05) perspective(500px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    card.addEventListener("mouseleave", () => {
        card.style.transform = "";
    });
});

// ===== 进入游戏（身份选择） =====
function enterGame(type) {
    currentGameType = type;
    document.getElementById("roleModal").style.display = "block";
}

// 选择管理员
function selectAdmin() {
    closeRoleModal();
    document.getElementById("adminModal").style.display = "block";
    document.getElementById("adminPwd").focus();
}

// 选择玩家
function selectPlayer() {
    closeRoleModal();
    document.getElementById("joinModal").style.display = "block";
    document.getElementById("roomIdInput").focus();
}

// ===== 管理员验证 =====
function submitAdmin() {
    const pwd = document.getElementById("adminPwd").value;
    if (pwd === ADMIN_PASSWORD) {
        closeModal();
        createRoom(currentGameType);
    } else {
        shakeElement(document.getElementById("adminPwd"));
        document.getElementById("adminPwd").value = "";
        document.getElementById("adminPwd").placeholder = "密码错误，请重新输入";
    }
}

// 回车提交
document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        if (document.getElementById("adminModal").style.display === "block") {
            submitAdmin();
        } else if (document.getElementById("joinModal").style.display === "block") {
            submitJoin();
        }
    }
});

// ===== 创建房间 =====
function createRoom(type) {
    const roomId = Math.floor(Math.random() * 90000) + 10000;
    const gameNames = {
        martin: "百变马丁",
        monopoly: "大富翁",
        bingo: "BINGO"
    };

    // 写入 Firebase
    set(ref(db, "rooms/" + roomId), {
        game: type,
        name: gameNames[type] || type,
        createdAt: Date.now(),
        status: "waiting",
        players: {},
        gameState: {}
    }).then(() => {
        console.log("✅ 房间已创建:", roomId);
    }).catch(err => {
        console.error("❌ 创建房间失败:", err);
    });

    // 跳转到房间页
    location.href = `room.html?room=${roomId}&type=${type}&admin=1`;
}

// ===== 加入房间 =====
function submitJoin() {
    const roomId = document.getElementById("roomIdInput").value.trim();
    if (!roomId) {
        shakeElement(document.getElementById("roomIdInput"));
        return;
    }
    closeJoinModal();
    location.href = `room.html?room=${roomId}&type=${currentGameType}`;
}

// ===== 弹窗控制 =====
function closeModal() {
    document.getElementById("adminModal").style.display = "none";
    document.getElementById("adminPwd").value = "";
    document.getElementById("adminPwd").placeholder = "输入管理员密码";
}

function closeJoinModal() {
    document.getElementById("joinModal").style.display = "none";
    document.getElementById("roomIdInput").value = "";
}

function closeRoleModal() {
    document.getElementById("roleModal").style.display = "none";
}

// 点击遮罩关闭
window.onclick = function(e) {
    if (e.target.classList.contains("modal")) {
        e.target.style.display = "none";
    }
};

// ===== 抖动动画 =====
function shakeElement(el) {
    el.style.animation = "none";
    el.offsetHeight;
    el.style.animation = "shake 0.4s ease";
    setTimeout(() => { el.style.animation = ""; }, 400);
}

const shakeStyle = document.createElement("style");
shakeStyle.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-8px); }
        50% { transform: translateX(8px); }
        75% { transform: translateX(-4px); }
    }
`;
document.head.appendChild(shakeStyle);

// ===== 暴露函数到 window（供 HTML onclick 调用）=====
window.enterGame = enterGame;
window.selectAdmin = selectAdmin;
window.selectPlayer = selectPlayer;
window.submitAdmin = submitAdmin;
window.submitJoin = submitJoin;
window.closeModal = closeModal;
window.closeJoinModal = closeJoinModal;
window.closeRoleModal = closeRoleModal;
