/* ===========================
   HANAMI PRESS — Cookie Consent
   =========================== */

(function () {
  const CONSENT_KEY = 'hanami_cookie_consent_v2';

  // Google Analytics 4: incolla qui l'ID di misurazione (G-XXXXXXXXXX).
  // Finché è vuoto non viene caricato niente.
  const GA_ID = '';

  // Parte solo dopo "Accetta"
  function loadAnalytics() {
    if (!GA_ID || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  // Senza consenso, cancella eventuali cookie di Analytics rimasti
  function clearAnalyticsCookies() {
    document.cookie.split(';').forEach((c) => {
      const name = c.split('=')[0].trim();
      if (!name.startsWith('_ga')) return;
      const past = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = past;
      document.cookie = past + '; domain=.' + location.hostname.replace(/^www\./, '');
    });
  }

  function getConsent() {
    return localStorage.getItem(CONSENT_KEY);
  }

  function setConsent(value) {
    localStorage.setItem(CONSENT_KEY, value);
    hideBanner();
    if (value === 'accepted') loadAnalytics();
    document.dispatchEvent(new Event('hanami:consent'));
  }

  function hideBanner() {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.classList.remove('is-visible');
  }

  function createBanner() {
    const banner = document.createElement('div');
    banner.id = 'cookie-banner';
    banner.className = 'cookie-banner';
    banner.innerHTML = `
      <p class="cookie-banner-text">
        ${t("Usiamo cookie tecnici necessari al funzionamento del sito, cookie di servizi esterni (Stripe, PayPal, Google Fonts) e, solo se accetti, Google Analytics per le statistiche di visita.")}
        ${t('Consulta la')} <a href="${langHref('/cookie-policy.html')}">Cookie Policy</a> ${t('per saperne di più.')}
      </p>
      <div class="cookie-banner-actions">
        <button id="cookie-decline" class="cookie-banner-btn cookie-banner-btn--outline">${t('Rifiuta')}</button>
        <button id="cookie-accept" class="cookie-banner-btn cookie-banner-btn--filled">${t('Accetta')}</button>
      </div>
    `;
    document.body.appendChild(banner);

    requestAnimationFrame(() => banner.classList.add('is-visible'));

    document.getElementById('cookie-accept').addEventListener('click', () => setConsent('accepted'));
    document.getElementById('cookie-decline').addEventListener('click', () => setConsent('declined'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (getConsent() === 'accepted') {
      loadAnalytics();
      return;
    }
    clearAnalyticsCookies();
    if (!getConsent()) {
      createBanner();
    }
  });
})();
