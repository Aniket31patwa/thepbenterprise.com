// Admin sync — pushes localStorage CMS state to backend when an admin token
// is present. Also pulls from backend on public site load so edits survive
// across devices. Silent failures fall back to localStorage.
const API = ((import.meta as any).env?.VITE_API_URL as string) || '/api';

const TOKEN_KEY = 'pb_token';

function token() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

async function put(name: string, data: unknown) {
  const t = token();
  if (!t) return false;
  try {
    const res = await fetch(`${API}/admin/cms/${name}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify({ data }),
    });
    return res.ok;
  } catch { return false; }
}

async function get(name: string): Promise<any> {
  try {
    const res = await fetch(`${API}/cms/${name}`);
    const j = await res.json();
    return j?.data?.data ?? null;
  } catch { return null; }
}

export const adminSync = {
  pushHero: (assets: unknown) => put('hero', assets),
  pushProducts: (products: unknown) => put('homepage-products', products),
  pushEmployees: (employees: unknown) => put('team-tree', employees),
  pushJourney: (images: unknown) => put('journey', images),
  pullHero: () => get('hero'),
  pullProducts: () => get('homepage-products'),
  pullEmployees: () => get('team-tree'),
  pullJourney: () => get('journey'),
};

export async function hydrateFromBackend() {
  // Best-effort: pull any saved blocks from backend and mirror to localStorage
  // so the public site shows admin-managed content across devices.
  const [hero, products, employees, journey] = await Promise.all([
    adminSync.pullHero(),
    adminSync.pullProducts(),
    adminSync.pullEmployees(),
    adminSync.pullJourney(),
  ]);
  const set = (key: string, value: unknown) => {
    if (value == null) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore quota */ }
  };
  set('pb_enterprise_hero_assets', hero);
  set('pb_enterprise_products', products);
  set('pb_enterprise_employees', employees);
  set('pb_enterprise_journey_assets', journey);
  if (hero || products || employees || journey) {
    window.dispatchEvent(new Event('pb-enterprise-content-updated'));
  }
}
