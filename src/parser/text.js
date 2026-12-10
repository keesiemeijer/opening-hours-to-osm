// Small text helpers
// NFKC (fullwidth forms), lowercase, strip accents and dots (but keep dots inside numbers), map digits
export const norm = (s, digits) => {
  s = s.normalize('NFKC').toLowerCase();
  // other dash-like characters seen on websites: hyphen / non-breaking hyphen -> '-', figure dash / horizontal bar (U+2015) / minus sign -> en dash
  s = s.replace(/[\u2010\u2011]/g, '-').replace(/[\u2012\u2015\u2212]/g, '–');
  if (digits) s = s.replace(/./gu, c => { const k = digits.indexOf(c); return k < 0 ? c : String(k); });
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'")
    .replace(/(?<!\d)\.|\.(?!\d)/g,'').replace(/\s+/g,' ').trim();
};
export const esc = s => s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
export const longest = a => [...a].sort((x,y)=>y.length-x.length);
export const pad = n => String(n).padStart(2,'0');
