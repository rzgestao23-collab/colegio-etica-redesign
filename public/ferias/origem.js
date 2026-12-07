'use strict';
(() => {
  const button = document.querySelector('#formulario');
  const target = new URL(button.href);
  const query = new URLSearchParams(location.search);
  const rules = {
    utm_source: /^(ig|instagram|fb|facebook|site)$/i,
    utm_campaign: /^etica_adventure_2027$/,
    utm_medium: /^paid_social$/,
    utm_content: /^desenhos_(carrossel|abertura|duas|ultima)$/,
    campaign_id: /^[0-9]{1,32}$/, adset_id: /^[0-9]{1,32}$/, ad_id: /^[0-9]{1,32}$/
  };
  for (const [key, rule] of Object.entries(rules)) {
    const values = query.getAll(key);
    if (values.length === 1 && rule.test(values[0])) target.searchParams.set(key, values[0]);
  }
  button.href = target.href;
  location.replace(target.href);
})();
