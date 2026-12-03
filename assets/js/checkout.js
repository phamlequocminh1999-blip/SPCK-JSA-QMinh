"use strict";
const checkoutForm=document.getElementById('checkout-form');
const feedback=document.getElementById('checkout-message');
const submitButton=document.getElementById('place-order');
let submitting=false;
const orderId='QMC-'+Date.now();

function checkOrderCart(rows) {
    if(!rows.length)throw new Error('Giỏ hàng đang trống.');
    if(rows.some(item=>item.qty>item.maxQty))throw new Error('Có sản phẩm vượt tồn kho. Hãy chỉnh lại giỏ.');
}
async function loadCheckout() {
    submitButton.disabled=true;
    const user=currentUser();
    if(!user){feedback.textContent='Đăng nhập để xác nhận đơn demo.';document.getElementById('checkout-login').hidden=false;return;}
    document.getElementById('recipient-name').value=user.name;
    document.getElementById('recipient-email').value=user.email;
    feedback.textContent='Đang kiểm tra dữ liệu sản phẩm...';
    try {
        const rows=await Cart.resolve();checkOrderCart(rows);
        const box=document.getElementById('checkout-items');box.replaceChildren();
        rows.forEach(item=>{const p=document.createElement('p');p.textContent=`${item.name} × ${item.qty}: ${formatMoney(item.price*item.qty,item.currency)}`;box.append(p);});
        document.getElementById('checkout-total').textContent=Object.entries(Cart.totals(rows)).map(([currency,value])=>formatMoney(value,currency)).join(' · ');
        submitButton.disabled=false;feedback.textContent='';
    }catch(error){feedback.textContent=error.message;}
}
checkoutForm.addEventListener('submit',async event=>{
    event.preventDefault();if(submitting)return;
    try {
        if(!checkoutForm.reportValidity())return;
        const user=currentUser();if(!user)throw new Error('Bạn cần đăng nhập lại.');
        const name=document.getElementById('recipient-name').value.trim();
        const email=document.getElementById('recipient-email').value.trim().toLowerCase();
        const phone=document.getElementById('recipient-phone').value.trim().replace(/[\s.-]/g,'');
        const address=document.getElementById('recipient-address').value.trim();
        if(name.length<2||name.length>60)throw new Error('Họ tên cần 2–60 ký tự.');
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120)throw new Error('Email chưa hợp lệ.');
        if(!/^(0\d{9}|\+84\d{9})$/.test(phone))throw new Error('Điện thoại cần 10 số bắt đầu 0 hoặc dạng +84.');
        if(address.length<10||address.length>200)throw new Error('Địa chỉ cần 10–200 ký tự.');
        submitting=true;submitButton.disabled=true;
        const rows=await Cart.resolve();checkOrderCart(rows);
        const saved=readStore(SHOP_CONFIG.ordersKey,[]);const orders=Array.isArray(saved)?saved:[];
        if(!orders.some(order=>order?.id===orderId)){
            orders.unshift({id:orderId,owner:user.email,date:new Date().toISOString(),recipient:{name,email,phone,address},items:rows,totals:Cart.totals(rows)});
            writeStore(SHOP_CONFIG.ordersKey,orders);
        }
        // Lưu đơn thành công mới xóa giỏ. Lỗi form/API không được làm mất dữ liệu.
        try{Cart.save([]);}catch{feedback.textContent='Đơn đã lưu nhưng chưa xóa được giỏ. Xem Đơn demo trước khi đặt lại.';return;}
        location.href='orders.html';
    }catch(error){feedback.textContent=error.message;submitButton.disabled=false;}
    finally{submitting=false;}
});
document.getElementById('reload-checkout').addEventListener('click',loadCheckout);
loadCheckout();
