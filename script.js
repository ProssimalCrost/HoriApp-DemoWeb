{
// ---------- Dados fictícios ----------
const obras = [
  { id: 'o1', nome: 'Residencial Vila Verde', det: 'Construtora Alfa' },
  { id: 'o2', nome: 'Duplicação Rod. SP-101', det: 'Consórcio Via Norte' },
  { id: 'o3', nome: 'Galpão Logístico Leste', det: 'Grupo Ômega' }
];
const maqs = [
  { id: 'm1', nome: 'Escavadeira CAT 320', det: 'EQ-014 · horímetro 4.521,3 h', hor: 4521.3 },
  { id: 'm2', nome: 'Retroescavadeira JCB 3CX', det: 'EQ-022 · horímetro 2.180,0 h', hor: 2180.0 },
  { id: 'm3', nome: 'Rolo Compactador Dynapac', det: 'EQ-031 · horímetro 980,5 h', hor: 980.5 },
  { id: 'm4', nome: 'Pá Carregadeira Volvo L60', det: 'EQ-040 · horímetro 3.310,8 h', hor: 3310.8 },
  { id: 'm5', nome: 'Motoniveladora CAT 140', det: 'EQ-051 · em manutenção', hor: 6120.0, manut: true }
];
const pessoas = [
  { id: 'p1', nome: 'Carlos Souza', det: 'Operador · Mat. 0142' },
  { id: 'p2', nome: 'Marcos Lima', det: 'Operador · Mat. 0157' },
  { id: 'p3', nome: 'Ana Ribeiro', det: 'Operadora · Mat. 0163' },
  { id: 'p4', nome: 'Eng. Paulo Mendes', det: 'Engenheiro / gestor' }
];
const ME = 'p1';
const H = 3600e3;
const TOL = 0.5;      // tolerância de divergência (h)
const ALMOCO = 1;     // intervalo obrigatório (h), aplicado em turnos > 6 h

const today = h => { const d = new Date(); d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return d; };
const daysAgo = (n, h) => { const d = today(h); d.setDate(d.getDate() - n); return d; };

const turnos = [
  { id: 't1', op: 'p2', maq: 'm2', obra: 'o2', ini: today(7), hi: 2180.0, status: 'run' },
  { id: 't2', op: 'p3', maq: 'm4', obra: 'o3', ini: daysAgo(1, 7), fim: daysAgo(1, 16), hi: 3302.8, hf: 3310.8, nota: 'Sem intercorrências.', status: 'wait' },
  { id: 't3', op: 'p2', maq: 'm3', obra: 'o1', ini: daysAgo(1, 7.5), fim: daysAgo(1, 17), hi: 970.0, hf: 980.5, nota: 'Vazamento leve no hidráulico.', falha: true, status: 'wait' },
  { id: 't4', op: 'p1', maq: 'm1', obra: 'o1', ini: daysAgo(1, 7), fim: daysAgo(1, 16.5), hi: 4513.0, hf: 4521.3, nota: 'Operação finalizada sem intercorrências.', status: 'ok' },
  { id: 't5', op: 'p1', maq: 'm1', obra: 'o2', ini: daysAgo(2, 7), fim: daysAgo(2, 16), hi: 4505.0, hf: 4513.0, nota: '', status: 'ok' },
  { id: 't6', op: 'p3', maq: 'm4', obra: 'o3', ini: daysAgo(2, 7), fim: daysAgo(2, 15), hi: 3295.8, hf: 3302.8, nota: '', status: 'ok' },
  { id: 't7', op: 'p1', maq: 'm3', obra: 'o3', ini: daysAgo(3, 8), fim: daysAgo(3, 14), hi: 964.0, hf: 970.0, nota: '', status: 'ok' }
];
turnos.forEach(calc);

const feed = [
  { tipo: 'ini', txt: 'Marcos Lima iniciou turno', sub: 'Retroescavadeira JCB 3CX · Duplicação Rod. SP-101', t: today(7) },
  { tipo: 'al', txt: 'Falha registrada por Marcos Lima', sub: 'Rolo Compactador Dynapac · vazamento leve no hidráulico', t: daysAgo(1, 17) },
  { tipo: 'fim', txt: 'Ana Ribeiro encerrou turno', sub: 'Pá Carregadeira Volvo L60 · Galpão Logístico Leste', t: daysAgo(1, 16) }
];

// ---------- Utilidades ----------
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const byId = (arr, id) => arr.find(x => x.id === id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const hora = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const quando = d => {
  const diff = Math.round((today(0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  return diff <= 0 ? `hoje, ${hora(d)}` : diff === 1 ? `ontem, ${hora(d)}` : `${d.toLocaleDateString('pt-BR')} ${hora(d)}`;
};

let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 3500);
}

// RF03 + matriz de validação
function calc(t) {
  if (!t.fim) return t;
  t.bruta = (t.fim - t.ini) / H;
  t.liq = t.bruta > 6 ? t.bruta - ALMOCO : t.bruta;
  t.cons = t.hf - t.hi;
  t.dif = Math.abs(t.cons - t.liq);
  if (t.status !== 'ok' && t.dif > TOL) t.status = 'bad';
  return t;
}

// ---------- Alternância de visão ----------
$$('.switch button').forEach(b => b.addEventListener('click', () => {
  $$('.switch button').forEach(x => x.setAttribute('aria-selected', x === b));
  $('#view-op').hidden = b.dataset.view !== 'op';
  $('#view-eng').hidden = b.dataset.view !== 'eng';
  if (b.dataset.view === 'eng') renderEng();
}));

// =====================================================
// FUNCIONÁRIO
// =====================================================
let atual = null;       // turno em andamento do operador
let skip = 0;           // horas simuladas
let fotos = {};
let online = true;
let fila = [];          // registros guardados offline
let tick;

const telas = ['s-inicio', 's-ativo', 's-fecha', 's-ok', 's-hist'];
function tela(id) { telas.forEach(s => { $('#' + s).hidden = s !== id; }); }

function fillSelects() {
  $('#f-obra').innerHTML = '<option value="">Selecione a obra</option>' +
    obras.map(o => `<option value="${o.id}">${esc(o.nome)} · ${esc(o.det)}</option>`).join('');
  // RF01: máquina em uso ou em manutenção não pode ser alocada
  $('#f-maq').innerHTML = '<option value="">Selecione o equipamento</option>' +
    maqs.map(m => {
      const uso = turnos.find(t => t.maq === m.id && t.status === 'run');
      const motivo = m.manut ? ' (em manutenção)' : uso ? ` (em uso por ${byId(pessoas, uso.op).nome})` : '';
      return `<option value="${m.id}" ${motivo ? 'disabled' : ''}>${esc(m.nome)}${esc(motivo)}</option>`;
    }).join('');
}

$('#f-maq').addEventListener('change', e => {
  const m = byId(maqs, e.target.value);
  $('#f-hi').value = m ? m.hor : '';
});

// Foto simulada (RF04: só câmera; aqui geramos uma imagem do "painel")
function tirarFoto(tipo) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 110;
  const g = c.getContext('2d');
  g.fillStyle = '#121416'; g.fillRect(0, 0, 360, 110);
  g.fillStyle = '#2a2e33'; g.fillRect(70, 22, 220, 54);
  g.fillStyle = '#7cff9a'; g.font = 'bold 34px monospace'; g.textAlign = 'center';
  const v = tipo === 'ini' ? $('#f-hi').value : $('#f-hf').value;
  g.fillText(v ? Number(v).toFixed(1).padStart(7, '0') : '----.-', 180, 62);
  g.fillStyle = '#ffc20e'; g.font = '12px sans-serif'; g.textAlign = 'left';
  g.fillText('📷 ' + new Date().toLocaleString('pt-BR') + ' · câmera', 10, 100);
  fotos[tipo] = c.toDataURL('image/jpeg', 0.6);
  const box = $(tipo === 'ini' ? '#ph-ini' : '#ph-fim');
  box.classList.add('ok');
  box.querySelector('.shot').style.backgroundImage = `url(${fotos[tipo]})`;
  box.querySelector('.cam').textContent = 'Tirar outra foto';
}
$$('.cam').forEach(b => b.addEventListener('click', () => tirarFoto(b.dataset.photo)));

function resetFoto(tipo) {
  delete fotos[tipo];
  const box = $(tipo === 'ini' ? '#ph-ini' : '#ph-fim');
  box.classList.remove('ok');
  box.querySelector('.cam').textContent = tipo === 'ini' ? 'Tirar foto do horímetro' : 'Tirar foto de fechamento';
}

$('#s-inicio').addEventListener('submit', e => {
  e.preventDefault();
  const obra = $('#f-obra').value, maq = $('#f-maq').value, hi = parseFloat($('#f-hi').value);
  const erro = !obra ? 'Selecione a obra.' : !maq ? 'Selecione o equipamento.' :
    isNaN(hi) ? 'Informe o horímetro inicial.' : !fotos.ini ? 'Tire a foto do horímetro para iniciar.' : '';
  $('#e-inicio').textContent = erro;
  if (erro) return;
  skip = 0;
  atual = { id: 't' + Date.now(), op: ME, maq, obra, ini: new Date(), hi, status: 'run' };
  turnos.unshift(atual);
  evento('ini', 'Carlos Souza iniciou turno', `${byId(maqs, maq).nome} · ${byId(obras, obra).nome}`);
  showAtivo();
});

function decorrido() { return (Date.now() + skip * H - atual.ini) / H; }
function infoTurno(extra = []) {
  const rows = [
    ['Obra', byId(obras, atual.obra).nome],
    ['Máquina', byId(maqs, atual.maq).nome],
    ['Início', hora(atual.ini)],
    ['Horímetro inicial', num(atual.hi) + ' h'],
    ...extra
  ];
  return rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
}

function showAtivo() {
  tela('s-ativo');
  $('#ativo-info').innerHTML = infoTurno();
  clearInterval(tick);
  const upd = () => {
    const s = Math.floor(decorrido() * 3600);
    $('#clock').textContent = [s / 3600, (s % 3600) / 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  };
  upd();
  tick = setInterval(upd, 1000);
}

$('#btn-skip').addEventListener('click', () => { skip += 1; showAtivo(); });

$('#btn-fechar').addEventListener('click', () => {
  tela('s-fecha');
  const bruta = decorrido();
  const liq = bruta > 6 ? bruta - ALMOCO : bruta;
  $('#fecha-info').innerHTML = infoTurno([['Tempo decorrido', hm(bruta)], ['Horas líquidas', hm(liq)]]);
  $('#f-hf').value = '';
  $('#f-hf').placeholder = `Mínimo ${num(atual.hi)}`;
  $('#e-fecha').textContent = '';
  resetFoto('fim');
});

$('#btn-voltar').addEventListener('click', showAtivo);

$('#s-fecha').addEventListener('submit', e => {
  e.preventDefault();
  const hf = parseFloat($('#f-hf').value);
  // RF02 e RF04
  const erro = isNaN(hf) ? 'Informe o horímetro final.' :
    hf < atual.hi ? `O horímetro final não pode ser menor que o inicial (${num(atual.hi)} h).` :
    !fotos.fim ? 'A foto de fechamento é obrigatória para concluir.' : '';
  $('#e-fecha').textContent = erro;
  if (erro) return;
  clearInterval(tick);
  Object.assign(atual, {
    fim: new Date(Date.now() + skip * H), hf,
    nota: $('#f-nota').value.trim() || 'Operação finalizada sem intercorrências.',
    falha: $('#f-falha').checked, status: 'wait'
  });
  calc(atual);
  byId(maqs, atual.maq).hor = hf;
  const m = byId(maqs, atual.maq).nome, o = byId(obras, atual.obra).nome;
  evento('fim', 'Carlos Souza encerrou turno', `${m} · ${o} · ${hm(atual.liq)} líquidas`);
  if (atual.falha) evento('al', 'Falha registrada por Carlos Souza', `${m} · ${atual.nota}`);
  if (atual.status === 'bad') evento('al', 'Divergência de horímetro', `${m} · horímetro ${num(atual.cons)} h x cronômetro ${num(atual.liq)} h`);

  $('#ok-info').innerHTML = infoTurno([
    ['Horímetro final', num(hf) + ' h'],
    ['Horas líquidas', hm(atual.liq)],
    ['Consumo horímetro', num(atual.cons) + ' h']
  ]);
  tela('s-ok');
  atual = null;
  $('#f-nota').value = '';
  $('#f-falha').checked = false;
});

$('#btn-novo').addEventListener('click', novoTurno);
function novoTurno() {
  resetFoto('ini');
  fillSelects();
  $('#f-hi').value = '';
  $('#e-inicio').textContent = '';
  tela('s-inicio');
}

// Histórico local
const tagTxt = { run: 'Em andamento', wait: 'Aguardando aprovação', bad: 'Divergência', ok: 'Consolidado' };
$('#btn-hist').addEventListener('click', () => {
  $('#hist-list').innerHTML = turnos.filter(t => t.op === ME).map(t => `
    <li><div>${esc(byId(maqs, t.maq).nome)}<small>${esc(byId(obras, t.obra).nome)} · ${esc(quando(t.ini))}</small></div>
    <div style="text-align:right"><b>${t.fim ? hm(t.liq) : '—'}</b><br><span class="tag ${t.status}">${tagTxt[t.status]}</span></div></li>`).join('');
  tela('s-hist');
});
$('#btn-hist-back').addEventListener('click', () => atual ? showAtivo() : novoTurno());

// Modo offline (toque no indicador de rede)
$('#net').addEventListener('click', () => {
  online = !online;
  $('#net').textContent = online ? '● Online' : '● Sem sinal';
  $('#net').classList.toggle('off', !online);
  if (online && fila.length) {
    fila.forEach(ev => feed.unshift(ev));
    toast(`${fila.length} registro(s) sincronizado(s) com o escritório.`);
    fila = [];
  } else if (!online) {
    toast('Sem sinal: os registros ficam salvos no celular e sincronizam depois.');
  }
});
$('#net').style.cursor = 'pointer';
$('#net').title = 'Toque para simular perda de sinal';

// RF05: notificação ao gestor
function evento(tipo, txt, sub) {
  const ev = { tipo, txt, sub, t: new Date(), novo: true };
  if (online) { feed.unshift(ev); toast('Notificação enviada ao engenheiro: ' + txt); }
  else fila.push(ev);
}

// =====================================================
// ENGENHEIRO
// =====================================================
$$('.subnav button').forEach(b => b.addEventListener('click', () => {
  $$('.subnav button').forEach(x => x.classList.toggle('on', x === b));
  $$('.sec').forEach(s => { s.hidden = s.id !== 'sec-' + b.dataset.sec; });
  renderEng();
}));

function renderEng() {
  const run = turnos.filter(t => t.status === 'run').length;
  const pend = turnos.filter(t => t.status === 'wait' || t.status === 'bad');
  const alertas = feed.filter(f => f.tipo === 'al');
  const horas = turnos.filter(t => t.fim).reduce((s, t) => s + t.liq, 0);
  $('#b-pend').textContent = pend.length || '';

  $('#kpis').innerHTML = [
    [maqs.filter(m => !m.manut).length + '/' + maqs.length, 'Máquinas ativas'],
    [run, 'Operações em andamento'],
    [alertas.length, 'Alertas pendentes', 'alert'],
    [Math.round(horas) + ' h', 'Horas líquidas no mês']
  ].map(([v, l, c]) => `<div class="kpi ${c || ''}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');

  const li = f => `<li class="${f.novo ? 'new' : ''}"><i class="${f.tipo}"></i><div>${esc(f.txt)}<small>${esc(f.sub)}</small></div><time>${esc(quando(f.t))}</time></li>`;
  $('#feed').innerHTML = feed.filter(f => f.tipo !== 'al').map(li).join('') || '<li>Nenhuma operação.</li>';
  $('#alerts').innerHTML = alertas.map(li).join('') || '<li>Nenhum alerta.</li>';
  feed.forEach(f => { f.novo = false; });

  // Tabela de turnos
  $('#t-turnos').innerHTML = turnos.map(t => `<tr>
    <td data-l="Operador">${esc(byId(pessoas, t.op).nome)}</td>
    <td data-l="Máquina">${esc(byId(maqs, t.maq).nome)}</td>
    <td data-l="Obra">${esc(byId(obras, t.obra).nome)}</td>
    <td data-l="Líquidas">${t.fim ? hm(t.liq) : '—'}</td>
    <td data-l="Horímetro">${t.fim ? num(t.cons) + ' h' : num(t.hi) + ' → …'}</td>
    <td data-l="Situação"><span class="tag ${t.status}">${tagTxt[t.status]}</span>${t.falha ? ' <span class="tag bad">Falha</span>' : ''}</td>
    <td>${t.status === 'wait' || t.status === 'bad' ? `<button class="go small-btn" data-aprova="${t.id}">Aprovar</button>` : ''}</td>
  </tr>`).join('');

  renderCad();
  renderRel();
}

$('#t-turnos').addEventListener('click', e => {
  const id = e.target.dataset.aprova;
  if (!id) return;
  const t = byId(turnos, id);
  t.status = 'ok';
  toast(`Turno de ${byId(pessoas, t.op).nome} consolidado.`);
  renderEng();
});

// Cadastros
let cadAtual = 'maq';
const cadMap = { maq: [maqs, 'Máquinas', 'Modelo', 'Código / horímetro'], obra: [obras, 'Clientes / obras', 'Obra', 'Cliente'], pes: [pessoas, 'Pessoas', 'Nome', 'Função'] };
$$('#cad-tabs button').forEach(b => b.addEventListener('click', () => {
  cadAtual = b.dataset.cad;
  $$('#cad-tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#cad-form').hidden = true;
  renderCad();
}));
function renderCad() {
  const [arr, titulo, a, b] = cadMap[cadAtual];
  $('#cad-title').textContent = titulo;
  $('#cad-a').placeholder = a;
  $('#cad-b').placeholder = b;
  $('#cad-list').innerHTML = arr.map(x => `<li><div>${esc(x.nome)}<small>${esc(x.det)}</small></div><button class="ghost small-btn" type="button" data-edit="${x.id}">Editar</button></li>`).join('');
}
$('#btn-add').addEventListener('click', () => {
  $('#cad-form').dataset.edit = '';
  $('#cad-a').value = ''; $('#cad-b').value = '';
  $('#cad-form').hidden = false;
  $('#cad-a').focus();
});
$('#cad-list').addEventListener('click', e => {
  const id = e.target.dataset.edit;
  if (!id) return;
  const x = byId(cadMap[cadAtual][0], id);
  $('#cad-form').dataset.edit = id;
  $('#cad-a').value = x.nome; $('#cad-b').value = x.det;
  $('#cad-form').hidden = false;
  $('#cad-a').focus();
});
$('#cad-form').addEventListener('submit', e => {
  e.preventDefault();
  const nome = $('#cad-a').value.trim(), det = $('#cad-b').value.trim();
  if (!nome) { $('#cad-a').focus(); return; }
  const arr = cadMap[cadAtual][0], id = $('#cad-form').dataset.edit;
  if (id) Object.assign(byId(arr, id), { nome, det });
  else arr.push({ id: cadAtual + Date.now(), nome, det, hor: 0 });
  $('#cad-form').hidden = true;
  toast(id ? 'Cadastro atualizado.' : 'Cadastro incluído.');
  renderCad();
  fillSelects();
});

// Relatórios
function renderRel() {
  const grp = $('#r-grp').value;
  const key = { obra: ['obra', obras], maq: ['maq', maqs], op: ['op', pessoas] }[grp];
  const tot = {};
  turnos.filter(t => t.fim).forEach(t => { tot[t[key[0]]] = (tot[t[key[0]]] || 0) + t.liq; });
  const rows = Object.entries(tot).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(r => r[1]), 1);
  $('#r-bars').innerHTML = rows.map(([id, h]) => `<div class="bar"><span>${esc(byId(key[1], id).nome)}</span><div><span style="width:${(h / max) * 100}%"></span></div><b>${hm(h)}</b></div>`).join('') || '<p class="muted">Sem turnos encerrados.</p>';
  $('#r-msg').textContent = '';
}
$('#r-grp').addEventListener('change', renderRel);
$('#r-per').addEventListener('change', renderRel);
$('#btn-exp').addEventListener('click', () => {
  $('#r-msg').textContent = `Relatório de ${$('#r-per').value}, agrupado por ${$('#r-grp').selectedOptions[0].text.toLowerCase()}, seria gerado aqui para folha de pagamento e faturamento (simulação).`;
});

// Início
fillSelects();
renderEng();
}
