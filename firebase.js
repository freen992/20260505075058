// ===== Firebase 配置（ESM 模块方式）=====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyC2ZDZdoLMW3_D2tA1sSpQ09PLadBuparM",
    authDomain: "wznrooms.firebaseapp.com",
    databaseURL: "https://wznrooms-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "wznrooms",
    storageBucket: "wznrooms.firebasestorage.app",
    messagingSenderId: "1001108176310",
    appId: "1:1001108176310:web:a34b340074509ce7605517",
    measurementId: "G-E7XD0NMRXS"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

console.log("✅ Firebase 连接成功");
