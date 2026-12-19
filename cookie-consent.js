/* ===========================
   HANAMI PRESS — Cookie Consent
   =========================== */

(function () {
  const CONSENT_KEY = 'hanami_cookie_consent';

  function getConsent() {
    return localStorage.getItem(CONSENT_KEY);
  }

  function setConsent(value) {
    localStorage.setItem(CONSENT_KEY, value);
    hideBanner();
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
        ${t("Usiamo cookie tecnici necessari al funzionamento del sito e cookie di servizi esterni (Stripe, PayPal, Google Fonts) per offrirti un'esperienza migliore.")}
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
    if (!getConsent()) {
      createBanner();
    }
  });
})();
