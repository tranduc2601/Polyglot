import test from 'node:test';import assert from 'node:assert/strict';
const module=await import('../apps/web/src/handwriting-colors.js');
test('minified alpha hex tokens preserve their actual RGB and opacity in HanziWriter supported rgba format',()=>{
 for(const [input,rgb,alpha] of [['#94a3b859',[148,163,184],89/255],['#1234',[17,34,51],68/255],['#38BDF8FF',[56,189,248],1],['#070b1400',[7,11,20],0]] as const){
  const color=module.hanziWriterColor(input),match=/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(color);assert.ok(match,'Alpha hex must become the rgba syntax supported by installed HanziWriter');assert.deepEqual(match.slice(1,4).map(Number),rgb);assert.ok(Math.abs(Number(match[4])-alpha)<0.00001);
 }
 assert.equal(module.hanziWriterColor('#38BDF8'),'#38BDF8');assert.equal(module.hanziWriterColor('rgba(15, 23, 42, 0.3)'),'rgba(15, 23, 42, 0.3)');
});
test('toSafeSixDigitHex normalizes 8-digit, 4-digit, 3-digit, rgba and rgb colors to 6-digit hex',()=>{
 assert.equal(module.toSafeSixDigitHex('#94a3b859'), '#94A3B8');
 assert.equal(module.toSafeSixDigitHex('#1234'), '#112233');
 assert.equal(module.toSafeSixDigitHex('#38BDF8FF'), '#38BDF8');
 assert.equal(module.toSafeSixDigitHex('#070b1400'), '#070B14');
 assert.equal(module.toSafeSixDigitHex('#38BDF8'), '#38BDF8');
 assert.equal(module.toSafeSixDigitHex('#fff'), '#FFFFFF');
 assert.equal(module.toSafeSixDigitHex('rgba(15, 23, 42, 0.3)'), '#0F172A');
 assert.equal(module.toSafeSixDigitHex('rgb(245, 158, 11)'), '#F59E0B');
 assert.equal(module.toSafeSixDigitHex('', '#F8FAFC'), '#F8FAFC');
 assert.equal(module.toSafeSixDigitHex(null, '#0F172A'), '#0F172A');
});
test('named CSS colors retain standard channels',()=>{
 for(const [name,rgb] of [['red','rgb(255, 0, 0)'],['green','rgb(0, 128, 0)'],['blue','rgb(0, 0, 255)'],['yellow','rgb(255, 255, 0)'],['gray','rgb(128, 128, 128)']] as const)
  assert.equal(module.toSafeSixDigitHex(name),module.toSafeSixDigitHex(rgb),`Named ${name} must match its actual CSS channels`);
});
test('extreme HSL values cannot emit NaN hex',()=>{
 assert.match(module.toSafeSixDigitHex(`hsl(${'9'.repeat(400)}, 100%, 50%)`),/^#[0-9A-F]{6}$/);
});
