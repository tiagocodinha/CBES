# CBES Maiorga — website

Website do Centro de Bem-Estar Social de Maiorga (IPSS), a publicar em www.cbesmaiorga.pt.
Feito só com HTML, CSS e JavaScript, sem frameworks nem passos de compilação.

## Estrutura

Por agora o site está publicado em `www.cbesmaiorga.pt/v1`. A raiz (`www.cbesmaiorga.pt`) mostra uma página em branco e as páginas do `/v1` têm `noindex`, para não aparecerem no Google antes do lançamento.

```
index.html                página em branco (raiz)
404.html                  página em branco para endereços inexistentes
robots.txt                pede aos motores de busca para não indexar
v1/                       o site
  index.html                página inicial
  instituicao.html          história, missão, visão, valores e instalações
  respostas-sociais.html    resumo das respostas sociais
  creche.html, pre-escolar.html, catl.html, apoio-domiciliario.html
  orgaos-sociais.html
  documentos.html           documentos com visualizador e download
  contactos.html            contactos e formulário
  privacidade.html, cookies.html
  css/style.css
  js/script.js              menu, visualizador de PDF e formulário
  img/                      logótipo, favicon e fotografias
  docs/                     PDFs publicados
```

## Lançamento

Quando o site for oficial: mover o conteúdo de `v1/` para a raiz (substituindo `index.html` e `404.html`), retirar a linha `<meta name="robots" content="noindex, nofollow">` de todas as páginas, apagar `robots.txt` e trocar `/v1/` por `/` nos endereços `canonical` e `og:` das páginas.

## Ver localmente

Abrir `v1/index.html` no navegador, ou servir a pasta:

```bash
python3 -m http.server 8000
```

e abrir http://localhost:8000/v1/

## Manutenção

- **Menu e rodapé:** estão repetidos em todas as páginas. Uma alteração ao menu ou ao rodapé tem de ser feita em todos os ficheiros `.html`.
- **Adicionar um documento:** colocar o PDF na subpasta certa de `v1/docs/`, com um nome sem espaços nem acentos (ex.: `relatorio-contas-2025.pdf`), e copiar uma linha `<li>` da lista correspondente em `v1/documentos.html`, mudando o título e o caminho. O atributo `data-ver-pdf` faz o botão Ver abrir o visualizador.
- **Relatórios e Contas:** pela lei e pelos estatutos (art. 31.º), as contas do exercício têm de ser publicadas no site até 31 de maio do ano seguinte. Os ficheiros vão para `v1/docs/relatorios/`.
- **Formulário de contacto:** está em espera. Quando houver serviço de envio (por exemplo Formspree), colocar o URL no atributo `data-endpoint` do `<form id="form-contacto">` em `v1/contactos.html` e indicar o prestador na Política de Privacidade.
- **Cookies:** o site não usa cookies. Se forem acrescentadas estatísticas, mapas ou vídeos incorporados, é preciso atualizar `v1/cookies.html` e pedir consentimento antes de os carregar.

## Contacto da instituição

Rua da Ribeira, n.º 10, 2460-568 Maiorga · 262 581 275 · cbes.maiorga@gmail.com
