// =====================================================================
//  NOVIDADES (16-bit): ícone de mensagem no canto inferior direito.
//  Com novidade não lida, saem bolinhas de basquete subindo a tela. Clicou (ou abriu pelo controle),
//  a notificação some — o ícone fica, para reler quando quiser.
//  Para uma leva nova: adicione um dia no topo de DAYS.
//  (Durante a partida o ícone se esconde para não cobrir o placar.)
// =====================================================================
const SEEN_KEY = 'armador_news_seen';

// Uma entrada por dia, a MAIS NOVA PRIMEIRO. A primeira aparece ao abrir; as outras ficam em "DIAS ANTERIORES".
// Leva nova: adicione um dia no topo (date = 'aaaa-mm-dd'); o ícone volta a soltar bolinhas sozinho.
const DAYS = [
  {
    date: '2026-12-22',
    label: '22 DE DEZEMBRO DE 2026',
    title: 'Bulls 96 liberado no Competitivo',
    lead: 'Agora dá para jogar o Competitivo com o Bulls 96, contra o próprio Bulls 96.',
    html: `
<section>
  <h2>Bulls 96 x Bulls 96</h2>
  <ul>
    <li>O Bulls 96 pode ser o <span class="key">seu time</span> no Competitivo. O adversário continua sendo o Bulls 96, com o uniforme claro quando as cores são parecidas.</li>
    <li>O time histórico ainda precisa estar liberado no modo, como os outros.</li>
  </ul>
</section>
`,
  },
  {
    date: '2026-12-09',
    label: '9 DE DEZEMBRO DE 2026',
    title: 'Moedas pelo ranking, animações do verde, jogadas para o armador e arremesso depois do drible',
    lead: 'Entrar no TOP 5 multiplica as moedas, 10 animações novas para o seu verde, jogadas que soltam o seu arremesso e bônus para os armadores passadores.',
    html: `
<section>
  <h2>1. Moedas pelo lugar no ranking</h2>
  <p>Terminou a partida no TOP 5 do modo? As moedas daquela partida são multiplicadas:</p>
  <div class="scroll"><table>
    <thead><tr><th>Lugar</th><th class="num">Moedas</th></tr></thead>
    <tbody>
      <tr><td>1º</td><td class="num up">x3</td></tr>
      <tr><td>2º</td><td class="num up">x2</td></tr>
      <tr><td>3º</td><td class="num up">x1,75</td></tr>
      <tr><td>4º</td><td class="num up">x1,5</td></tr>
      <tr><td>5º</td><td class="num up">x1,2</td></tr>
    </tbody>
  </table></div>
  <ul>
    <li>Vale para cada modo do Competitivo no seu próprio ranking. O lugar aparece na tela do fim da partida.</li>
    <li><span class="key">Retroativo:</span> todas as partidas desde 25/11 que entraram no TOP 5 já renderam o bônus. LLGODOIS ganhou +20.246 moedas e ALEXPOINTGOD ganhou +13.681.</li>
  </ul>
</section>

<section>
  <h2>2. Animações do verde</h2>
  <p>Na LOJA, categoria <span class="key">ANIMACAO DO VERDE</span>: o que aparece no aro quando você acerta no verde. Uma em uso de cada vez; usar de novo volta à animação padrão.</p>
  <div class="scroll"><table>
    <thead><tr><th>Animação</th><th>Como conseguir</th></tr></thead>
    <tbody>
      <tr><td>Fogos de artifício</td><td>10 mil moedas</td></tr>
      <tr><td>Chuva de dinheiro</td><td>20 mil moedas</td></tr>
      <tr><td>Raio</td><td>30 mil moedas</td></tr>
      <tr><td>Arremesso em chamas</td><td>40 mil moedas</td></tr>
      <tr><td>Confete de campeão</td><td>50 mil moedas</td></tr>
      <tr><td>Chuva de estrelas</td><td>20 verdes numa partida</td></tr>
      <tr><td>Sangue frio (gelo)</td><td>200 verdes no total</td></tr>
      <tr><td>Arco-íris</td><td>300 verdes no total</td></tr>
      <tr><td>Coroa de ouro</td><td>50 verdes numa partida</td></tr>
      <tr><td>Galáxia</td><td>500 verdes no total</td></tr>
    </tbody>
  </table></div>
  <p class="note">Os verdes contam a partir de hoje, em qualquer modo, só os do seu armador. Na loja aparece quanto falta para cada meta.</p>
</section>

<section>
  <h2>3. Jogadas para soltar o seu armador</h2>
  <ul>
    <li>Duas jogadas novas (tag <span class="key">ARMADOR LIVRE</span>, na última página do playbook): <span class="key">Duplo na bola</span> (dois grandes bloqueiam lado a lado) e <span class="key">Floppy do armador</span> (você sai de baixo da cesta pelos dois grandes).</li>
    <li><span class="key">Executou certo, sai livre:</span> nelas e nas jogadas SEM BOLA, se você passar colado no bloqueador com o seu marcador atrás, ele fica <span class="key">PRESO NO BLOQUEIO</span> por quase 1 segundo. Chute logo.</li>
    <li><span class="key">Repetiu, eles leem:</span> a mesma jogada duas vezes seguidas e o marcador <span class="key">PASSA POR CIMA</span> do bloqueio. Chame outra e depois volte a ela.</li>
  </ul>
</section>

<section>
  <h2>4. Armadores passadores</h2>
  <ul>
    <li><span class="key">Passe na medida</span> (só armadores de estilo <span class="key">PASSADOR</span>, aqueles cujo ponto forte é o passe): o colega que arremessa (ou vai para a bandeja) logo depois do seu passe acerta mais, conforme a sua nota de passe.</li>
    <li>De 76 para cima: +1,2% por ponto, até +20% (nota 80: +6% · 90: +18% · 92+: +20%). Aparece "PASSE NA MEDIDA" em cima de quem recebeu.</li>
  </ul>
</section>

<section>
  <h2>5. Arremesso depois do drible</h2>
  <ul>
    <li>Se o seu drible <span class="key">desequilibrou</span> o marcador (ou ele caiu) e você começa o arremesso enquanto ele ainda está se recuperando, ele <span class="key">não contesta e não dá toco</span>: o arremesso sai livre.</li>
    <li>Soltou TARDE? Ele já se recuperou e volta a contestar.</li>
    <li><span class="key">Mas o marcador aprende:</span> desequilibrar e chutar 2 vezes seguidas e ele começa a ler o seu drible (aviso na tela). Na 3ª ele quase não cai mais: a chance de desequilibrar cai de ~33% para ~10%. Infiltrar, fazer ponte aérea, chutar de meia ou dar assistência desfaz a leitura aos poucos.</li>
    <li><span class="key">Animação de queda:</span> quando o drible derruba o marcador (QUEBROU!), ele tomba de lado, levanta poeira, fica no chão com estrelinhas girando na cabeça e depois se levanta.</li>
    <li>Correção: a defesa lia as suas repetições (bolas de 3, infiltrações) e levava essa leitura para a partida seguinte. Agora cada partida começa do zero.</li>
  </ul>
</section>
`,
  },
  {
    date: '2026-12-04',
    label: '4 DE DEZEMBRO DE 2026',
    title: 'Arremesso e infiltração',
    lead: 'O arremesso depois do bloqueio ficou justo e os colegas agora ajudam quando você ataca a cesta.',
    html: `
<section>
  <h2>1. Arremesso depois do bloqueio</h2>
  <ul>
    <li>A marcação conta como estava no <span class="key">começo do arremesso</span>. Quem estava longe só fecha o que correria em um arremesso de verdade (cerca de 0,3 s).</li>
    <li>Só dá toco quem já estava perto quando você começou a arremessar. Quem vem da ajuda só atrapalha a mão.</li>
    <li>Ninguém rouba a bola no meio do arremesso, a não ser quem já estava colado em você.</li>
    <li>Ainda vale: se o seu marcador passa por baixo do bloqueio ou troca e fica perto, ele contesta e dá toco. E soltar <span class="key">TARDE</span> dá tempo para o defensor chegar.</li>
  </ul>
</section>

<section>
  <h2>2. Colega no garrafão na sua infiltração</h2>
  <ul>
    <li>Você ainda longe da cesta e o colega perto: ele sobe e põe um <span class="key">bloqueio rápido</span> ao lado do seu marcador. Passe pelo lado dele e depois ele rola para a cesta.</li>
    <li>Você já perto: ele <span class="key">sai do seu caminho</span>. Os grandalhões vão para o lado oposto, perto da tabela, e os outros vão para o canto. O marcador dele vai junto ou fica sozinho; se ficar para ajudar em você, o passe curto ou a ponte aérea fica livre.</li>
  </ul>
</section>
`,
  },
  {
    date: '2026-12-02',
    label: '2 DE DEZEMBRO DE 2026',
    title: 'Recalibração, condutores, modo Tempo e mais',
    lead: 'Recalibração, 36 condutores para jogar de armador, o modo Tempo, o seu jogador da carreira no Competitivo, formações de ataque e uma defesa que lê o que você faz (e cola em quem chuta de 3 toda hora).',
    html: `
<section>
  <h2>1. Recalibração</h2>
  <h3>Jogadores históricos</h3>
  <ul>
    <li>Os times de outras épocas subiram, nota por nota, até a escala dos elencos 2026-27. <span class="key">Ninguém perdeu nota.</span></li>
    <li>A bola de 3 subiu só metade, para manter o jeito de cada época.</li>
    <li>Nos 30 históricos originais, a nota da tela é calculada por posição, e eles ganharam os atributos extras do 2K (toco, força, enterrada, drible, roubo, lance livre).</li>
  </ul>
  <div class="scroll"><table>
    <thead><tr><th>Jogador</th><th>Time</th><th class="num">Antes</th><th class="num">Agora</th></tr></thead>
    <tbody>
      <tr><td>Shaquille O'Neal</td><td>Magic 95</td><td class="num">83</td><td class="num up">94</td></tr>
      <tr><td>Michael Jordan</td><td>Bulls 96</td><td class="num">94</td><td class="num up">98</td></tr>
      <tr><td>Stephen Curry</td><td>Warriors 17</td><td class="num">91</td><td class="num up">98</td></tr>
      <tr><td>Kevin Durant</td><td>Warriors 17</td><td class="num">87</td><td class="num up">96</td></tr>
    </tbody>
  </table></div>
  <h3>Companheiro livre na bola de 3</h3>
  <p>Quando o colega está <span class="key">livre</span> e chuta de 3, a chance vem da nota de 3 dele (já com o +5% de hoje). Marcado, nada muda.</p>
  <div class="scroll"><table>
    <thead><tr><th>Nota de 3</th><th class="num">Acerto livre</th></tr></thead>
    <tbody>
      <tr><td>95 ou mais</td><td class="num up">100%</td></tr>
      <tr><td>90 a 94</td><td class="num up">95%</td></tr>
      <tr><td>85 a 89</td><td class="num up">70%</td></tr>
      <tr><td>80 a 84</td><td class="num up">57%</td></tr>
      <tr><td>70</td><td class="num">43%</td></tr>
      <tr><td>60</td><td class="num">35%</td></tr>
      <tr><td>abaixo de 60</td><td class="num">30%</td></tr>
    </tbody>
  </table></div>
</section>

<section>
  <h2>2. Condutores: jogue de armador com Jordan, LeBron, Jokić...</h2>
  <p>36 jogadores que não são armadores de origem, mas conduzem a bola, entraram na lista do <span class="key">2 ARMADOR</span>. Você pode usar qualquer um deles em qualquer time, como as lendas.</p>
  <ul>
    <li><span class="key">Não se compram.</span> Cada um tem um desafio feito <span class="key">numa partida só</span>, jogando o Competitivo com o time dele.</li>
    <li>Quanto melhor o jogador, maior o desafio. Os desafios são de cestas, assistências, cestas no garrafão ou bolas de 3, sempre do jogador que você controla.</li>
    <li>Ele libera <span class="key">só no modo em que você cumpriu</span> (Clássico, Estilo, Pontos, Tempo ou Itens).</li>
  </ul>
  <div class="scroll"><table>
    <thead><tr><th>Jogador</th><th>Time do desafio</th><th>Desafio numa partida</th></tr></thead>
    <tbody>
      <tr><td>Michael Jordan</td><td>Bulls 96</td><td>54 cestas</td></tr>
      <tr><td>Kobe Bryant</td><td>Lakers 01</td><td>54 cestas</td></tr>
      <tr><td>Dwyane Wade</td><td>Heat 06</td><td>50 cestas no garrafão</td></tr>
      <tr><td>Vince Carter</td><td>Raptors 00</td><td>49 cestas</td></tr>
      <tr><td>Tracy McGrady</td><td>Rockets 08</td><td>24 bolas de 3</td></tr>
      <tr><td>Paul George</td><td>Pacers 14</td><td>24 bolas de 3</td></tr>
      <tr><td>James Harden</td><td>Thunder 12</td><td>44 assistências</td></tr>
      <tr><td>Clyde Drexler</td><td>Trail Blazers 91</td><td>44 cestas</td></tr>
      <tr><td>Brandon Roy</td><td>Trail Blazers 10</td><td>43 cestas</td></tr>
      <tr><td>Joe Johnson</td><td>Suns 05</td><td>42 cestas</td></tr>
      <tr><td>Manu Ginóbili</td><td>Spurs 05</td><td>40 assistências</td></tr>
      <tr><td>Jamal Crawford</td><td>Knicks 08</td><td>37 cestas</td></tr>
      <tr><td>LeBron James</td><td>Cavaliers 16</td><td>57 assistências</td></tr>
      <tr><td>Larry Bird</td><td>Celtics 86</td><td>28 bolas de 3</td></tr>
      <tr><td>Julius Erving</td><td>76ers 77</td><td>51 cestas no garrafão</td></tr>
      <tr><td>Grant Hill</td><td>Pistons 97</td><td>50 assistências</td></tr>
      <tr><td>Scottie Pippen</td><td>Bulls 93</td><td>49 assistências</td></tr>
      <tr><td>Paul Pierce</td><td>Celtics 08</td><td>49 cestas</td></tr>
      <tr><td>Carmelo Anthony</td><td>Knicks 12</td><td>48 cestas</td></tr>
      <tr><td>Franz Wagner</td><td>Magic</td><td>44 cestas</td></tr>
      <tr><td>Jimmy Butler</td><td>Warriors</td><td>40 cestas no garrafão</td></tr>
      <tr><td>Andre Iguodala</td><td>Warriors 16</td><td>37 assistências</td></tr>
      <tr><td>Giannis Antetokounmpo</td><td>Bucks 21</td><td>59 cestas no garrafão</td></tr>
      <tr><td>Chris Webber</td><td>Kings 02</td><td>53 assistências</td></tr>
      <tr><td>Scottie Barnes</td><td>Raptors</td><td>46 cestas</td></tr>
      <tr><td>Draymond Green</td><td>Warriors 17</td><td>44 assistências</td></tr>
      <tr><td>Jalen Johnson</td><td>Hawks</td><td>44 cestas</td></tr>
      <tr><td>Toni Kukoč</td><td>Bulls 98</td><td>20 bolas de 3</td></tr>
      <tr><td>Bill Walton</td><td>Trail Blazers 77</td><td>60 assistências</td></tr>
      <tr><td>Victor Wembanyama</td><td>Spurs</td><td>59 cestas</td></tr>
      <tr><td>Nikola Jokić</td><td>Nuggets 23</td><td>56 assistências</td></tr>
      <tr><td>Alperen Şengün</td><td>Rockets</td><td>50 cestas no garrafão</td></tr>
      <tr><td>Marc Gasol</td><td>Grizzlies 13</td><td>49 cestas</td></tr>
      <tr><td>Arvydas Sabonis</td><td>Trail Blazers 00</td><td>46 cestas</td></tr>
      <tr><td>Domantas Sabonis</td><td>Kings</td><td>44 assistências</td></tr>
      <tr><td>Vlade Divac</td><td>Lakers 91</td><td>36 assistências</td></tr>
    </tbody>
  </table></div>
  <p class="note">Bolas de 3 pedem metade do número. Seu melhor em cada desafio aparece na escolha do armador e na tela de Lendas.</p>
</section>

<section>
  <h2>3. Oito épocas novas</h2>
  <p>Hawks 71 (Pete Maravich), Hawks 68 (Lenny Wilkens), Hawks 97 (Mookie Blaylock), Pistons 68 (Dave Bing), Pistons 97 (Grant Hill), 76ers 83 (Maurice Cheeks, com Dr. J e Moses), Hornets 16 (Kemba Walker) e Knicks 08 (Marbury e Crawford). Elas são liberadas pela escadinha de cada franquia, como as outras épocas.</p>
</section>

<section>
  <h2>4. Modo Tempo</h2>
  <ul>
    <li>Fica no Competitivo, na coluna JOGAR. A partida tem <span class="key">2 minutos e nenhuma vida</span>: só o relógio acaba o jogo.</li>
    <li>O relógio <span class="key">para nas faltas e com a bola no ar</span>. Se o tempo acabar com a bola no ar, a cesta ainda vale.</li>
    <li>A pontuação é a de verdade: sua cesta vale 2 ou 3, e <span class="key">sua assistência vale a cesta que ela gerou</span> (passe para 3 = 3 pontos).</li>
    <li>O modo tem ranking e desbloqueios próprios. No placar ficam só os pontos à esquerda e o relógio grande no meio.</li>
  </ul>
</section>

<section>
  <h2>5. Seu jogador da carreira no Competitivo</h2>
  <ul>
    <li>Ele aparece em azul na lista de armadores.</li>
    <li>Para liberar: <span class="key">seja MVP numa temporada e chegue a 85 de overall</span>. O cartão da carreira mostra quanto falta.</li>
    <li>No Competitivo, nenhum atributo dele passa de <span class="key">92</span>. Ele vale em todos os modos, menos no Dream Team.</li>
    <li>A carreira fica salva só no computador onde foi jogada.</li>
  </ul>
</section>

<section>
  <h2>6. Telas novas</h2>
  <ul>
    <li><span class="key">Escolha do armador em 2 abas:</span> LIBERADOS e BLOQUEADOS. Esquerda e direita trocam a aba.</li>
    <li><span class="key">Lendas repaginada em 3 abas:</span> Lendas, Condutores e Seu Jogador, com o boneco, o overall e o que falta para liberar. Os condutores mostram o progresso em cada modo.</li>
    <li>Condutores que apareciam sem rosto (Kobe, Bird, Dr. J e outros) ganharam rosto.</li>
    <li>Os Desafios Dream saíram do jogo. Quem já foi liberado por eles continua liberado.</li>
  </ul>
</section>

<section>
  <h2>7. Formações de ataque</h2>
  <p>Valem para o ataque livre, quando você não chama jogada. Se você chamar uma jogada, ela tem prioridade.</p>
  <div class="scroll"><table>
    <thead><tr><th>Controle</th><th>Formação</th><th>O que os colegas fazem</th></tr></thead>
    <tbody>
      <tr><td>RB + cima</td><td>MOTION</td><td>Todo mundo se mexe (o de sempre)</td></tr>
      <tr><td>RB + direita</td><td>5 ABERTOS</td><td>Os 5 no perímetro: garrafão vazio para infiltrar</td></tr>
      <tr><td>RB + baixo</td><td>4 E 1</td><td>Pivô no garrafão, os outros abertos</td></tr>
      <tr><td>RB + esquerda</td><td>3 E 2</td><td>Dois no garrafão, chutadores parados esperando o passe</td></tr>
    </tbody>
  </table></div>
  <p class="note">No teclado, a tecla G troca a formação. Também dá para trocar no menu de pausa. A escolha fica salva para a próxima partida.</p>
</section>

<section>
  <h2>8. Regra: colegas arremessam só quando você manda</h2>
  <ul>
    <li>Fica na etapa de Regras, em todos os modos: <span class="key">Sozinhos</span> (como antes) ou <span class="key">Só quando você manda</span>.</li>
    <li>Com a regra ligada, quem pega a bola segura, gira e devolve para você. <span class="key">X sem a bola</span> (K no teclado) manda arremessar, ou atacar a cesta se estiver longe.</li>
    <li>Cuidado com o relógio de posse: se ele estiver acabando, o colega não chuta sem a sua ordem.</li>
  </ul>
</section>

<section>
  <h2>9. A defesa lê o que você faz</h2>
  <h3>Lê a sua formação</h3>
  <p>Depois de algumas posses seguidas na mesma formação (5 no fácil, 3 no normal, 2 no difícil e no Competitivo), o técnico deles responde. Trocar de formação zera a leitura.</p>
  <div class="scroll"><table>
    <thead><tr><th>Sua formação</th><th>Resposta deles</th><th>Onde fica fraca</th></tr></thead>
    <tbody>
      <tr><td>5 ABERTOS</td><td>Individual com trocas</td><td>Garrafão vazio</td></tr>
      <tr><td>4 E 1</td><td>Hedge no pick and roll</td><td>A ajuda sai do canto</td></tr>
      <tr><td>3 E 2</td><td>Zona 2-3</td><td>Chutadores parados mais soltos</td></tr>
    </tbody>
  </table></div>
  <h3>Infiltrar toda hora fecha o garrafão</h3>
  <ul>
    <li>Repetiu a infiltração (no 5 ABERTOS ela percebe mais cedo)? A defesa <span class="key">afunda e fecha o garrafão</span>, e a ajuda chega de mais longe.</li>
    <li>No máximo, até quem marca chutador sai para ajudar. Aí o passe para fora fica livre.</li>
    <li>Ao variar com arremessos de fora, o garrafão abre de novo. Os avisos aparecem na tela.</li>
  </ul>
  <h3>Chutar de 3 toda hora: eles colam em você</h3>
  <ul>
    <li>A partir da 2ª bola de 3 seguida, o seu marcador <span class="key">cola</span>, acompanha melhor o drible lateral e corre para contestar.</li>
    <li>Na posse seguinte não tem mais zona nem pivô recuado no pick and roll. Eles dobram em você, fazem hedge ou trocam. Se jogarem zona, um marcador fica só em você.</li>
    <li>O arremesso verde precisa de mais espaço, e com a leitura completa (4 bolas de 3 seguidas) <span class="key">deixa de ser garantido</span>. Cada bola de 3 repetida cai até -35%.</li>
    <li>Cada infiltração, meia distância ou ponte aérea diminui a leitura. Bolas de 3 dos colegas também contam.</li>
  </ul>
</section>
`,
  },
];
export const NEWS_VERSION = DAYS[0].date;
const FOOTER = '<footer>Armador 16-bit · llgodois.github.io/armador-16bit · Se aparecer a versão antiga, aperte Ctrl + F5.</footer>';
const dayHead = (d, h) => `<header>
  <div class="kicker">ARMADOR 16-BIT · ${d.label}</div>
  <${h}>${h === 'h1' ? 'Novidades do Armador' : d.title}</${h}>
  <p class="lead">${d.lead}</p>
</header>`;
// página 1: só o dia mais novo
const PAGE_NEW = () => `${dayHead(DAYS[0], 'h1')}
${DAYS[0].html}
${DAYS.length > 1 ? '<button class="pager" data-go="old">VER DIAS ANTERIORES (Y)</button>' : ''}
${FOOTER}`;
// página 2: os dias anteriores, cada um fechado (clique para abrir)
const PAGE_OLD = () => `<header>
  <div class="kicker">ARMADOR 16-BIT</div>
  <h1>Dias anteriores</h1>
  <p class="lead">Clique em um dia para ver o que entrou.</p>
</header>
${DAYS.slice(1).map((d) => `<details class="day"><summary><span class="when">${d.label}</span><span class="what">${d.title}</span></summary><div class="daybody">${d.html}</div></details>`).join('')}
<button class="pager" data-go="new">VOLTAR PARA AS MAIS NOVAS (Y)</button>
${FOOTER}`;

