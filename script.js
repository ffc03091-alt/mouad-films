const copyPhoneBtn = document.getElementById('copy-phone-btn');
const changeTextBtn = document.getElementById('change-text-btn');
const heroText = document.getElementById('hero-text');
const buyButtons = document.querySelectorAll('.buy-btn');

const productActions = {
  'AirPods Pro 3': 'السعر 129 د.م فقط. اتصل الآن لحجز سماعات AirPods Pro 3!',
  'Cable iPhone': 'السعر 50 د.م فقط. الكابل جاهز للشحن فوراً.',
  'Rass dyalo': 'السعر 100 د.م فقط. رأس الشاحن بجودة ممتازة.'
};

copyPhoneBtn.addEventListener('click', () => {
  navigator.clipboard.writeText('0780301703').then(() => {
    alert('تم نسخ الرقم: 0780301703');
  }).catch(() => {
    alert('فشل نسخ الرقم، يرجى نسخه يدوياً.');
  });
});

changeTextBtn.addEventListener('click', () => {
  const current = heroText.textContent;
  if (current.includes('اشترِ الآن')) {
    heroText.textContent = 'عرض خاص اليوم: أسعار حصرية على AirPods وملحقات iPhone، اتصل على 0780301703';
    changeTextBtn.textContent = 'عد إلى النص الأصلي';
  } else {
    heroText.textContent = 'اشترِ الآن أفضل المنتجات مع خدمة سريعة ورقم التواصل: 0780301703';
    changeTextBtn.textContent = 'بدّل النص في الموقع';
  }
});

buyButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.product-card');
    const productName = card.dataset.product;
    const message = productActions[productName] || 'لقد اخترت المنتج.';
    alert(`${productName} - ${message}\nاتصل على 0780301703 للطلب الآن.`);
  });
});
