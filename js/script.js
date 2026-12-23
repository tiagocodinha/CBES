// CBES Maiorga

// Menu
(function () {
  var botao = document.querySelector('.hamburguer');
  var painel = document.getElementById('menu');
  var fundo = document.querySelector('.menu-fundo');
  if (!botao || !painel) return;

  var fecharBotao = painel.querySelector('.menu-fechar');

  // Com teclado, o foco vai para o botão de fechar; com toque ou rato,
  // vai para o próprio painel, para não aparecer um contorno num link.
  function abrir(comTeclado) {
    document.body.classList.add('menu-aberto');
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    var alvo = comTeclado && fecharBotao ? fecharBotao : painel;
    setTimeout(function () { alvo.focus({ preventScroll: true }); }, 50);
  }

  function fechar(devolverFoco) {
    document.body.classList.remove('menu-aberto');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    if (devolverFoco) botao.focus();
  }

  botao.addEventListener('click', function (e) {
    if (botao.getAttribute('aria-expanded') === 'true') fechar(false); else abrir(e.detail === 0);
  });
  if (fecharBotao) fecharBotao.addEventListener('click', function () { fechar(true); });
  if (fundo) fundo.addEventListener('click', function () { fechar(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) fechar(true);
  });
})();

// Sombra na barra de navegação ao fazer scroll
(function () {
  var nav = document.querySelector('.nav');
  if (!nav) return;
  function atualizar() { nav.classList.toggle('com-sombra', window.scrollY > 8); }
  window.addEventListener('scroll', atualizar, { passive: true });
  atualizar();
})();

// Formulário de contacto
// Enquanto não houver serviço de envio, data-endpoint fica vazio e é mostrado um aviso.
// Quando houver (ex.: Formspree), basta colocar o URL em data-endpoint em contactos/index.html.
(function () {
  var form = document.getElementById('form-contacto');
  if (!form) return;
  var aviso = document.getElementById('aviso-form');

  function mostrar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('visivel');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    var endpoint = form.getAttribute('data-endpoint');
    if (!endpoint) {
      mostrar('O formulário ainda não está ativo. Por favor contacte-nos por email (cbes.maiorga@gmail.com) ou por telefone (262 581 275).');
      return;
    }
    var botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error();
        form.reset();
        mostrar('Mensagem enviada. Obrigado pelo contacto, responderemos com a maior brevidade possível.');
      })
      .catch(function () {
        mostrar('Não foi possível enviar a mensagem. Tente novamente ou contacte-nos por email ou telefone.');
      })
      .finally(function () { botao.disabled = false; });
  });
})();

// Visualizador de documentos PDF numa janela, sem sair da página.
// No computador usa o visualizador do navegador. Em telemóveis e tablets, onde
// este falha ou obriga a descarregar, usa o leitor de js/leitor-pdf.js.
(function () {
  var guiao = document.currentScript;
  var ligacoes = document.querySelectorAll('[data-ver-pdf]');
  if (!ligacoes.length || typeof HTMLDialogElement !== 'function') return;
  var tatil = navigator.pdfViewerEnabled === false || window.matchMedia('(pointer: coarse)').matches;

  var icones = {
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
    abrir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
  };

  var visor = document.createElement('dialog');
  visor.className = tatil ? 'visor tatil' : 'visor';
  visor.setAttribute('aria-labelledby', 'visor-titulo');
  visor.innerHTML =
    '<div class="visor-barra">' +
      '<p class="visor-titulo" id="visor-titulo"></p>' +
      '<div class="visor-acoes">' +
        '<a class="visor-descarregar principal" href="#" download>' + icones.download + '<span class="texto-acao">Descarregar</span></a>' +
        '<a class="visor-abrir" href="#" target="_blank" rel="noopener" aria-label="Abrir num novo separador">' + icones.abrir + '<span class="texto-acao">Novo separador</span></a>' +
        '<button class="fechar" type="button" aria-label="Fechar">' + icones.fechar + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="visor-corpo"><div class="visor-carregar">A carregar documento…</div><iframe title="Documento"></iframe></div>';
  document.body.appendChild(visor);

  var titulo = visor.querySelector('.visor-titulo');
  var iframe = visor.querySelector('iframe');
  var descarregar = visor.querySelector('.visor-descarregar');
  var abrirNovo = visor.querySelector('.visor-abrir');
  var carregar = visor.querySelector('.visor-carregar');
  var corpo = visor.querySelector('.visor-corpo');
  var origem = null;
  var fecharLeitor = null;
  var abertura = 0;

  if (!tatil) iframe.addEventListener('load', function () { carregar.style.display = 'none'; });

  // O leitor só é descarregado quando se abre o primeiro documento
  var leitor = null;
  function obterLeitor() {
    if (!leitor) {
      leitor = new Promise(function (resolver, rejeitar) {
        var s = document.createElement('script');
        s.type = 'module';
        s.src = new URL('leitor-pdf.js', guiao.src).href;
        s.onload = function () { if (window.LeitorPDF) resolver(window.LeitorPDF); else rejeitar(new Error('leitor')); };
        s.onerror = rejeitar;
        document.head.appendChild(s);
      });
      leitor.catch(function () { leitor = null; });
    }
    return leitor;
  }

  function abrirNoLeitor(url) {
    var vez = ++abertura;
    function falhou() {
      if (vez !== abertura) return;
      carregar.textContent = '';
      var a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Não foi possível mostrar o documento. Toque aqui para o abrir.';
      carregar.appendChild(a);
      carregar.style.display = '';
    }
    carregar.textContent = 'A carregar documento…';
    obterLeitor().then(function (l) {
      if (vez !== abertura) return;
      fecharLeitor = l.abrir(corpo, url, {
        progresso: function (n) { carregar.textContent = 'A carregar documento… ' + n + '%'; },
        pronto: function () { carregar.style.display = 'none'; },
        erro: falhou
      });
    }).catch(falhou);
  }

  function abrir(url, nome) {
    titulo.textContent = nome;
    iframe.title = nome;
    descarregar.href = url;
    descarregar.setAttribute('download', url.split('/').pop());
    abrirNovo.href = url;
    carregar.style.display = '';
    if (tatil) abrirNoLeitor(url);
    else iframe.src = url + '#view=FitH&navpanes=0';
    document.body.classList.add('sem-scroll');
    visor.showModal();
  }

  function fechar() { visor.close(); }

  visor.addEventListener('close', function () {
    abertura++;
    if (fecharLeitor) { fecharLeitor(); fecharLeitor = null; }
    if (!tatil) iframe.src = 'about:blank';
    document.body.classList.remove('sem-scroll');
    if (origem) origem.focus();
  });
  visor.querySelector('.fechar').addEventListener('click', fechar);
  visor.addEventListener('click', function (e) { if (e.target === visor) fechar(); });

  ligacoes.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      origem = a;
      abrir(a.getAttribute('href'), a.getAttribute('data-titulo') || 'Documento');
    });
  });
})();

// Ano no rodapé
document.querySelectorAll('.ano').forEach(function (el) {
  el.textContent = new Date().getFullYear();
});
