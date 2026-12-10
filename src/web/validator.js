// Loads opening_hours.js, the OSM project's own checker, in the background.
//
// The bundled browser file (opening_hours+deps.min.js) is NOT part of the npm package, so a CDN that serves npm
// (jsDelivr, unpkg) does not have it. The project documents it on its own server (FOSSGIS); that is where we load it from.
// Pages that restrict which hosts may run scripts (for example the Claude preview) will block it: the page then says so.
export const VALIDATOR_URLS = [
  'https://openingh.openstreetmap.de/build/opening_hours+deps.min.js',            // location in the project's current README
  'https://openingh.openstreetmap.de/opening_hours.js/opening_hours+deps.min.js', // older documented location
];

let state = 'loading'; // 'loading' | 'ready' | 'failed'
export const validatorState = () => state;

// The constructor, whether the bundle exposes it directly or as .default
export function validatorCtor(){
  const lib = globalThis.opening_hours;
  return typeof lib === 'function' ? lib : (lib && typeof lib.default === 'function' ? lib.default : null);
}

const injectScript = url => new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = url; s.async = true;
  s.onload = resolve; s.onerror = () => reject(new Error('could not load ' + url));
  document.head.appendChild(s);
});

// Tries the URLs in order. onChange is called when the outcome is known (so the page can show it).
// `load` can be replaced in tests.
export async function loadValidator(onChange, urls = VALIDATOR_URLS, load = injectScript){
  state = 'loading';
  for (const url of urls){
    try {
      await load(url);
      if (validatorCtor()){ state = 'ready'; onChange(); return; }
      console.warn('opening_hours.js: ' + url + ' loaded, but it did not provide opening_hours');
    } catch (e) { console.warn('opening_hours.js: ' + (e && e.message || e)); }
  }
  state = 'failed';
  onChange();
}
