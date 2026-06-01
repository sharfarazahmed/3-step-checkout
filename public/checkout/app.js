// Brimsedge checkout — vanilla JS prototype
(function(){
  'use strict';

  const state = {
    data: null,
    step: 1,
    coupon: null,        // { code, pct }
    customer: {},
    payment: {},
    orderId: null,
  };

  const $ = (s, r=document)=>r.querySelector(s);
  const $$ = (s, r=document)=>[...r.querySelectorAll(s)];
  const fmt = n => '$' + n.toFixed(2);

  // ---------- Boot ----------
  async function boot(){
    try {
      const res = await fetch('data.json');
      state.data = await res.json();
    } catch(e){
      // Fallback inline data so file:// works without fetch
      state.data = window.__SEED__;
    }
    if(!state.data){
      alert('Could not load data.json. Serve via a local HTTP server or keep data.json next to index.html.');
      return;
    }
    hydrate();
    bind();
    render();
    $('#yr').textContent = new Date().getFullYear();
  }

  function hydrate(){
    const c = state.data.course;
    $('#courseTitle').textContent = c.title;
    $('#courseDesc').textContent = c.description;
    $('#sideTitle').textContent = c.title;
    const sel = $('#country');
    state.data.countries.forEach(co=>{
      const o = document.createElement('option');
      o.value = co.code; o.textContent = co.name;
      sel.appendChild(o);
    });
  }

  // ---------- Pricing ----------
  function pricing(){
    const sub = state.data.course.price;
    const pct = state.coupon ? state.coupon.pct : 0;
    const discount = +(sub * pct / 100).toFixed(2);
    const total = +(sub - discount).toFixed(2);
    return { sub, pct, discount, total };
  }

  function renderSidebar(){
    const p = pricing();
    $('#subtotal').innerHTML = p.discount ? `<span class="strike">${fmt(p.sub)}</span>${fmt(p.sub)}` : fmt(p.sub);
    if(p.discount){
      $('#discountLine').hidden = false;
      $('#discountLabel').textContent = `Discount (${state.coupon.code} −${p.pct}%)`;
      $('#discountAmt').textContent = '−' + fmt(p.discount);
    } else {
      $('#discountLine').hidden = true;
    }
    $('#total').textContent = fmt(p.total);
    $('#sidebarTotalMini').textContent = fmt(p.total);
    $('#payAmount').textContent = fmt(p.total);
  }

  // ---------- Steps ----------
  function goto(n){
    if(n === state.step) return;
    state.step = n;
    render();
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function render(){
    [1,2,3,4].forEach(i=>{
      const el = $('#step-'+i);
      if(el) el.hidden = (i !== state.step);
    });
    // Progress
    $$('.step-pill').forEach(p=>{
      const n = +p.dataset.step;
      p.classList.toggle('active', n === state.step);
      p.classList.toggle('done', n < state.step || state.step === 4);
    });
    $('#barFill').classList.toggle('full', state.step >= 2);
    $('#barFill2').classList.toggle('full', state.step >= 3);
    renderSidebar();
  }

  // ---------- Bindings ----------
  function bind(){
    // Nav buttons
    document.addEventListener('click', e=>{
      const next = e.target.closest('[data-next]');
      const prev = e.target.closest('[data-prev]');
      if(next){ if(validateStep(state.step)) goto(+next.dataset.next); }
      if(prev){ goto(+prev.dataset.prev); }
    });

    // Coupon
    $('#applyCoupon').addEventListener('click', applyCoupon);
    $('#couponInput').addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); applyCoupon(); }});

    // Live validation on blur
    ['fullName','email','phone','country'].forEach(id=>{
      $('#'+id).addEventListener('blur', ()=>validateField(id));
    });
    $('#terms').addEventListener('change', ()=>{
      const msg = $('#termsMsg');
      msg.textContent = $('#terms').checked ? '' : '';
    });

    // Card formatting
    const card = $('#cardNumber');
    card.addEventListener('input', e=>{
      const digits = card.value.replace(/\D/g,'').slice(0,16);
      card.value = digits.replace(/(.{4})/g,'$1 ').trim();
    });
    card.addEventListener('paste', e=>{
      e.preventDefault();
      const t = (e.clipboardData||window.clipboardData).getData('text');
      const digits = t.replace(/\D/g,'').slice(0,16);
      card.value = digits.replace(/(.{4})/g,'$1 ').trim();
    });

    const exp = $('#expiry');
    exp.addEventListener('input', ()=>{
      let v = exp.value.replace(/\D/g,'').slice(0,4);
      if(v.length >= 3) v = v.slice(0,2) + '/' + v.slice(2);
      exp.value = v;
    });

    const cvv = $('#cvv');
    cvv.addEventListener('input', ()=>{ cvv.value = cvv.value.replace(/\D/g,'').slice(0,3); });

    // Pay
    $('#payNow').addEventListener('click', payNow);

    // Sidebar collapse on mobile
    const sb = $('#sidebar'), tog = $('#sidebarToggle');
    if(window.matchMedia('(max-width:900px)').matches) sb.classList.add('collapsed');
    tog.addEventListener('click', ()=>{
      sb.classList.toggle('collapsed');
      tog.setAttribute('aria-expanded', !sb.classList.contains('collapsed'));
    });

    // Receipt
    $('#downloadReceipt').addEventListener('click', downloadReceipt);
  }

  // ---------- Coupon ----------
  function applyCoupon(){
    const input = $('#couponInput');
    const msg = $('#couponMsg');
    const code = input.value.trim().toUpperCase();
    input.value = code;
    if(!code){ msg.textContent=''; msg.className='field-msg'; state.coupon=null; renderSidebar(); return; }
    const pct = state.data.coupons[code];
    if(pct){
      state.coupon = { code, pct };
      msg.textContent = `✓ ${code} applied — ${pct}% off`;
      msg.className = 'field-msg ok';
    } else {
      state.coupon = null;
      msg.textContent = 'Invalid coupon code.';
      msg.className = 'field-msg';
    }
    renderSidebar();
  }

  // ---------- Validation ----------
  function setError(input, message){
    input.classList.toggle('invalid', !!message);
    const m = input.parentElement.querySelector('.field-msg');
    if(m) m.textContent = message || '';
  }
  function validateField(id){
    const el = $('#'+id);
    const v = el.value.trim();
    let err = '';
    if(id==='fullName'){ if(v.length<2) err='Please enter your full name.'; }
    if(id==='email'){ if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) err='Enter a valid email.'; }
    if(id==='phone'){
      const digits = v.replace(/\D/g,'');
      if(!/^[+]?[\d\s().-]{7,}$/.test(v) || digits.length<7 || digits.length>15) err='Enter a valid phone number.';
    }
    if(id==='country'){ if(!v) err='Select a country.'; }
    setError(el, err);
    return !err;
  }

  function validateStep(n){
    if(n===1) return true;
    if(n===2){
      const ok = ['fullName','email','phone','country'].map(validateField).every(Boolean);
      const t = $('#terms').checked;
      $('#termsMsg').textContent = t ? '' : 'You must agree to the Terms to continue.';
      if(!ok || !t) return false;
      state.customer = {
        fullName:$('#fullName').value.trim(),
        email:$('#email').value.trim(),
        phone:$('#phone').value.trim(),
        country:$('#country').value,
        countryName:$('#country').selectedOptions[0].textContent,
      };
      return true;
    }
    return true;
  }

  // ---------- Luhn ----------
  function luhn(num){
    const s = num.replace(/\D/g,'');
    if(s.length<12 || s.length>19) return false;
    let sum=0, alt=false;
    for(let i=s.length-1;i>=0;i--){
      let d = +s[i];
      if(alt){ d*=2; if(d>9) d-=9; }
      sum += d; alt = !alt;
    }
    return sum % 10 === 0;
  }

  function validatePayment(){
    let ok = true;
    const card = $('#cardNumber');
    if(!luhn(card.value)){ setError(card,'Enter a valid card number.'); ok=false; } else setError(card,'');
    const exp = $('#expiry');
    const m = exp.value.match(/^(\d{2})\/(\d{2})$/);
    if(!m){ setError(exp,'Use MM/YY.'); ok=false; }
    else {
      const mm = +m[1], yy = 2000 + +m[2];
      if(mm<1||mm>12){ setError(exp,'Invalid month.'); ok=false; }
      else {
        const now = new Date();
        const end = new Date(yy, mm, 0, 23,59,59);
        if(end < now){ setError(exp,'Card has expired.'); ok=false; }
        else setError(exp,'');
      }
    }
    const cvv = $('#cvv');
    if(!/^\d{3}$/.test(cvv.value)){ setError(cvv,'3-digit CVV required.'); ok=false; } else setError(cvv,'');
    const ch = $('#cardholder');
    if(ch.value.trim().length<2){ setError(ch,'Enter cardholder name.'); ok=false; } else setError(ch,'');
    return ok;
  }

  // ---------- Pay ----------
  function payNow(){
    if(!validatePayment()) return;
    const btn = $('#payNow');
    const label = btn.querySelector('.btn-label');
    const spin = btn.querySelector('.spinner');
    btn.disabled = true; label.textContent = 'Processing…'; spin.hidden = false;
    setTimeout(()=>{
      btn.disabled = false; spin.hidden = true;
      label.innerHTML = 'Pay <span id="payAmount"></span>';
      state.payment = {
        last4: $('#cardNumber').value.replace(/\D/g,'').slice(-4),
        cardholder: $('#cardholder').value.trim(),
      };
      state.orderId = 'BRM-' + Date.now().toString(36).toUpperCase();
      fillConfirmation();
      goto(4);
    }, 2000);
  }

  function fillConfirmation(){
    const p = pricing();
    $('#confirmEmail').textContent = state.customer.email;
    $('#confirmName').textContent = state.customer.fullName;
    $('#confirmCourse').textContent = state.data.course.title;
    $('#confirmTotal').textContent = fmt(p.total);
    $('#orderId').textContent = state.orderId;
    $('#orderDate').textContent = new Date().toLocaleString();
  }

  // ---------- Receipt PDF ----------
  function downloadReceipt(){
    const p = pricing();
    const c = state.customer;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'font-family:Inter,sans-serif;padding:32px;color:#0B1220;width:680px;background:white';
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0F766E;padding-bottom:14px;margin-bottom:22px">
        <div>
          <div style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:700;color:#0F766E">Brimsedge</div>
          <div style="color:#5B6577;font-size:12px">Receipt / Order Confirmation</div>
        </div>
        <div style="text-align:right;font-size:12px;color:#5B6577">
          <div><strong style="color:#0B1220">Order:</strong> ${state.orderId}</div>
          <div><strong style="color:#0B1220">Date:</strong> ${new Date().toLocaleString()}</div>
        </div>
      </div>

      <h3 style="margin:0 0 8px;font-family:'Space Grotesk',sans-serif">Billed to</h3>
      <div style="font-size:14px;line-height:1.7;margin-bottom:18px">
        ${c.fullName}<br>${c.email}<br>${c.phone}<br>${c.countryName}
      </div>

      <h3 style="margin:0 0 8px;font-family:'Space Grotesk',sans-serif">Order</h3>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px">
        <thead><tr style="background:#F4F6F9">
          <th style="text-align:left;padding:10px;border-bottom:1px solid #E5E8EE">Item</th>
          <th style="text-align:right;padding:10px;border-bottom:1px solid #E5E8EE">Amount</th>
        </tr></thead>
        <tbody>
          <tr><td style="padding:10px;border-bottom:1px solid #E5E8EE">${state.data.course.title}</td>
              <td style="padding:10px;border-bottom:1px solid #E5E8EE;text-align:right">${fmt(p.sub)}</td></tr>
          ${p.discount?`<tr><td style="padding:10px;border-bottom:1px solid #E5E8EE;color:#10B981">Discount (${state.coupon.code} −${p.pct}%)</td>
              <td style="padding:10px;border-bottom:1px solid #E5E8EE;text-align:right;color:#10B981">−${fmt(p.discount)}</td></tr>`:''}
          <tr><td style="padding:10px;text-align:right;color:#5B6577">Tax</td>
              <td style="padding:10px;text-align:right">$0.00</td></tr>
          <tr><td style="padding:12px 10px;font-weight:700;font-size:15px">Total paid</td>
              <td style="padding:12px 10px;text-align:right;font-weight:700;font-size:15px">${fmt(p.total)}</td></tr>
        </tbody>
      </table>

      <h3 style="margin:0 0 8px;font-family:'Space Grotesk',sans-serif">Payment</h3>
      <div style="font-size:14px;margin-bottom:18px">
        Card ending in •••• ${state.payment.last4}<br>
        Cardholder: ${state.payment.cardholder}
      </div>

      <div style="border-top:1px solid #E5E8EE;padding-top:14px;color:#5B6577;font-size:12px;text-align:center">
        Thank you for your purchase. Course access has been sent to ${c.email}.<br>
        Brimsedge · support@brimsedge.example
      </div>
    `;
    document.body.appendChild(wrap);
    html2pdf().set({
      margin:0, filename:`Brimsedge-Receipt-${state.orderId}.pdf`,
      image:{type:'jpeg',quality:.98}, html2canvas:{scale:2}, jsPDF:{unit:'pt',format:'letter'}
    }).from(wrap).save().then(()=>wrap.remove());
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
