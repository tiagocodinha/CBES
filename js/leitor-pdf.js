// Leitor de PDF para telemóveis e tablets (usa o PDF.js, da Mozilla, em js/pdfjs).
// Só é carregado quando alguém abre um documento; ver js/script.js.
import * as pdfjs from './pdfjs/pdf.mjs';

const pasta = new URL('./pdfjs/', import.meta.url).href;
pdfjs.GlobalWorkerOptions.workerSrc = pasta + 'pdf.worker.mjs';

const ZOOM_MAX = 5;
const ZOOM_TOQUE_DUPLO = 2.5;
const PIXEIS_MAX = 8e6; // por página, para não esgotar a memória do telemóvel

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

// Mostra o documento dentro de "caixa". Devolve uma função que o fecha.
function abrir(caixa, url, { progresso, pronto, erro }) {
  const area = document.createElement('div');
  area.className = 'leitor';
  area.tabIndex = 0;
  const folhas = document.createElement('div');
  folhas.className = 'leitor-folhas';
  area.appendChild(folhas);
  caixa.appendChild(area);

  let fechado = false;
  let zoom = 1;
  let paginas = [];
  let documento = null;

  const tarefa = pdfjs.getDocument({
    url,
    wasmUrl: pasta + 'wasm/',
    iccUrl: pasta + 'iccs/',
    standardFontDataUrl: pasta + 'standard_fonts/'
  });
  tarefa.onProgress = ({ loaded, total }) => {
    if (!fechado && total) progresso(Math.min(100, Math.round(loaded / total * 100)));
  };

  /* ---------- Desenho das páginas ---------- */

  function largura(p) { return p.el.clientWidth; }

  async function desenhar(p) {
    const vez = ++p.vez;
    if (p.desenho) p.desenho.cancel();
    try {
      const pagina = await documento.getPage(p.numero);
      if (fechado || vez !== p.vez) return;
      const natural = pagina.getViewport({ scale: 1 });
      p.el.style.aspectRatio = natural.width + ' / ' + natural.height;
      const css = largura(p);
      let escala = css / natural.width * (window.devicePixelRatio || 1);
      const pixeis = natural.width * natural.height * escala * escala;
      if (pixeis > PIXEIS_MAX) escala *= Math.sqrt(PIXEIS_MAX / pixeis);
      const viewport = pagina.getViewport({ scale: escala });
      const tela = document.createElement('canvas');
      tela.width = Math.floor(viewport.width);
      tela.height = Math.floor(viewport.height);
      const desenho = pagina.render({ canvas: tela, viewport });
      p.desenho = desenho;
      await desenho.promise;
      if (fechado || vez !== p.vez) { tela.width = tela.height = 0; return; }
      // A versão anterior fica visível até a nova estar pronta
      libertar(p);
      p.tela = tela;
      p.largura = css;
      p.el.appendChild(tela);
    } catch (e) {
      if (e && e.name === 'RenderingCancelledException') return;
      if (!fechado) console.error('Página ' + p.numero, e);
    }
  }

  function libertar(p) {
    if (!p.tela) return;
    p.tela.remove();
    p.tela.width = p.tela.height = 0;
    p.tela = null;
    p.largura = 0;
  }

  // Só ficam desenhadas as páginas à vista e as vizinhas
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      const p = paginas[e.target.dataset.indice];
      p.perto = e.isIntersecting;
      if (p.perto) {
        if (p.largura !== largura(p)) desenhar(p);
      } else {
        p.vez++;
        if (p.desenho) p.desenho.cancel();
        libertar(p);
      }
    });
  }, { root: area, rootMargin: '60% 0px' });

  function redesenhar() {
    paginas.forEach((p) => { if (p.perto && p.largura !== largura(p)) desenhar(p); });
  }

  /* ---------- Zoom ---------- */

  // Ponto do documento que está numa posição do ecrã
  function ancora(x, y) {
    let melhor = null;
    let distancia = Infinity;
    paginas.forEach((p) => {
      const r = p.el.getBoundingClientRect();
      const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      if (d < distancia) {
        distancia = d;
        melhor = { el: p.el, fx: (x - r.left) / r.width, fy: (y - r.top) / r.height };
      }
    });
    return melhor;
  }

  // Aplica o zoom mantendo o ponto "a" na posição (x, y) do ecrã
  function aplicar(novo, a, x, y) {
    zoom = limitar(novo, 1, ZOOM_MAX);
    folhas.style.transform = '';
    folhas.style.setProperty('--zoom', zoom);
    if (a) {
      const r = a.el.getBoundingClientRect();
      area.scrollLeft += r.left + a.fx * r.width - x;
      area.scrollTop += r.top + a.fy * r.height - y;
    }
    redesenhar();
  }

  let gesto = null;
  let toque = null;

  function medir(t) {
    return {
      x: (t[0].clientX + t[1].clientX) / 2,
      y: (t[0].clientY + t[1].clientY) / 2,
      d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1
    };
  }

  function terminarGesto() {
    if (!gesto) return;
    const g = gesto;
    gesto = null;
    aplicar(zoom * g.escala, g.ancora, g.x, g.y);
  }

  area.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2 && paginas.length) {
      e.preventDefault();
      toque = null;
      const m = medir(e.touches);
      const r = folhas.getBoundingClientRect();
      gesto = { d: m.d, x0: m.x, y0: m.y, x: m.x, y: m.y, escala: 1, ancora: ancora(m.x, m.y) };
      folhas.style.transformOrigin = (m.x - r.left) + 'px ' + (m.y - r.top) + 'px';
    } else if (e.touches.length > 2) {
      terminarGesto();
    }
  }, { passive: false });

  area.addEventListener('touchmove', (e) => {
    if (!gesto || e.touches.length !== 2) return;
    e.preventDefault();
    const m = medir(e.touches);
    gesto.escala = limitar(zoom * m.d / gesto.d, 1, ZOOM_MAX) / zoom;
    gesto.x = m.x;
    gesto.y = m.y;
    folhas.style.transform =
      'translate(' + (m.x - gesto.x0) + 'px,' + (m.y - gesto.y0) + 'px) scale(' + gesto.escala + ')';
  }, { passive: false });

  area.addEventListener('touchend', (e) => {
    if (gesto) { terminarGesto(); return; }
    // Dois toques rápidos no mesmo sítio: aproximar ou voltar ao tamanho normal
    if (e.touches.length || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const agora = { x: t.clientX, y: t.clientY, quando: e.timeStamp };
    if (toque && agora.quando - toque.quando < 300 && Math.hypot(agora.x - toque.x, agora.y - toque.y) < 30) {
      e.preventDefault();
      toque = null;
      aplicar(zoom > 1.05 ? 1 : ZOOM_TOQUE_DUPLO, ancora(agora.x, agora.y), agora.x, agora.y);
    } else {
      toque = agora;
    }
  });
  area.addEventListener('touchcancel', () => { toque = null; terminarGesto(); });
  area.addEventListener('scroll', () => { toque = null; }, { passive: true });
  // Safari: impede o zoom da própria página enquanto o documento está aberto
  area.addEventListener('gesturestart', (e) => e.preventDefault());

  // Rodar o telemóvel muda a largura das páginas
  let espera;
  const tamanho = new ResizeObserver(() => {
    clearTimeout(espera);
    espera = setTimeout(() => { if (!fechado && !gesto) redesenhar(); }, 150);
  });
  tamanho.observe(area);

  /* ---------- Arranque ---------- */

  (async () => {
    try {
      documento = await tarefa.promise;
      const primeira = (await documento.getPage(1)).getViewport({ scale: 1 });
      if (fechado) return;
      for (let i = 0; i < documento.numPages; i++) {
        const el = document.createElement('div');
        el.className = 'leitor-pagina';
        el.dataset.indice = i;
        el.style.aspectRatio = primeira.width + ' / ' + primeira.height;
        el.setAttribute('role', 'img');
        el.setAttribute('aria-label', 'Página ' + (i + 1) + ' de ' + documento.numPages);
        folhas.appendChild(el);
        paginas.push({ el, numero: i + 1, vez: 0, perto: false, tela: null, largura: 0, desenho: null });
      }
      paginas.forEach((p) => observador.observe(p.el));
      pronto();
    } catch (e) {
      if (!fechado) { console.error(e); erro(); }
    }
  })();

  return function fechar() {
    if (fechado) return;
    fechado = true;
    clearTimeout(espera);
    observador.disconnect();
    tamanho.disconnect();
    paginas.forEach((p) => { if (p.desenho) p.desenho.cancel(); libertar(p); });
    area.remove();
    tarefa.destroy().catch(() => {});
  };
}

window.LeitorPDF = { abrir };
