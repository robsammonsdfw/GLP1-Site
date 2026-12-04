// Runs before every build (npm "prebuild"). Pulls the shared menu that
// www.embracehealth.ai publishes and saves it as src/navigation.json, so this
// site's header always matches www and the shop. If the download fails, the
// copy already in the repo is used and the build carries on.
import { writeFileSync } from 'node:fs';

const URL = 'https://www.embracehealth.ai/navigation.json';
const OUT = new globalThis.URL('../src/navigation.json', import.meta.url);

try {
  const res = await fetch(URL, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const nav = await res.json();
  if (!Array.isArray(nav.primary) || !Array.isArray(nav.utility)) throw new Error('not a menu file');
  writeFileSync(OUT, JSON.stringify(nav, null, 2) + '\n');
  console.log(`Menu updated from ${URL} (version ${nav.version}).`);
} catch (err) {
  console.warn(`Could not fetch ${URL} (${err.message}); using the menu already in src/navigation.json.`);
}
