import fs from 'node:fs';
import assert from 'node:assert/strict';
import {derivePricing,renderPricingHtml} from '../../site-pricing.mjs';

const payload=JSON.parse(fs.readFileSync('site-content.json','utf8'));
const live=derivePricing(payload);
assert.ok(live);
const sample=structuredClone(payload);
sample.overrides={prices:{starzik:{weekday:{'2':123},weekdayLate:{'2':234},weekendLate:{'5':987}},tesla:{'1':112}}};
const model=derivePricing(sample);
assert.equal(model.tiers['weekday-standard']['2'],123);
assert.equal(model.tiers['weekday-late']['2'],234);
assert.equal(model.tiers['weekend-late']['5'],987);
assert.equal(model.tesla['1'],112);
for(const file of ['index.html','cennik/index.html','starzik/index.html']){
  const staticHtml=fs.readFileSync(file,'utf8');
  const html=renderPricingHtml(staticHtml,model);
  assert.ok(html.includes('data-managed-price="starzik-min">od '+model.starzikMin+' zł'),file);
  if(file!=='starzik/index.html'){
    assert.equal((html.match(/data-price-tier=/g)||[]).length,16,file);
    assert.ok(html.includes('data-price-tier="weekday-late" data-players="2">234 zł'));
    assert.ok(html.includes('data-price-tier="weekend-late" data-players="5">987 zł'));
    assert.ok(html.includes('data-managed-price="tesla-1">112 zł'));
  }
  if(file==='cennik/index.html'){
    assert.ok(html.includes('Starzik od '+model.starzikMin+' zł za grupę'));
    assert.ok(html.includes('Starzik kosztuje 123 zł od poniedziałku'));
  }
  if(file==='starzik/index.html')assert.ok(html.includes('"lowPrice":'+model.starzikMin+',"highPrice":'+model.starzikMax));
  assert.equal(renderPricingHtml(staticHtml,null),staticHtml);
}
console.log('CMS pricing regression tests passed');