const CSS = `
#news-btn{position:fixed;right:14px;bottom:14px;width:46px;height:46px;z-index:50;cursor:pointer;border:0;padding:0;background:none;opacity:.92;transition:transform .12s}
#news-btn:hover{transform:scale(1.08);opacity:1}
#news-btn svg{width:100%;height:100%;image-rendering:pixelated;filter:drop-shadow(2px 2px 0 #000)}
#news-btn .dot{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:50%;background:#ff5a4d;border:2px solid #0b0b14}
.news-ball{position:fixed;z-index:49;width:12px;height:12px;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle at 35% 35%,#ffb070 0 18%,#ec7a2c 19% 100%);border:1px solid #7a3410;
  box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);animation:news-rise linear forwards}
.news-ball::before,.news-ball::after{content:'';position:absolute;background:#6b2a0c}
.news-ball::before{left:50%;top:0;bottom:0;width:1px}
.news-ball::after{top:50%;left:0;right:0;height:1px}
@keyframes news-rise{0%{transform:translate(0,0) rotate(0);opacity:0}10%{opacity:1}85%{opacity:.9}
  100%{transform:translate(var(--dx),var(--dy)) rotate(var(--rot));opacity:0}}
#news-ov{position:fixed;inset:0;z-index:60;background:rgba(5,5,10,.82);display:flex;justify-content:center;align-items:stretch}
#news-ov .panel{position:relative;width:min(800px,100%);background:#0b0b14;border-left:2px solid #2c2f52;border-right:2px solid #2c2f52;overflow-y:auto;
  color:#e6e3f2;font:15px/1.55 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;outline:none}
#news-ov .wrap{max-width:760px;margin:0 auto;padding:30px 18px 56px;display:grid;gap:26px}
#news-ov header{display:grid;gap:8px}
#news-ov .kicker{font-family:Silkscreen,'Courier New',monospace;color:#6fa0ff;font-size:12px;letter-spacing:.08em}
#news-ov h1{font-family:Silkscreen,'Courier New',monospace;color:#ffe14d;font-size:clamp(26px,5vw,36px);line-height:1.1;margin:0;text-shadow:3px 3px 0 #a3231c}
#news-ov .lead{color:#9a96b8;margin:0;max-width:62ch}
#news-ov section{display:grid;gap:12px;border-top:1px solid #2c2f52;padding-top:22px}
#news-ov h2{font-family:Silkscreen,'Courier New',monospace;font-size:17px;color:#ffe14d;margin:0;letter-spacing:.02em}
#news-ov h3{font-size:15px;margin:6px 0 0;color:#e6e3f2}
#news-ov p{margin:0;max-width:65ch}
#news-ov ul{margin:0;padding-left:20px;display:grid;gap:6px;max-width:65ch}
#news-ov .note{color:#9a96b8;font-size:14px}
#news-ov .scroll{overflow-x:auto;border:1px solid #2c2f52;border-radius:6px;background:#14152a}
#news-ov table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;min-width:420px}
#news-ov th,#news-ov td{text-align:left;padding:7px 12px;border-bottom:1px solid #2c2f52;white-space:nowrap}
#news-ov th{font-family:Silkscreen,'Courier New',monospace;font-size:11px;color:#9a96b8;font-weight:400;letter-spacing:.06em}
#news-ov tr:last-child td{border-bottom:0}
#news-ov td.num{text-align:right}
#news-ov .up{color:#6dff6d;font-weight:600}
#news-ov .key{color:#ffe14d;font-weight:700}
#news-ov footer{color:#9a96b8;font-size:13px;border-top:1px solid #2c2f52;padding-top:16px}
#news-ov .close{position:sticky;top:0;display:flex;justify-content:flex-end;padding:10px 12px 0;background:linear-gradient(#0b0b14 70%,transparent);z-index:1}
#news-ov .pager{justify-self:start;font-family:Silkscreen,'Courier New',monospace;font-size:13px;color:#0b0b14;background:#6fa0ff;border:0;padding:8px 12px;cursor:pointer;box-shadow:2px 2px 0 #2c2f52}
#news-ov details.day{border:1px solid #2c2f52;border-radius:6px;background:#10111f}
#news-ov details.day summary{cursor:pointer;list-style:none;padding:12px 14px;display:grid;gap:2px}
#news-ov details.day summary::-webkit-details-marker{display:none}
#news-ov details.day summary .when{font-family:Silkscreen,'Courier New',monospace;font-size:12px;color:#6fa0ff}
#news-ov details.day summary .what{color:#ffe14d;font-weight:700}
#news-ov details.day summary .what::before{content:'+ ';color:#9a96b8}
#news-ov details.day[open] summary .what::before{content:'- '}
#news-ov .daybody{display:grid;gap:26px;padding:0 14px 18px}
#news-ov .close button{font-family:Silkscreen,'Courier New',monospace;font-size:12px;color:#0b0b14;background:#ffe14d;border:0;padding:6px 10px;cursor:pointer;box-shadow:2px 2px 0 #a3231c}
`;

