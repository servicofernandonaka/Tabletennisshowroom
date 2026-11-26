# Guia da Raquete (projeto separado do CalcMed)

Site estático (HTML/CSS/JS puro, abre direto por `guia-raquete/index.html`).

- `js/catalog.js`: catálogo por **arquétipos** (estimativas, `verified:false`). Sem produtos reais até haver fonte oficial.
- `js/engine.js`: motor determinístico (UMD, sem DOM): filtro por perfil, recomendação, validação de sinergia (bottom-out, pino longo + lâmina rígida, cores ITTF, empunhadura), peso, balance point, radar 0–10.
- `js/app.js` + `index.html`: Quiz, ficha técnica com radar, "Monte o Seu Pack" e guias.
- Testes: `node --test guia-raquete/tests/*.test.js`

Pendente: preencher `products` com dados oficiais (ESN/DHS, camadas, pesos) e ITTF/LARC.

## Catálogo real (Guia Mestre Wang)
- `js/rating.js`: fórmulas de normalização (Revspin → 0–10), confiança por nº de avaliações e radar combinado do pack.
- `js/products.js`: 62 lâminas, 63 borrachas invertidas e 22 pinos/anti transcritos do guia (coleta out/2026). **Não verificados de forma independente.** Specs oficiais ficam em `spec`, fora do radar.
- Pendente: código LARC por borracha, preços em R$ por feed, lâminas caneta japonesas, peso cortado real.

## Estrutura para sinergia (produtos reais)
- Lâminas: `classe` (só quando o spec cita; `classeConfirmada=false` se marcado "verificar"), `construcao`, `carbon`, `stiffness` (derivada da rigidez Revspin, n≥10).
- Borrachas: `type` (tensor/tacky/inverted), `dureza {escala,min,max}` só onde há spec, `sponge` (faixa heurística por escala; ver `BANDS` em `products.js`) e `minLevel`. Pinos: `long-pips`/`short-pips`/`anti`.
- `GREngine.validateProducts` roda as mesmas regras do simulador de arquétipos; atributo `null` desliga a regra correspondente.

## Visual e som
- Tema cyber-sport (grafite `#0B0F19`, vermelho `#FF2A5F`, verde `#00FF88`, azul `#00E5FF`), cards glassmorphism e radar animado (`prefers-reduced-motion` desliga animações e a trilha).
- `js/sound.js`: efeitos e trilha synthwave gerados em WebAudio, sem arquivos. Tudo começa desligado e só liga com clique nos botões "Efeitos" e "Música".
- Recomendações trazem "Por que este kit?" (`reasons` do motor); o simulador lista os serviços de montagem escolhidos.

## Hero e pilares
Layout inspirado em protótipo do Gemini, portado para CSS puro (sem Tailwind CDN): hero com título em gradiente, selo, CTAs que levam ao quiz e ao simulador, contadores do catálogo (calculados dos dados) e os 4 pilares como atalhos. Fontes Outfit/Rajdhani via Google Fonts, com fallback de sistema.

## Plataforma Dual-Experience
- **Modo Guiado** (padrão): Diagnóstico do Mestre Wang (wizard de 4 passos), laudo com pack principal + alternativo, vitrine de 5 packs prontos, comparador A vs. B e glossário.
- **Pro Lab**: tudo o que já existia (quiz Pro, simulador de arquétipos, catálogo, pack real). Links de âncora (`#catalogo`, `#quiz`...) trocam o modo sozinhos. Modo, empunhadura e tradutor ficam em `localStorage`.
- **Tradutor do Mestre Wang** (`js/translator.js`): badges e tooltips em linguagem cotidiana, também sobre conteúdo dinâmico.
- **Motor** `MasterWangEngine` (`js/masterwang.js`, UMD, sem DOM): massa cortada por empunhadura, balanço, 4 regras de sinergia (CRITICAL/WARNING/OPTIMAL) e ranking de packs com match 0–100.
- **Dados**: `js/packs.js` (5 packs). Pesos de lâmina/folha e métricas 0–100 são estimativas editoriais; componentes fora do catálogo ficam marcados `noCatalogo`. Limiares de peso articular (188/180/178 g) vêm da especificação do dono, sem fonte clínica citada.
- Testes: `node --test tests/*.test.js` (31). Fluxo no navegador verificado com Playwright (64 checagens, incluindo 360/390/768 px).

## Visualizações SVG, Pack 06 e compartilhamento
- `js/viz.js` (UMD, SVG puro, sem dependências): arco da bola em perfil lateral (mesa, rede, Bézier `Q`; o ponto de controle sobe com o Throw Angle) e radar de 5 eixos (Velocidade, Efeito, Controle, Retenção, Segurança de Arco). No comparador, os dois radares ficam sobrepostos com `fill-opacity="0.35"`. São ilustrações esquemáticas, não simulação física.
- `pack-tactical-block` (Pack 06): BH com duas variantes (`bhOptions`): liso (Vega Intro 1.8 mm) ou pino curto (Victas Spectol S1). A escolha recalcula peso, radar, alertas, ranking e o link do WhatsApp.
- `js/share.js`: texto do laudo e link `https://wa.me/?text=` (limite de ~1900 caracteres codificados). Nada é enviado sem o clique do usuário.
- Testes: `node --test tests/*.test.js` (39).

