"use strict";

// Giữ key giỏ cũ. Món cũ chưa có currency được hiểu là VND.
// USD từ API và VND của PC mẫu phải tính riêng, không cộng hai đơn vị tiền.
const Cart = {
    read() {
        try {
            const value = JSON.parse(localStorage.getItem(SHOP_CONFIG.cartKey) || "[]");
            if (!Array.isArray(value)) return [];
            return value.filter(item => item && typeof item.name === "string" && Number.isFinite(item.price) && item.price >= 0 && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 99)
                .map(item => ({ ...item, image: safeImage(item.image), currency: item.currency === "USD" ? "USD" : "VND",
                    maxQty: Number.isInteger(item.maxQty) && item.maxQty > 0 ? Math.min(item.maxQty, 99) : 99,
                    qty: Math.min(item.qty, 99) }));
        } catch { return []; }
    },
    save(items) {
        writeStore(SHOP_CONFIG.cartKey, items);
        this.updateBadge();
    },
    add(product, quantity) {
        if (!product || typeof product.name !== "string" || !product.name.trim() || !Number.isFinite(product.price) || product.price < 0 || !["USD", "VND"].includes(product.currency)) {
            throw new Error("Thông tin sản phẩm chưa hợp lệ.");
        }
        // 0 là hết hàng, không dùng || 99 vì sẽ biến stock 0 thành còn hàng.
        const max = Math.min(product.maxQty ?? 99, 99);
        if (!Number.isInteger(max) || max < 1) throw new Error("Sản phẩm đã hết hàng.");
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > max) throw new Error("Số lượng không hợp lệ.");
        const cart = this.read();
        const existing = cart.find(item => item.currency === product.currency &&
            (product.id ? (item.id === product.id || (!item.id && item.name === product.name)) : item.name === product.name));
        if ((existing?.qty || 0) + quantity > max) throw new Error(`Tối đa ${max} sản phẩm cho mục này.`);
        if (existing) Object.assign(existing, product, { qty: existing.qty + quantity });
        else cart.push({ ...product, qty: quantity });
        // Chỉ báo đã thêm nếu ghi storage thành công.
        this.save(cart);
    },
    updateBadge() {
        const count = this.read().reduce((sum, item) => sum + item.qty, 0);
        document.querySelectorAll(".cart-count-badge").forEach(badge => {
            badge.textContent = count;
            badge.style.display = count ? "inline-block" : "none";
        });
    },
    change(index, delta) {
        const cart = this.read();
        if (!cart[index]) return;
        const next = cart[index].qty + delta;
        const stock = this.products?.find(item => item.currency === cart[index].currency &&
            (item.id === cart[index].id || item.name === cart[index].name))?.maxQty ?? cart[index].maxQty;
        if (next > stock && delta > 0) { showToast("Đã đạt số lượng tối đa theo nguồn dữ liệu."); return; }
        if (next <= 0) cart.splice(index, 1);
        else cart[index].qty = next;
        try { this.save(cart); this.render(); } catch { showToast("Không lưu được giỏ."); }
    },
    async resolve() {
        const cart = this.read();
        const pcs = cart.some(item => item.currency === "VND") ? await fetchDemoPCs() : [];
        // USD lấy lại giá/stock theo ID; VND lấy từ file PC demo, không tin giá storage.
        const ids = [...new Set(cart.filter(item=>item.currency==='USD').map(item=>item.id))];
        const source = await Promise.all(ids.map(id=>ShopAPI.getProduct(id)));
        return cart.map(item=>{
            if(item.currency==='USD') {
                const p=source.find(product=>product.id===item.id);
                return {...item,name:p.title,price:p.price,image:p.thumbnail,maxQty:Math.min(p.stock||0,99)};
            }
            const pc=pcs.find(pc=>pc.id===item.id||pc.name===item.name);
            if(!pc)throw new Error('Có cấu hình PC cũ không còn trong dữ liệu. Hãy xóa mục đó trong giỏ.');
            return {...item,...pc,qty:item.qty};
        });
    },
    totals(rows) {
        const totals = {};
        rows.forEach(item=>{totals[item.currency]=(totals[item.currency]||0)+Math.round(item.price*100)*item.qty;});
        // Giá lưu và tính theo cent cho USD; chuyển về đơn vị khi hiển thị.
        return Object.fromEntries(Object.entries(totals).map(([currency,value])=>[currency,value/100]));
    },
    async render() {
        const current = this.renderNumber = (this.renderNumber || 0) + 1;
        const body = document.getElementById("qmcCartBody");
        const total = document.getElementById("qmcCartTotal");
        if (!body || !total) return;
        body.textContent = "Đang kiểm tra giỏ...";
        document.getElementById('btnCheckout').disabled = true;
        let cart;
        try { cart = await this.resolve(); if(current !== this.renderNumber)return; }
        catch(error) {
            if(current !== this.renderNumber)return;
            // Vẫn cho xóa mục bị lỗi để người dùng không bị kẹt trong giỏ.
            cart = this.read();
            const message=document.createElement('p'); message.className='text-danger';message.textContent=error.message;
            body.replaceChildren(message);
            cart.forEach((item,index)=>{const button=document.createElement('button');button.className='btn btn-outline-danger btn-sm m-1';button.textContent='Xóa '+item.name;button.onclick=()=>{try{this.save(this.read().filter((_,i)=>i!==index));this.render();}catch(e){showToast(e.message)}};body.append(button);});
            total.textContent='Chưa tính được'; return;
        }
        this.products = cart;
        const valid = cart.length>0 && cart.every(item=>item.maxQty>=item.qty);
        document.getElementById('btnCheckout').disabled = !valid;
        body.replaceChildren();
        const totals = {};
        if (!cart.length) body.textContent = "Giỏ hàng đang trống.";
        cart.forEach((item, index) => {
            const row = document.createElement("div");
            row.className = "cart-row";
            const image = document.createElement("img");
            setProductImage(image, item.image, item.name);
            const info = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = item.name;
            const price = document.createElement("p");
            price.className = "mb-0 small text-secondary";
            price.textContent = formatMoney(item.price * item.qty, item.currency);
            info.append(title, price);
            const controls = document.createElement("div");
            controls.className = "d-flex align-items-center gap-2";
            const quantity = document.createElement("span");
            quantity.textContent = item.qty;
            const minus = document.createElement("button");
            const plus = document.createElement("button");
            minus.textContent = "−";
            plus.textContent = "+";
            [minus, plus].forEach(button => { button.className = "btn btn-sm btn-outline-secondary"; button.type = "button"; });
            minus.setAttribute("aria-label", `Giảm số lượng ${item.name}`);
            plus.setAttribute("aria-label", `Tăng số lượng ${item.name}`);
            minus.addEventListener("click", () => this.change(index, -1));
            plus.addEventListener("click", () => this.change(index, 1));
            controls.append(minus, quantity, plus);
            row.append(image, info, controls);
            body.append(row);
            totals[item.currency] = (totals[item.currency] || 0) + item.price * item.qty;
        });
        total.textContent = Object.entries(totals).map(([currency, value]) => formatMoney(value, currency)).join(" · ") || "0";
        if(!valid && cart.length) {const message=document.createElement('p');message.className='text-danger';message.textContent='Có số lượng vượt tồn kho mẫu. Giảm hoặc xóa trước khi tiếp tục.';body.append(message);}
    }
};

window.addEventListener("storage", event => {
    if (event.key === SHOP_CONFIG.cartKey) { Cart.updateBadge(); Cart.render(); }
});
