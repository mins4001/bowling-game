/* 신발(2026-12-10 대표님 「상점에 공/신발/유니폼/헤어스타일 카테고리 박스」): 캐릭터 신발 셰이더의 본색 · 포인트 띠(acc, band 1이면 보임) · 밑창(sole)을 바꿔요 */
const SHOES = {
  basic: { name: '기본 블랙', shoe: '#2c2f3d', acc: '#2c2f3d', sole: '#ece8f0', band: 0 },   // 예전 신발(반바지 색으로 칠해진 짙은 남색)과 비슷하게
  white: { name: '화이트', shoe: '#f2f2f4', acc: '#f2f2f4', sole: '#ffffff', band: 0 },
  black: { name: '올블랙', shoe: '#1e1d24', acc: '#4a4956', sole: '#2a2930', band: 0 },
  red: { name: '레드', shoe: '#e8383d', acc: '#ffffff', sole: '#ffffff', band: 1 },
  navy: { name: '네이비', shoe: '#1c2b55', acc: '#ffd23a', sole: '#f2f2f4', band: 1 },
  sky: { name: '스카이', shoe: '#6fc0ff', acc: '#ffffff', sole: '#ffffff', band: 1 },
  mint: { name: '민트', shoe: '#4fd8b8', acc: '#1b1026', sole: '#ffffff', band: 1 },
  yellow: { name: '옐로', shoe: '#ffd23a', acc: '#1b1026', sole: '#1b1026', band: 1 },
  pink: { name: '핑크', shoe: '#ff6fb0', acc: '#ffffff', sole: '#fff0f6', band: 1 },
  purple: { name: '퍼플', shoe: '#7b4bd8', acc: '#27e1ff', sole: '#ffffff', band: 1 },
  retro: { name: '레트로 볼링화', shoe: '#c0392b', acc: '#f4ead5', sole: '#5a3a20', band: 1 },
};
const shoeArt = k => { const S = SHOES[k] || SHOES.basic, ink = '#1b1026';
  return `<svg viewBox="0 0 64 64" class="shoesvg" aria-hidden="true"><path d="M9 43 L11 21 Q13 16 19 18 L27 23 Q31 26 35 30 L50 33 Q58 35 58 41 L58 45 L9 45 Z" fill="${S.shoe}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`
    + (S.band ? `<path d="M13 37 Q30 31 49 38" fill="none" stroke="${S.acc}" stroke-width="4.5" stroke-linecap="round"/>` : '')
    + `<path d="M23 25 l5 -3 M28 29 l5 -3" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><rect x="6" y="44" width="55" height="9" rx="4" fill="${S.sole}" stroke="${ink}" stroke-width="3"/></svg>`; };
if (!SHOES[meta.look.shoe]) meta.look.shoe = 'basic';
if (!meta.cos.includes('shoe:basic')) meta.cos.push('shoe:basic');
const lookOf = t => { const U = UNI[t.kit], S = SHOES[t.shoe] || SHOES.basic; return { shirt: U.shirt, sleeve: U.sleeve, trim: U.trim, shorts: U.shorts, hairId: 'hair:' + t.hair, shoe: S.shoe, shoeA: S.acc, shoeS: S.sole, shoeX: S.band }; };
const COS_F = { uni: 'kit', hair: 'hair', shoe: 'shoe' };   // 꾸미기 키 종류 → meta.look 칸
const cosName = (kind, id) => kind === 'uni' ? UNI[id].name + ' 유니폼' : kind === 'shoe' ? SHOES[id].name + ' 신발' : HAIRS.find(h => h[0] === id)[1];
function wearLook() { try { BOWLER.setLook(lookOf(meta.look)); } catch (e) { console.warn('look', e); } }
