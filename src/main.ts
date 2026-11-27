import './style.css';
import { createFuturePage } from './future/page';
import { createHistoryPage } from './history/page';
import type { Page } from './shared/page';
import { createLabPage } from './sim/page';

const ROUTES: Record<string, (root: HTMLElement) => Page> = {
  hikaye: createHistoryPage,
  gelecek: createFuturePage,
  laboratuvar: createLabPage,
};

const pages = new Map<string, Page>();
let current = '';

/** Basit hash yönlendirmesi: her sayfa ilk açıldığında oluşturulur, gizlenince animasyonu durur. */
function route(): void {
  const name = location.hash.replace('#', '') in ROUTES ? location.hash.replace('#', '') : 'hikaye';
  if (name === current) return;

  if (current) {
    pages.get(current)?.hide();
    (document.getElementById(`page-${current}`) as HTMLElement).hidden = true;
  }
  const root = document.getElementById(`page-${name}`) as HTMLElement;
  root.hidden = false;
  if (!pages.has(name)) pages.set(name, ROUTES[name](root));
  pages.get(name)?.show();
  current = name;

  document.querySelectorAll<HTMLAnchorElement>('.tabs a').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
  window.scrollTo({ top: 0 });
}

window.addEventListener('hashchange', route);
route();