// balão de mensagem pixelado com uma bola de basquete dentro
const ICON = `<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
<path fill="#0b0b14" d="M2 1h12v1h1v8h-1v1H8l-3 3v-3H2v-1H1V2h1z"/>
<path fill="#ffe14d" d="M3 2h10v1h1v6h-1v1H7l-1 1v-1H3v-1H2V3h1z"/>
<rect x="6" y="3" width="4" height="5" fill="#ec7a2c"/><rect x="5" y="4" width="6" height="3" fill="#ec7a2c"/>
<rect x="7.5" y="3" width="1" height="5" fill="#6b2a0c"/><rect x="5" y="5" width="6" height="1" fill="#6b2a0c"/>
</svg>`;

const seen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === NEWS_VERSION;
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, NEWS_VERSION);
  } catch {
    /* ignore */
  }
};

export function installNews(game) {
  if (document.getElementById('news-btn')) return;
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Silkscreen&family=Inter:wght@400;600;700&display=swap';
  document.head.appendChild(font);
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  const btn = document.createElement('button');
  btn.id = 'news-btn';
  btn.title = 'Novidades';
  btn.innerHTML = ICON + '<span class="dot"></span>';
  document.body.appendChild(btn);
  const dot = btn.querySelector('.dot');

  // bolinhas de basquete subindo enquanto houver novidade não lida
  let bubbleT = null;
  const spawn = () => {
    const r = btn.getBoundingClientRect();
    // aba escondida (animação parada) ou muitas na tela: não acumula
    if (btn.style.display === 'none' || document.hidden || document.querySelectorAll('.news-ball').length >= 14) return;
    const b = document.createElement('div');
    b.className = 'news-ball';
    const size = 8 + Math.random() * 8;
    b.style.width = b.style.height = `${size}px`;
    b.style.left = `${r.left + r.width / 2 - size / 2 + (Math.random() * 16 - 8)}px`;
    b.style.top = `${r.top}px`;
    b.style.setProperty('--dx', `${Math.round(Math.random() * 120 - 80)}px`);
    b.style.setProperty('--dy', `${-Math.round(window.innerHeight * (0.45 + Math.random() * 0.5))}px`);
    b.style.setProperty('--rot', `${Math.round(Math.random() * 720 - 360)}deg`);
    b.style.animationDuration = `${2.6 + Math.random() * 2.2}s`;
    document.body.appendChild(b);
    b.addEventListener('animationend', () => b.remove());
    setTimeout(() => b.remove(), 5200);
  };
  const startBubbles = () => {
    if (bubbleT) return;
    bubbleT = setInterval(spawn, 420);
  };
  const stopBubbles = () => {
    clearInterval(bubbleT);
    bubbleT = null;
    document.querySelectorAll('.news-ball').forEach((b) => b.remove());
  };
  const refresh = () => {
    const unread = !seen();
    dot.style.display = unread ? '' : 'none';
    if (unread && btn.style.display !== 'none') startBubbles();
    else stopBubbles();
  };

  // painel
  let ov = null;
  let padRaf = null;
  const close = () => {
    if (!ov) return;
    ov.remove();
    ov = null;
    cancelAnimationFrame(padRaf);
    if (game.input && game.input.keyboard) game.input.keyboard.enabled = true;
  };
  const open = () => {
    markSeen();
    refresh();
    if (ov) return;
    ov = document.createElement('div');
    ov.id = 'news-ov';
    ov.innerHTML = `<div class="panel" tabindex="0"><div class="close"><button>FECHAR (ESC / B)</button></div><div class="wrap"></div></div>`;
    document.body.appendChild(ov);
    const panel = ov.querySelector('.panel');
    panel.focus();
    const wrap = ov.querySelector('.wrap');
    let page = 'new';
    const show = (p) => {
      if (p === 'old' && DAYS.length < 2) return;
      page = p;
      wrap.innerHTML = p === 'old' ? PAGE_OLD() : PAGE_NEW();
      panel.scrollTop = 0;
      wrap.querySelectorAll('.pager').forEach((b) => (b.onclick = () => show(b.dataset.go)));
    };
    show('new');
    ov.togglePage = () => show(page === 'new' ? 'old' : 'new');
    ov.querySelector('.close button').onclick = close;
    ov.addEventListener('click', (e) => e.target === ov && close());
    // o jogo não recebe as teclas enquanto o painel está aberto
    if (game.input && game.input.keyboard) game.input.keyboard.enabled = false;
    // controle: B/A/START fecham, direcional/analógico rolam
    let armed = false;
    const poll = () => {
      if (!ov) return;
      const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
      if (pad) {
        const pressed = [0, 1, 9].some((i) => pad.buttons[i] && pad.buttons[i].pressed);
        const y = !!(pad.buttons[3] && pad.buttons[3].pressed);
        if (!pressed && !y) armed = true;
        else if (armed && y) {
          armed = false;
          ov.togglePage();
        } else if (armed && pressed) return close();
        const dy = (pad.buttons[13] && pad.buttons[13].pressed ? 1 : 0) - (pad.buttons[12] && pad.buttons[12].pressed ? 1 : 0) + (Math.abs(pad.axes[1] || 0) > 0.3 ? pad.axes[1] : 0);
        if (dy) panel.scrollTop += dy * 14;
      }
      padRaf = requestAnimationFrame(poll);
    };
    padRaf = requestAnimationFrame(poll);
  };
  btn.addEventListener('click', open);
  window.addEventListener(
    'keydown',
    (e) => {
      if (ov && (e.key === 'Escape' || e.key === 'Backspace')) {
        e.stopPropagation();
        close();
      } else if (ov && (e.key === 'y' || e.key === 'Y')) {
        e.stopPropagation();
        ov.togglePage();
      }
    },
    true,
  );

  // some durante a partida (não cobre o placar) e volta nos menus
  game.events.on('step', () => {
    const inGame = game.scene.isActive('Game');
    const want = inGame ? 'none' : '';
    if (btn.style.display !== want) {
      btn.style.display = want;
      refresh();
    }
  });
  refresh();
}
