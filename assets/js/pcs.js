"use strict";

// Giữ khung/spec PC đang có; tên, giá và ảnh cùng lấy từ nguồn JSON của giỏ.
async function loadDemoPCs() {
    const status=document.getElementById('pc-status');
    const cards=[...document.querySelectorAll('.product-card')];
    cards.forEach(card=>{card.querySelector('.btn-add-cart').disabled=true;});
    status.textContent='Đang tải cấu hình demo...';
    try {
        const products=await fetchDemoPCs();
        cards.forEach((card,index)=>{
            const product=products[index];
            if(!product){card.hidden=true;return;}
            card.querySelector('.product-title').textContent=product.name;
            card.querySelector('.product-price').textContent=formatMoney(product.price,'VND');
            setProductImage(card.querySelector('img'),product.image,product.name);
            card.querySelector('.btn-add-cart').disabled=false;
        });
        status.textContent='Giá VND minh họa từ dữ liệu cấu hình của quán.';
    }catch(error){showError(status,error,loadDemoPCs);}
}
loadDemoPCs();
