// Shared pricing model for the Worker and browser. The CMS JSON is authoritative.
const playerCounts = ['2','3','4','5'];
const validPrice = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const money = amount => amount + ' zł';
const min = values => Math.min(...values);
const max = values => Math.max(...values);

export function derivePricing(payload) {
  const base = payload?.baseline?.prices;
  if (!base?.starzik) return null;
  const edits = payload?.overrides?.prices || {};
  const defaults = base.starzik;
  const overrides = edits.starzik || {};
  const read = (group, count) => {
    const candidate = overrides[group]?.[count];
    return validPrice(candidate) ? candidate : defaults[group]?.[count];
  };
  const surcharge = validPrice(overrides.lateNightSurcharge)
    ? overrides.lateNightSurcharge : (validPrice(defaults.lateNightSurcharge) ? defaults.lateNightSurcharge : 0);
  const tiers = {};
  for (const [prefix, standardGroup, lateGroup] of [
    ['weekday','weekday','weekdayLate'], ['weekend','weekend','weekendLate']
  ]) {
    tiers[prefix + '-standard'] = {};
    tiers[prefix + '-late'] = {};
    for (const count of playerCounts) {
      const standard = read(standardGroup, count);
      const late = read(lateGroup, count);
      if (!validPrice(standard)) return null;
      tiers[prefix + '-standard'][count] = standard;
      tiers[prefix + '-late'][count] = validPrice(late) ? late : standard + surcharge;
    }
  }
  const all = Object.values(tiers).flatMap(Object.values);
  const starzikMin = min(all), starzikMax = max(all);
  const tesla = {};
  for (const count of ['1','2']) {
    const candidate = edits.tesla?.[count];
    const value = validPrice(candidate) ? candidate : base.tesla?.[count];
    if (validPrice(value)) tesla[count] = value;
  }
  const teslaValues = Object.values(tesla);
  const teslaMin = teslaValues.length ? min(teslaValues) : null;
  const teslaStatus = payload?.overrides?.rooms?.tesla?.status ?? payload?.baseline?.rooms?.tesla?.status;
  const businessValues = teslaStatus === 'available' ? all.concat(teslaValues) : all;
  return {tiers, starzikMin, starzikMax, tesla, teslaMin, businessMin:min(businessValues), businessMax:max(businessValues)};
}

function summary(model, key) {
  if (key === 'starzik-min') return 'od ' + money(model.starzikMin);
  if (key === 'starzik-min-upper') return ('od ' + money(model.starzikMin)).toLocaleUpperCase('pl-PL');
  if (key === 'tesla-min' && model.teslaMin !== null) return 'od ' + money(model.teslaMin);
  if (key.startsWith('tesla-') && validPrice(model.tesla[key.slice(6)])) return money(model.tesla[key.slice(6)]);
  return null;
}

function faq(model, count) {
  if (!playerCounts.includes(count)) return null;
  const t = model.tiers;
  return 'Starzik kosztuje ' + money(t['weekday-standard'][count]) +
    ' od poniedziałku do czwartku i ' + money(t['weekend-standard'][count]) +
    ' od piątku do niedzieli oraz w święta. Ostatnie wejście dnia kosztuje odpowiednio ' +
    money(t['weekday-late'][count]) + ' lub ' + money(t['weekend-late'][count]) + '.';
}

function description(model, text) {
  let value = text.replace(/Starzik od \d+(?:[.,]\d+)? zł/g, 'Starzik od ' + money(model.starzikMin));
  if (model.teslaMin !== null) value = value.replace(/Tesla Escape Box od \d+(?:[.,]\d+)? zł/g, 'Tesla Escape Box od ' + money(model.teslaMin));
  return value;
}

function updateSchema(model, node) {
  if (Array.isArray(node)) { node.forEach(value => updateSchema(model,value)); return; }
  if (!node || typeof node !== 'object') return;
  if (node['@id'] === 'https://familock.pl/#business' && typeof node.priceRange === 'string') {
    node.priceRange = model.businessMin + '–' + model.businessMax + ' PLN';
  }
  if (node['@id'] === 'https://familock.pl/starzik/#service' && node.offers?.['@type'] === 'AggregateOffer') {
    node.offers.lowPrice = model.starzikMin;
    node.offers.highPrice = model.starzikMax;
  }
  Object.values(node).forEach(value => updateSchema(model,value));
}

function schemaText(model, raw) {
  try {
    const node = JSON.parse(raw);
    updateSchema(model,node);
    return JSON.stringify(node).replace(/</g,'\\u003c');
  } catch { return raw; }
}

// The attributes below are attached to the existing price elements; no layout changes.
export function renderPricingHtml(html, model) {
  if (!model) return html;
  return html
    .replace(/<(span|strong)([^>]*\bdata-price-tier="([^"]+)"[^>]*\bdata-players="([2-5])"[^>]*)>[^<]*<\/\1>/g,
      (full,tag,attrs,tier,count) => validPrice(model.tiers[tier]?.[count]) ? '<'+tag+attrs+'>'+money(model.tiers[tier][count])+'</'+tag+'>' : full)
    .replace(/<([a-z][a-z0-9]*)([^>]*\bdata-managed-price="([^"]+)"[^>]*)>[^<]*<\/\1>/gi,
      (full,tag,attrs,key) => {const value=summary(model,key);return value===null ? full : '<'+tag+attrs+'>'+value+'</'+tag+'>';})
    .replace(/<p([^>]*\bdata-managed-price-faq="([2-5])"[^>]*)>[^<]*<\/p>/g,
      (full,attrs,count) => '<p'+attrs+'>'+faq(model,count)+'</p>')
    .replace(/<meta\b[^>]*(?:name="description"|property="og:description")[^>]*>/gi,
      full => full.replace(/\bcontent="([^"]*)"/,(_,text) => 'content="'+description(model,text)+'"'))
    .replace(/(<script\b[^>]*\btype="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi,
      (_,open,raw,close) => open+schemaText(model,raw)+close);
}

export function applyPricingDocument(root, model) {
  if (!model) return;
  root.querySelectorAll('[data-price-tier][data-players]').forEach(node => {
    const value=model.tiers[node.dataset.priceTier]?.[node.dataset.players];
    if (validPrice(value)) node.textContent=money(value);
  });
  root.querySelectorAll('[data-managed-price]').forEach(node => {
    const value=summary(model,node.dataset.managedPrice);
    if (value!==null) node.textContent=value;
  });
  root.querySelectorAll('[data-managed-price-faq]').forEach(node => {
    const value=faq(model,node.dataset.managedPriceFaq);
    if (value!==null) node.textContent=value;
  });
  root.querySelectorAll('meta[name="description"],meta[property="og:description"]').forEach(node=>{
    node.content=description(model,node.content);
  });
  root.querySelectorAll('script[type="application/ld+json"]').forEach(node=>{
    node.textContent=schemaText(model,node.textContent);
  });
}