## Preço, geometria do sweet spot e wizard de 5 dimensões
- **Filtro de preço** (`js/pricing.js`, UMD): faixa em R$ com slider na vitrine e no catálogo (estado sincronizado e salvo), badges 🟢 Entrada (até R$ 400) · 🔵 Intermediário (R$ 400–900) · 🟣 Pro (acima de R$ 900) com contagem em tempo real. Usa o R$ da loja quando existe; senão, US$ × fator editável (padrão = mediana dos itens com preço nos dois formatos, ≈ 6,86). Packs com itens sem preço mostram "preço parcial" e nunca um total inventado. Estimativa: sem frete, impostos ou montagem.
- **Geometria do sweet spot** (`js/geometry.js`, SVG puro): oval × hexágono estilo Cybershape, com a área extra destacada por máscara. O hexágono é construído para ter +11% na metade superior (valor **informado**, não verificado: a pesquisa só confirmou a descrição do fabricante) e a mesma área total do oval; os números do desenho são calculados e testados.
- **Wizard de 5 dimensões**: empunhadura, estilo/distância, sensação, saúde articular/peso e frequência de treino. Match = 30 estilo + 20 toque + 20 peso + 15 frequência + 15 sem alertas.
- **Auditoria de sinergia**: `MasterWangEngine.auditMechanicalSynergy` (alias de `validateMechanicalSynergy`) também roda no Pro Lab sobre o pack real.
- Testes: `node --test tests/*.test.js` (51).

