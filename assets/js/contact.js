"use strict";
const contactForm=document.getElementById('contactForm');
contactForm.addEventListener('submit',event=>{
    event.preventDefault();const feedback=document.getElementById('contact-feedback');
    try{
        if(!contactForm.reportValidity())return;
        const name=document.getElementById('contact-name').value.trim();
        const email=document.getElementById('contact-email').value.trim().toLowerCase();
        const topic=document.getElementById('contact-topic').value;
        const message=document.getElementById('contact-message').value.trim();
        if(name.length<2||name.length>60)throw new Error('Họ tên cần 2–60 ký tự.');
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120)throw new Error('Email chưa hợp lệ.');
        if(message.length<10||message.length>1000)throw new Error('Nội dung cần 10–1.000 ký tự.');
        const topics=[...document.getElementById('contact-topic').options].map(option=>option.value);
        if(!topic || !topics.includes(topic))throw new Error('Hãy chọn chủ đề có trong danh sách.');
        const saved=readStore('qmc_messages',[]);const messages=Array.isArray(saved)?saved:[];
        messages.push({name,email,topic,message,date:new Date().toISOString()});writeStore('qmc_messages',messages);
        feedback.className='text-success mt-3';feedback.textContent='Đã lưu lời nhắn demo trên trình duyệt. Chưa gửi email/server.';contactForm.reset();
    }catch(error){feedback.className='text-danger mt-3';feedback.textContent=error.message;}
});
