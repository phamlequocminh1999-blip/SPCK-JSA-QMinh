"use strict";
function readStore(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
}
function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { throw new Error("Không lưu được dữ liệu. Hãy kiểm tra quyền lưu trữ trình duyệt."); }
}
function currentUser() {
    const user = readStore(SHOP_CONFIG.userKey, null);
    return user && typeof user.name === "string" && typeof user.email === "string" ? user : null;
}
async function fetchDemoPCs() {
    const response = await fetch(SHOP_CONFIG.pcURL);
    if (!response.ok) throw new Error("Không tải được cấu hình PC demo.");
    const data = await response.json();
    if(!Array.isArray(data) || data.some(item=>!item || typeof item.id!=='string' || typeof item.name!=='string' || !Number.isFinite(item.price) || item.price<0)) throw new Error("Dữ liệu PC demo sai cấu trúc.");
    return data;
}
