/* First-party studio pages only. No tag or Google requests before opt-in. */
(() => {
  'use strict';
  const id = 'G-ERPX45ZP3V';
  const key = 'b2l-analytics-v1';
  const toggle = document.querySelector('[data-analytics-options]');
  const sites = ['haynes-studio.vercel.app', 'back2lifedesigns.com', 'www.back2lifedesigns.com'];
  if (!toggle || location.protocol !== 'https:' || !sites.includes(location.hostname) || window.top !== window) return;
  let choice;
  try { choice = localStorage.getItem(key); } catch { return; }
  let active = false;
  function enable() {
    if (active) return;
    active = true;
    window['ga-disable-' + id] = false;
    const query = new URLSearchParams(location.search);
    const test = query.get('b2l_test') === 'setup';
    const settings = {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_flags: 'SameSite=Lax;Secure',
      page_location: location.origin + location.pathname.replace(/index\.html$/, ''),
      page_referrer: '', page_title: test ? 'Back2Life Analytics setup test' : document.title,
      send_page_view: false
    };
    // Only accept the seven predefined campaign combinations.
    const sources = {studio:'facebook', templates:'instagram', guide:'linkedin',
      local:'facebook', trial:'instagram', audit:'linkedin', questions:'facebook'};
    const post = query.get('utm_content');
    if (Object.hasOwn(sources, post) && query.get('utm_source') === sources[post] &&
        query.get('utm_medium') === 'social' && query.get('utm_campaign') === 'back2life_launch') {
      Object.assign(settings, {campaign_source:sources[post], campaign_medium:'social',
        campaign_name:'back2life_launch', campaign_content:post});
    }
    window.dataLayer = window.dataLayer || [];
    const gtag = window.gtag = function(){ window.dataLayer.push(arguments); };
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',
      ad_user_data:'denied',ad_personalization:'denied'});
    gtag('set', settings);
    gtag('js',new Date());
    gtag('config',id,settings);
    gtag('event','page_view',{send_to:id,...settings});
    if (test) gtag('event','b2l_setup_test',{send_to:id});
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  document.querySelector('#inquiry-form')?.addEventListener('inquiryaccepted', () => {
    if (!active || window['ga-disable-' + id] || typeof window.gtag !== 'function') return;
    try { if (localStorage.getItem(key) !== 'yes') return; } catch { return; }
    const test = new URLSearchParams(location.search).get('b2l_test') === 'setup';
    window.gtag('event', test ? 'b2l_inquiry_test' : 'generate_lead', {send_to:id});
  });
  const box = document.createElement('aside');
  box.className = 'analytics-choice';
  box.setAttribute('aria-label','Analytics preferences');
  box.innerHTML = '<div>Allow optional Google Analytics cookies to measure visits and count accepted inquiries? <a href="/privacy.html#analytics">Privacy details</a></div><button type="button" value="no">Decline</button><button type="button" value="yes">Allow</button>';
  box.hidden = choice === 'yes' || choice === 'no';
  document.body.append(box);
  toggle.hidden = false;
  toggle.onclick = () => { box.hidden = false; box.querySelector('button').focus(); };
  function disable() {
    window['ga-disable-' + id] = true;
    for (const name of ['_ga','_ga_' + id.slice(2)]) document.cookie = name + '=; Max-Age=0; Path=/; Secure';
    if (active) location.reload();
  }
  box.addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') return;
    const value = e.target.value;
    box.hidden = true;
    try { localStorage.setItem(key,value); } catch { disable(); return; }
    if (value === 'yes') enable(); else disable();
  });
  window.addEventListener('storage', e => {
    if ((e.key === key || e.key === null) && e.newValue !== 'yes') disable();
  });
  if (choice === 'yes') enable();
})();