## Oficina de Bancada (`#oficina`)
- `js/oficina.js` (UMD): 3 manuais práticos (Selagem da Lâmina, Cola à Base d'Água, Corte da Borracha) + guia bônus de manutenção. Cada um traz por que fazer, materiais, passo a passo marcável (progresso salvo em `localStorage`), erros comuns, segurança e uma ilustração SVG pura.
- Acessível pelo menu principal nos dois modos (Guiado e Pro Lab). Conteúdo educativo: tempos de secagem e cura remetem à bula do produto; regras da ITTF citadas com aviso para conferir o texto vigente.
- O tradutor explica termos como *topsheet*, *VOC* e *edge tape* no conteúdo (e ignora SVG e títulos).
- Testes: `node --test tests/*.test.js` (58).

## Laudo Técnico em PDF
- **Sem bibliotecas:** `MasterWangLaudo.generatePDFLaudo()` (`js/laudo.js`) injeta o relatório em `#printDoc`, aplica a classe `print-laudo` e abre `window.print()`; o usuário escolhe "Salvar como PDF". O título do documento vira o nome sugerido do arquivo (`Laudo-Tecnico-Mestre-Wang_<nome>_<pack>_<data>`) e tudo é limpo no `afterprint`.
- **Onde:** botão "📥 Baixar Laudo Técnico em PDF" no laudo do Wizard (ao lado do WhatsApp, com campo opcional de nome) e em cada pack da vitrine (ficha com perfil de referência).
- **`css/print.css` (`@media print`):** A4, margens limpas, só preto/cinza/branco (estados por texto e estilo de borda, legíveis em P&B), cabeçalho "Table Tennis Showroom • Consultoria Técnica Mestre Wang" com data e referência, rodapé com "Página x de y" (margens do `@page`, Chrome 131+; os demais navegadores mostram o rodapé estático no fim). Esconde menu, modo, hero, botões e rodapé do site; Ctrl+P comum também sai sem navegação.
- **Seções:** perfil do jogador, setup prescrito, pack alternativo, massa cortada, balanço e saúde articular, gráfico resumo (radar em tema de impressão + barras SVG), sinergia mecânica, checklist (selagem e cola VOC-free) e investimento/dados a verificar.
- Testes: `node --test tests/*.test.js` (66).

## Calculadora de Desgaste e Vida Útil (`#desgaste`, "Quando trocar?")
- **Motor** em `MasterWangEngine` (`js/masterwang.js`): `calculateRubberLifespan` (horas de referência ÷ horas semanais ÷ 52/12 → meses), `assessRubberWear` (veredito: tempo de uso + sinais marcados) e `recommendReplacement` (sugestões do catálogo). Horas de referência vindas do briefing do site, **não verificadas**: tensor 200–250 h, tacky chinesa 300–400 h, pinos 400–500 h; atenção a partir de 70%.
- **Interface** (`js/desgaste.js`): tipo de borracha, slider de 1 a 20 h/semana, barra verde/âmbar/vermelha em meses (com marcador opcional "você está aqui"), checklist de desgaste real (🔴 aderência, 🟡 esponja cansada, 🔵 oxidação; ⚪ pinos quebrados só para pinos) e botão de reposição que respeita a faixa de investimento e abre o catálogo já filtrado.
- Estimativa de referência, não medição: com pouco uso o aviso lembra que o tempo também envelhece a borracha e que o checklist vale mais.
- **Correção no tradutor:** limites de palavra agora com Unicode e siglas só em MAIÚSCULAS (`VOC` não casa mais dentro de "você"). `findTerms` é testável.
- Testes: `node --test tests/*.test.js` (80).

## Dados do usuário (`js/userdata.js`)
20 borrachas e 30 lâminas fornecidas pelo dono do site (peso cru/cortado, ESN, preço em US$, métricas 0–10). **Não verificados** e separados do catálogo Revspin. Servem de referência cruzada: divergências de peso (≥ 2 g) e de ESN (≥ 2,5) com os packs aparecem como "Dados do usuário: …" em *dados a verificar* (cards e laudo). Nenhum peso ou nota do motor é alterado. Vários ids de lâmina do JSON não batem com o nome (o nome vale); o id `bluesstorm-z1` foi preservado em `idOriginal`.

## Animações (`css/motion.css`, `js/motion.js`)
CSS puro + `IntersectionObserver`, sem bibliotecas. Revelação ao rolar (sobe 22 px com fade, atraso em cascata de 80 ms, máx. 400 ms) em cards, pilares, figuras e títulos, inclusive para conteúdo gerado depois; transição de 300 ms ao trocar de modo (Guiado/Pro Lab); elevação com sombra no hover (só mouse/caneta); radar, trajetória e barras só começam a crescer quando o card aparece; barra segmentada do peso montado (lâmina, FH, BH, montagem). Com "reduzir movimento" do sistema nada é escondido nem animado; na impressão tudo aparece.

## Polimento final
- **Cabo da lâmina (FL / ST / CS)** em cada pack: o peso da lâmina e o total mudam na hora. O acréscimo de ~2 g do FL sobre o ST é **estimativa editorial** (varia por lâmina); CS (caneta chinesa) vale só para caneta e não tem ajuste de peso por falta de dado. A escolha fica salva no navegador e entra no laudo e no Versus. Confirme sempre se a lâmina existe na versão escolhida.
- **Selos do Mestre Wang** nos packs 1, 2 e 3: são curadoria editorial, não dado de vendas ("Mais Vendido para Iniciantes" só deve permanecer se houver número que o sustente).
- **Comparar no Versus:** marque até 2 packs (a 3ª marcação troca a mais antiga) e use a barra "⚔️ Comparar direto no Versus".
- **Tátil e mobile:** `:active` em botões, seletores e chips; alvos de toque ≥ 44 px; tabelas com sombras de rolagem lateral; sem rolagem horizontal da página em 360 px.

## Área de Parceiros B2B e formulário de cadastro
Link discreto no rodapé abre um modal com a proposta de valor e o formulário (responsável, loja, e-mail, WhatsApp/telefone e plataforma opcional). **O site é estático e não tem servidor**, então a entrega depende de `js/config.js`:
- `partnerFormUrl` (HTTPS): o formulário faz POST em JSON; a mensagem "Proposta recebida com sucesso!" só aparece se o servidor responder 2xx. Serviços como Formspree, Getform ou Web3Forms funcionam (campos fixos, como `access_key`, vão em `partnerFormExtra`).
- Sem endereço: usa `partnerEmail` (abre o e-mail já preenchido) ou `partnerWhatsapp`; nesses casos a mensagem diz "preparado, falta só enviar", sem afirmar recebimento.
- Sem nenhum canal: o formulário mostra um erro honesto e mantém os dados. Nunca finge sucesso.
- `partnerSla` define o prazo na mensagem (ex.: "24 horas"); vazio = "em breve". Nenhum dado pessoal fica no navegador.

## Testes
- Unitários (Node, sem dependências): `node --test tests/*.test.js`.
- Navegador (Playwright + Chromium): sirva a pasta (`python3 -m http.server 8040`) e rode `NODE_PATH=$(npm root -g) node tests/browser/regression.js` (funil, persistência, kits, packs, laudo, parceiros, celular) e `... tests/browser/arena.js` (jogo: troféus, carta, mini-game).

## Arena (experiência de Mundial)
`js/gamecore.js` (XP, níveis, troféus, rodadas, carta: lógica pura e testada), `js/arena.js` (cena, entrada em quadra, placar, comentarista, confete, sala de troféus), `js/arena-card.js` (carta de atleta em SVG, PNG e compartilhamento), `js/arena-game.js` (mini-game de rally) e `css/arena.css`. O progresso fica só no navegador (`mw-game`). Com "reduzir movimento" do sistema não há confete, faixas nem transições. Os números da carta vêm do perfil editorial do setup, nunca de medições do jogador.
