(function () {
  'use strict';

  var logos = document.querySelectorAll('[data-portal-logo]');
  var login = document.getElementById('brandingLogin');
  var loading = document.getElementById('brandingLoading');
  if (!logos.length && !login) return;
  if (loading) loading.querySelector('button').onclick = function () { window.location.reload(); };
  var brandingUrl =
    'https://script.google.com/macros/s/' +
    'AKfycbxvxwSGxgAY54pr1iey7_PNiEB0Fi0pHM2lapKB__q7N8QGRr0RlyL6-kfzZXvyrk7u1Q' +
    '/exec?mode=branding-publik';
  var controller = new AbortController();
  var timeout = window.setTimeout(function () { controller.abort(); }, 12000);

  function fallback(logo) {
    logo.classList.remove('has-portal-logo');
    logo.replaceChildren();
    logo.style.visibility = 'hidden';
    logo.setAttribute('aria-busy', 'false');
  }

  fetch(brandingUrl, {
    credentials: 'omit',
    redirect: 'follow',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: controller.signal
  }).then(function (response) {
    if (!response.ok) throw new Error('Branding unavailable');
    return response.json();
  }).then(function (result) {
    if (!result || !result.valid || !result.data) throw new Error('Branding unavailable');
    var icon = String(result.data.ikonTabUrl || '');
    if (/^https:\/\/[a-z0-9.-]+\/[^\s<>"']+$/i.test(icon)) {
      var link = document.createElement('link');
      link.rel = 'icon';
      link.href = icon;
      document.head.appendChild(link);
    }
    var imageUrl = String(result.data.logoPortalDataUrl || '');
    if (!imageUrl) {
      logos.forEach(fallback);
      return;
    }
    if (!/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(imageUrl)) {
      throw new Error('Portal logo unavailable');
    }
    return Promise.all(Array.from(logos, function (logo) {
      return new Promise(function (resolve, reject) {
        var image = new Image();
        image.alt = 'Logo portal';
        image.onload = async function () {
          try {
            if (image.decode) await image.decode();
            logo.replaceChildren(image);
            logo.classList.add('has-portal-logo');
            logo.style.visibility = 'visible';
            logo.setAttribute('aria-busy', 'false');
            resolve();
          } catch (error) { reject(error); }
        };
        image.onerror = reject;
        image.src = imageUrl;
      });
    }));
  }).then(function () {
    if (login) {
      login.removeAttribute('data-branding-pending');
      login.inert = false;
    }
    if (loading) loading.hidden = true;
  }).catch(function () {
    logos.forEach(fallback);
    if (loading) {
      loading.setAttribute('aria-busy', 'false');
      loading.querySelector('p').textContent = 'Tampilan login belum siap. Muat ulang untuk mencoba kembali.';
      loading.querySelector('button').hidden = false;
    }
  }).finally(function () {
    window.clearTimeout(timeout);
  });
})();
