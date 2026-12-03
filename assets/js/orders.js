"use strict";
const ordersRoot=document.getElementById('orders-list');
const user=currentUser();
if(!user)ordersRoot.textContent='Đăng nhập để xem đơn demo trên trình duyệt này.';
else{
    const data=readStore(SHOP_CONFIG.ordersKey,[]);
    const orders=Array.isArray(data)?data.filter(order=>order&&order.owner===user.email&&Array.isArray(order.items)):[];
    if(!orders.length)ordersRoot.textContent='Bạn chưa có đơn demo.';
    orders.forEach(order=>{
        const card=document.createElement('article');card.className='checkout-panel mb-4';
        const title=document.createElement('h2');title.className='h5';title.textContent=order.id;
        const date=document.createElement('p');date.className='small text-secondary';date.textContent=new Date(order.date).toLocaleString('vi-VN');
        card.append(title,date);
        order.items.forEach(item=>{const p=document.createElement('p');p.textContent=`${item.name} × ${item.qty}: ${formatMoney(item.price*item.qty,item.currency)}`;card.append(p);});
        const total=document.createElement('strong');total.textContent='Tổng: '+Object.entries(order.totals).map(([currency,value])=>formatMoney(value,currency)).join(' · ');
        card.append(total);ordersRoot.append(card);
    });
}
