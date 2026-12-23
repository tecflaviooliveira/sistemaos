const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const registrationDialog = document.querySelector('#registration-dialog');
const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' });
const longDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
const timeFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const safe = value => String(value ?? '').replace(/[&<>"']/g, chr => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[chr]);
const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
const matches = (query, values) => normalize(values.join(' ')).includes(normalize(query));
const money = value => moneyFormat.format((value ?? 0) / 100);
const cents = value => Math.round(Number(value || 0) * 100);
const date = value => value ? shortDate.format(new Date(value.length === 10 ? `${value}T12:00:00-03:00` : value)).replace('.', '') : '—';
const timestamp = value => value ? timeFormat.format(new Date(value)) : '—';
const dateText = value => longDate.format(new Date(`${value}T12:00:00-03:00`));
const addCalendarDays = (value, days) => {
  const [year, month, day] = value.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}-${String(result.getUTCDate()).padStart(2, '0')}`;
};
const warrantyDate = record => record.finalizedAt ? addCalendarDays(localDay(record.finalizedAt), 90) : '';
const warrantyTitle = 'TERMO DE GARANTIA:';
const warrantyLines = [
  '* Garantia de 90 dias do serviço executado, peça ou equipamento vendido .',
  '* Garantia não se estende a cartuchos e nem a mal uso do clientes .',
  '* Toda garantia será coberta no endereço da loja.'
];
const warrantyFooter = `<footer class="warranty-terms full"><strong>${warrantyTitle}</strong>${warrantyLines.map(safe).join('<br>')}</footer>`;
const icon = name => `<i class="ph ph-${name}" aria-hidden="true"></i>`;
const brandCaption = (name = shopData().companyName) => name?.trim() || 'Assistência Técnica';
function brandMarkup(logo = state?.branding?.find(item => item.id === 'primary')?.logo ?? '', companyName) {
  return `<div class="brand"><span class="brand-icon ${logo ? 'has-logo' : ''}">${logo ? `<img class="brand-logo" src="${safe(logo)}" alt="Logomarca">` : icon('printer')}</span><span class="brand-desc">${safe(brandCaption(companyName))}</span></div>`;
}

const shopData = () => state?.branding?.find(row => row.id === 'primary') ?? {};
function shopLines() {
  const {address, city, phone, cnpj} = shopData();
  return [[address, city].filter(Boolean).join(' - '),
    [phone && 'Tel. ' + phone, cnpj && 'CNPJ ' + cnpj].filter(Boolean).join('   |   ')].filter(Boolean);
}
function shopHeader() {
  const lines = shopLines();
  return lines.length ? `<div style="font-size:10pt;line-height:1.45;overflow-wrap:anywhere;margin-bottom:8px">${lines.map(safe).join('<br>')}</div>` : '';
}

function serviceOrderBrandMarkup(item, label = 'Ordem de serviço') {
  return `<div class="service-order-brand">${brandMarkup()}<div class="service-order-brand-reference"><span>${safe(label)}</span><strong>${safe(orderNumber(item))}</strong></div></div>${label === "Recibo de pagamento" ? "" : shopHeader()}`;
}

const navigation = [
  { label: 'Operação', pages: [
    ['overview', 'Visão geral', 'squares-four'], ['orders', 'Ordens de serviço', 'clipboard-text'],
    ['clients', 'Clientes', 'users'], ['equipment', 'Equipamentos', 'printer'], ['stock', 'Peças e estoque', 'package']
  ] },
  { label: 'Gestão', pages: [
    ['agenda', 'Visita Técnica', 'calendar-blank'], ['contracts', 'Contratos e garantia', 'shield-check'],
    ['finance', 'Financeiro', 'wallet'], ['reports', 'Relatórios', 'chart-bar'], ['branding', 'Logomarca', 'image'],
    ['users', 'Usuários', 'user-gear'], ['connections', 'Google Drive', 'cloud-arrow-up']
  ] }
];
const pageInfo = new Map(navigation.flatMap(group => group.pages).map(page => [page[0], page]));
// Os números são persistidos e sincronizados. A sequência visual é independente.
const stageOrder = [0, 1, 2, 7, 4, 9, 8, 5, 6];
const openStages = stageOrder.filter(stage => stage !== 5 && stage !== 6);
const readyForPickup = stage => [4, 8, 9].includes(stage);
const palette = ['#ed8381', '#9783ed', '#e8aa52', '#40a8b8', '#7192e8', '#42b692', '#bd7c46', '#357787'];
let state;
let version;
let meta;
let sessionUser;
let managedUsers = [];
let page = 'overview';
let mobile = false;
let dragged = '';
let submitting = false;
let pendingCompletion = null;
let pendingDocumentShare = null;
let searchReturn;
let installingDrive = new URLSearchParams(location.search).get('setup') === 'drive'
  || (location.hash === '#connections' && sessionStorage.getItem('setup-drive') === '1');
if (installingDrive) sessionStorage.setItem('setup-drive', '1');
const filters = { overview: { query: '', stage: '', view: 'list' }, orders: { query: '', stage: '', view: 'list' } };

const client = id => state.clients.find(record => record.id === id);
const equipment = id => state.equipment.find(record => record.id === id);
const order = id => state.orders.find(record => record.id === id);
const model = item => item && `${item.brand} ${item.model}`;
const orderNumber = record => `OS-${record.number}`;
const total = record => record.labor + record.budget.reduce((sum, line) => sum + line.price * line.quantity, 0);
const initials = value => value.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
const stageChip = stage => `<span class="chip stage-${stage}">${safe(meta.stages[stage])}</span>`;
const chip = (label, color) => `<span class="chip stage-${color}">${safe(label)}</span>`;
const hasLowStock = item => item.amount <= item.minimum;
const currencyField = value => ((value ?? 0) / 100).toFixed(2);
const publicLink = record => `${meta.publicOrigin}/acompanhar/${record.token}`;
const avatar = (value, index = 0) => `<span class="avatar ${['', 'blue', 'green', 'rose', 'gold'][index % 5]}" aria-hidden="true">${safe(initials(value))}</span>`;

function button(label, action, { glyph = '', css = '', id = '', extra = '', type = 'button' } = {}) {
  return `<button type="${type}" class="button ${css}" data-action="${action}" data-id="${safe(id)}" ${extra}>${glyph ? icon(glyph) : ''}${safe(label)}</button>`;
}

function iconButton(label, action, glyph, id = '', extra = '') {
  return `<button type="button" class="icon-button" title="${safe(label)}" aria-label="${safe(label)}" data-action="${action}" data-id="${safe(id)}" ${extra}>${icon(glyph)}</button>`;
}

const empty = (title, message = '', glyph = 'tray') => `<div class="empty">${icon(glyph)}<strong>${safe(title)}</strong>${message ? `<span>${safe(message)}</span>` : ''}</div>`;
const searchField = (key, value, placeholder) => `<label class="input-with-icon">${icon('magnifying-glass')}<input type="search" data-filter="${key}" value="${safe(value)}" aria-label="${safe(placeholder)}" placeholder="${safe(placeholder)}"></label>`;

function renderShell() {
  const active = state.orders.filter(item => openStages.includes(item.stage)).length;
  const alerts = state.stock.filter(hasLowStock).length;
  app.innerHTML = `<div class="shell">
    <button type="button" class="mobile-shade ${mobile ? 'open' : ''}" data-action="menu" aria-label="Fechar menu"></button>
    <aside class="sidebar ${mobile ? 'mobile-open' : ''}" aria-label="Menu principal">${brandMarkup()}
      <nav class="navigation">${navigation.map(group => {
        const pages = group.pages.filter(([id]) => id !== 'connections' || meta?.driveAvailable).filter(([id]) => sessionUser?.role === 'admin' || !['finance', 'reports', 'users', 'branding', 'connections'].includes(id));
        return pages.length ? `<div class="nav-group"><span class="nav-label">${group.label}</span>${pages.map(([id, label, glyph]) =>
          `<button class="nav-link" type="button" data-action="navigate" data-id="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></button>`).join('')}</div>` : '';
      }).join('')}
      </nav>
      <div class="side-footer"><div class="workspace-user">${avatar(sessionUser?.username || 'Usuário')}<div><strong>${safe(sessionUser?.username || 'Usuário')}</strong><small>${sessionUser?.role === 'admin' ? 'Administrador' : 'Técnico'}</small></div>${button('Sair', 'logout', { css: 'plain' })}</div></div>
    </aside>
    <main class="main">
      <header class="topbar"><div class="breadcrumb">
        <button type="button" class="icon-button menu-toggle" data-action="menu" aria-label="Abrir menu" aria-expanded="${mobile}">${icon('list')}</button>
        <span class="desktop-crumb">Área de trabalho</span><span class="desktop-crumb">${icon('caret-right')}</span>
        <span class="crumb-current">${pageInfo.get(page)[1]}</span>
      </div><div class="top-actions">
        <button class="global-search" type="button" data-action="search" aria-label="Buscar no sistema">${icon('magnifying-glass')}<span>Buscar no sistema</span><kbd>Ctrl K</kbd></button>
        <button type="button" class="icon-button" data-action="activity" aria-label="Atividade e alertas${alerts ? ` (${alerts} itens abaixo do mínimo)` : ''}" title="Atividade e alertas">${icon('bell')}${alerts ? '<span class="notification-dot"></span>' : ''}</button>
      </div></header>
      <div class="content" id="content">${renderPage(active)}</div>
    </main>
  </div>`;
}

function heading(title, subtitle, actions = '', eyebrow = '') {
  return `<div class="page-heading"><div>${eyebrow ? `<div class="eyebrow">${icon('calendar-blank')}${safe(eyebrow)}</div>` : ''}<h1>${safe(title)}</h1><p>${safe(subtitle)}</p></div><div class="heading-actions">${actions}</div></div>`;
}

const panelHead = (title, subtitle, actions = '') => `<div class="panel-heading"><div><h2>${safe(title)}</h2>${subtitle ? `<p>${safe(subtitle)}</p>` : ''}</div>${actions}</div>`;
const textButton = (label, action, id = '') => `<button class="text-button" type="button" data-action="${action}" data-id="${safe(id)}">${safe(label)}</button>`;
const eyeButton = () => `<button type="button" class="cash-eye" aria-label="Mostrar valor" title="Mostrar valor" aria-pressed="false">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="cash-slash" d="M3 3L21 21"/>
  </svg></button>`;
const maskText = formatted => `<span class="cash"><span class="cash-mask">R$ ••••</span><span class="cash-value">${safe(formatted)}</span></span>`;
document.addEventListener('click', event => {
  const eye = event.target.closest('.cash-eye');
  if (!eye) return;
  event.preventDefault();
  event.stopPropagation();
  const box = eye.parentElement;
  const visible = box.classList.toggle('cash-open');
  eye.setAttribute('aria-pressed', String(visible));
  eye.title = visible ? 'Ocultar valor' : 'Mostrar valor';
  eye.setAttribute('aria-label', eye.title);
}, true);

const metric = (label, value, note, glyph, theme = '', action = '', id = '') => {
  const tag = action ? 'button' : 'div';
  const financial = page === "overview" && String(value).startsWith("R$");
  const card = `<${tag} class="metric" ${action ? `type="button" data-action="${action}" data-id="${safe(id)}"` : ''}>
    <span class="metric-top"><span class="metric-symbol ${theme}">${icon(glyph)}</span></span>
    <span class="metric-label">${safe(label)}</span><strong class="metric-value">${financial ? maskText(value) : safe(value)}</strong>
    <span class="metric-note">${safe(note)}</span></${tag}>`;
  return financial ? `<div class="cash-card">${card}${eyeButton()}</div>` : card;
};

function ordersMetric(active) {
  const pending = state.orders.filter(item => item.stage === 2 && !item.approval).length;
  const ready = state.orders.filter(item => readyForPickup(item.stage)).length;
  const month = meta.today.slice(0,7);
  const summary = financeSummary(month+'-01', month+'-31', true);
  return `<div class="metric-grid finance-grid">
    ${metric('OS em aberto', active, 'Em acompanhamento', 'clipboard-text', '', 'orders-filter', 'open')}
    ${metric('Aguardando aprovação', pending, 'Orçamentos enviados', 'hourglass-medium', 'amber', 'orders-filter', 'approval')}
    ${metric('Prontas para retirada', ready, 'Serviços concluídos', 'check-circle', 'teal', 'orders-filter', 'pickup')}
    ${sessionUser?.role === 'admin' ? financeMetrics(summary,true) : ''}
  </div>`;
}

function distribution(active) {
  const counts = openStages.map(stage => ({
    label: meta.stages[stage], count: state.orders.filter(item => item.stage === stage).length
  }));
  let end = 0;
  const segments = counts.map(({ count }, i) => {
    const start = end;
    end += active ? count / active * 100 : 0;
    return `${palette[i]} ${start}% ${end}%`;
  });
  return `<section class="panel">
    ${panelHead('Fila de atendimento', 'Distribuição das ordens em aberto')}
    <div class="distribution-layout"><div class="donut-flex"><div class="donut" style="--segments:${active ? segments.join(',') : '#edeef6 0% 100%'}" aria-hidden="true"><div class="donut-label"><strong>${active}</strong><span>OS em aberto</span></div></div></div>
      <ul class="legend">${counts.map(({ label, count }, i) => `<li><span class="legend-dot" style="color:${palette[i]}"></span><span>${safe(label)}</span><strong>${count}</strong></li>`).join('')}</ul></div>
  </section>`;
}

function stockSummary() {
  const low = state.stock.filter(hasLowStock);
  return `<section class="panel">
    ${panelHead('Alerta de estoque', low.length ? `${low.length} ${low.length === 1 ? 'item no mínimo ou abaixo' : 'itens no mínimo ou abaixo'}` : 'Todos os itens acima do mínimo', textButton('Ver estoque', 'navigate', 'stock'))}
    <div class="stock-summary">${low.slice(0, 3).map(item => `<button type="button" class="stock-line" data-action="edit-stock" data-id="${safe(item.id)}">
      <span class="stock-symbol">${icon('package')}</span><span><strong>${safe(item.name)}</strong><small>Mínimo de ${item.minimum} un.</small></span>${chip(`${item.amount} un.`, 2)}
    </button>`).join('')}</div>
  </section>`;
}

function dashboard(active) {
  return `${heading('Visão geral', 'Acompanhe as ordens e o dia a dia da sua assistência.', button('Nova ordem de serviço', 'new-order', { glyph: 'plus', css: 'primary' }), dateText(meta.today))}
    ${ordersMetric(active)}
    ${distribution(active)}
    ${stockSummary()}`;
}

function orderToolbar(key) {
  const item = filters[key];
  return `<div class="toolbar ${key === 'overview' ? 'dashboard-toolbar' : ''}">
    <div class="toolbar-group">${searchField(key, item.query, key === 'overview' ? 'Buscar OS ou visita…' : 'Buscar OS…')}
      <select data-filter="stage" aria-label="Filtrar por status">
        <option value="">Todos os status</option><option value="open" ${item.stage === 'open' ? 'selected' : ''}>Em aberto</option><option value="approval" ${item.stage === 'approval' ? 'selected' : ''}>Orçamentos pendentes</option>
        <option value="pickup" ${item.stage === 'pickup' ? 'selected' : ''}>Prontas para retirada</option>
        ${key === 'overview' ? `<option value="scheduled" ${item.stage === 'scheduled' ? 'selected' : ''}>Agendada</option>` : ''}
        ${stageOrder.map(i => `<option value="${i}" ${item.stage === String(i) ? 'selected' : ''}>${safe(meta.stages[i])}</option>`).join('')}
      </select>
    </div>
    <div class="segments" aria-label="Visualização">
      <button type="button" data-action="view" data-id="list" aria-pressed="${item.view === 'list'}">${icon('list-bullets')}Lista</button>
      <button type="button" data-action="view" data-id="kanban" aria-pressed="${item.view === 'kanban'}">${icon('columns')}Kanban</button>
    </div>
  </div>`;
}

function orderMatch(item, { stage, query }) {
  if (stage === 'open' && !openStages.includes(item.stage)) return false;
  if (stage === 'pickup' && !readyForPickup(item.stage)) return false;
  if (stage === 'approval' && (item.stage !== 2 || item.approval)) return false;
  if (stage && !['open', 'approval', 'pickup'].includes(stage) && item.stage !== Number(stage)) return false;
  const machine = equipment(item.equipmentId);
  return matches(query, [orderNumber(item), model(machine), machine.serial, client(item.clientId).name, item.issue, item.technician]);
}

function orderDisplay(key) {
  if (key !== 'overview') return orderResults(key);
  const {stage,query}=filters[key];
  if (stage && !['open','scheduled'].includes(stage)) return orderResults(key);
  const visits=state.visits.filter(v=>v.status==='Agendada').map(v=>({
    v, name:client(v.clientId).name, machine:v.equipmentId ? model(equipment(v.equipmentId)) : ''
  })).filter(({v,name,machine})=>matches(query,[name,machine,v.technician,v.address,v.date,date(v.date),v.time,'Visita Agendada']))
    .sort((a,b)=>(a.v.date+a.v.time).localeCompare(b.v.date+b.v.time));
  if (!visits.length) return stage==='scheduled' ? empty('Nenhuma visita agendada','Confira a agenda ou ajuste a busca.') : orderResults(key);
  const scheduled = `<section class="scheduled-visits" aria-label="Visitas agendadas">${visits.map(({v,name,machine})=>
    `<div class="scheduled-entry"><button type="button" class="scheduled-visit" data-action="edit-visit" data-id="${safe(v.id)}">
      <span class="visit-when">${icon('calendar-blank')}<span>Visita · ${safe(date(v.date))} às ${safe(v.time)}</span></span>
      <span class="visit-info"><strong>${safe(name)}</strong><small>${safe([machine,v.technician].filter(Boolean).join(' · '))}</small></span>
      ${chip('Agendada','scheduled')}
    </button>${visitMenu(v)}</div>`).join('')}</section>`;
  return scheduled + (stage==='scheduled' || !state.orders.some(o=>orderMatch(o,filters[key])) ? '' : orderResults(key));
}

function orderStep(item) {
  const next = [0, 1].includes(item.stage) ? ['Aprovar',7] : item.stage === 7 ? ['Fechar',9] :
    readyForPickup(item.stage) ? ['Concluído',5] : null;
  return next ? button(next[0], 'advance-order', {id:item.id, glyph:'check', css:'small', extra:'data-next="'+next[1]+'"' + (next[1] === 5 ? ' title="Concluir e registrar o recebimento do saldo pendente"' : '')}) : '';
}

function orderResults(key) {

  const { view, stage } = filters[key];
  const records = state.orders.filter(item => orderMatch(item, filters[key])).sort((a, b) => b.number - a.number);
  if (view === 'kanban') return `<div class="kanban" aria-label="Quadro de ordens">${stageOrder.map(i => {
    const label = meta.stages[i];
    if (stage && !records.some(item => item.stage === i) && stage !== String(i)) return '';
    const group = records.filter(item => item.stage === i);
    return `<section class="kanban-col" data-stage="${i}" aria-label="${safe(label)}"><div class="kanban-heading">${stageChip(i)}<strong>${group.length}</strong></div>
      ${group.length ? group.map(item => `<button type="button" class="kanban-card" draggable="true" data-action="open-order" data-id="${safe(item.id)}">
        <span class="kanban-id"><span class="row-id">#${item.number}</span>${item.priority !== 'Normal' ? chip(item.priority, 3) : ''}</span>
        <strong>${safe(model(equipment(item.equipmentId)))}</strong><small>${safe(client(item.clientId).name)}</small><small>Previsão ${date(item.due)}</small>
      </button>${orderStep(item)}`).join('') : '<p class="kanban-empty">Nenhuma ordem nesta etapa</p>'}
    </section>`;
  }).join('') || empty('Nenhuma ordem encontrada', 'Experimente ajustar a busca ou o filtro.')}</div>`;
  if (!records.length) return empty('Nenhuma ordem encontrada', 'Experimente ajustar a busca ou abra uma nova OS.', 'clipboard-text');
  const visible = key === 'overview' ? records.slice(0, 6) : records;
  return `<div class="table-wrap"><table class="compact"><thead><tr><th scope="col">OS</th><th scope="col">Equipamento</th><th scope="col" class="secondary-column">Cliente</th><th scope="col">Status</th><th scope="col">Previsão</th><th scope="col" aria-label="Ações"></th></tr></thead>
    <tbody>${visible.map(item => {
      const machine = equipment(item.equipmentId);
      const person = client(item.clientId);
      const late = item.due && item.due < meta.today && openStages.includes(item.stage) && !readyForPickup(item.stage);
      return `<tr data-action="open-order" data-id="${safe(item.id)}">
        <td><span class="row-id">#${item.number}</span></td><td><span class="row-name">${safe(machine.brand)} ${safe(machine.model)}</span><span class="row-secondary">${safe(machine.technology)}</span></td><td class="secondary-column">${safe(person.name)}</td>
        <td><div class="order-stage-cell">${stageChip(item.stage)}${orderStep(item)}</div></td><td class="${late ? 'danger-text' : 'muted'}">${date(item.due)}</td>
        <td class="record-actions">${sessionUser?.role === 'admin' ? recordMenu(`Opções da OS ${item.number}`, item.id, button('Excluir ordem', 'delete-order-prompt', { id: item.id, glyph: 'trash', css: 'record-menu-item', extra: 'role="menuitem"' })) : ''}</td>
      </tr>`;
    }).join('')}</tbody></table></div>
    <div class="list-footer"><span>Exibindo ${visible.length} de ${records.length} ${records.length === 1 ? 'ordem' : 'ordens'}</span>${key === 'overview' ? textButton('Todas as ordens', 'navigate', 'orders') : ''}</div>`;
}

function orderPage() {
  return `${heading('Ordens de serviço', 'Gerencie os atendimentos da triagem à entrega.', button('Nova ordem de serviço', 'new-order', { css: 'primary', glyph: 'plus' }))}
    <section class="panel is-interactive">${orderToolbar('orders')}<div id="order-display">${orderDisplay('orders')}</div></section>`;
}

async function api(route, body, method = 'POST') {
  const response = await fetch(route, body ? {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Não foi possível concluir a operação.'), { status: response.status });
  return result;
}

function toast(message, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'error' ? 'warning-circle' : 'check-circle')}<span>${safe(message)}</span>`;
  document.querySelector('#toasts').append(el);
  setTimeout(() => el.remove(), 4700);
}

function syncState(result) {
  state = result.state;
  document.title = brandCaption();
  version = result.version;
  if (result.meta) meta = result.meta;
  if (result.user) sessionUser = result.user;
}

async function execute(command, id, record, expected = version) {
  try {
    const response = await api('/api/actions', { command, id, record, version: expected });
    syncState(response);
    renderShell();
    return response.result;
  } catch (error) {
    if (error.status === 409) await refresh(true).catch(() => {});
    throw error;
  }
}

async function refresh(force = false) {
  const result = await api(force ? '/api/state' : `/api/state?since=${version}`);
  if (result.version !== version || force || meta.today !== result.meta.today || JSON.stringify(meta.drive) !== JSON.stringify(result.meta.drive)) {
    syncState({ state, ...result });
    renderShell();
  }
}

function go(target) {
  if (!pageInfo.has(target)) return;
  if (sessionUser?.role !== 'admin' && ['finance', 'reports', 'users', 'branding', 'connections'].includes(target)) target = 'overview';
  mobile = false;
  if (dialog.open) dialog.close();
  if (page !== target) window.scrollTo(0, 0);
  page = target;
  history.replaceState(null, '', target === 'overview' ? '/' : `/#${target}`);
  if (target === 'users') api('/api/auth/users').then(result => { managedUsers = result.users; renderShell(); }).catch(error => toast(error.message, 'error'));
  renderShell();
}

const dayFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
function localDay(value) {
  return dayFormatter.format(new Date(value));
}

const listSearch = {};
let financeFrom = '';
let financeTo = '';
let reportFrom = '';
let reportTo = '';

function visitMenu(item) {
  if (sessionUser?.role !== 'admin') return '';
  return recordMenu('Opções da visita de ' + client(item.clientId).name, item.id,
    button('Excluir ordem', 'delete-visit-prompt', { id:item.id, glyph:'trash', css:'record-menu-item', extra:'role="menuitem"' }));
}

function visitRowAttributes(item) {
  const action = item.finalizedAt ? 'visit-document' : 'edit-visit';
  const title = item.finalizedAt ? 'Abrir ' + orderNumber(item) : 'Abrir visita';
  return ` class="visit-row" tabindex="0" data-action="${action}" data-id="${safe(item.id)}" title="${safe(title)}"`;
}
document.addEventListener('keydown', event => {
  if (!event.target.matches('tr.visit-row') || !['Enter', ' '].includes(event.key)) return;
  event.preventDefault();
  if (!event.repeat) event.target.click();
});
const table = (headers, rows, title = 'Nenhum registro encontrado', visits = null) => rows.length ?
  `<div class="table-wrap"><table><thead><tr>${headers.map(label => `<th scope="col">${safe(label)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((row,index) => `<tr${visits ? visitRowAttributes(visits[index]) : ''}>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty(title);
const recordName = (name, sub = '') => `<strong class="row-name">${safe(name)}</strong>${sub ? `<small class="row-secondary">${safe(sub)}</small>` : ''}`;
const recordActions = (...children) => `<div class="record-actions">${children.join('')}</div>`;
const editIcon = (kind, id) => iconButton('Editar cadastro', `edit-${kind}`, 'pencil-simple', id);
const recordMenu = (label, id, options) => `<div class="record-menu-wrap">${iconButton(label, 'record-menu', 'dots-three', id, 'aria-haspopup="menu" aria-expanded="false"')}<div class="record-menu-popover" role="menu" hidden>${options}</div></div>`;
const alphabetic = (a, b) => a.name.localeCompare(b.name, 'pt-BR');

const directorySpecs = {
  clients: ['Clientes', 'Gerencie os dados de contato, endereço e faturamento dos clientes.', 'Novo cliente', 'client', 'Buscar por nome, CPF ou CNPJ…'],
  equipment: ['Equipamentos', 'Consulte a ficha da impressora e seu histórico pelo número de série.', 'Novo equipamento', 'equipment', 'Buscar por modelo ou série…'],
  stock: ['Peças e estoque', 'Acompanhe o saldo de peças e insumos e ajuste os níveis mínimos.', 'Novo item', 'stock', 'Buscar por nome ou código…'],
  agenda: ['Visita Técnica', 'Agende visitas externas e consulte a rota de atendimento.', 'Agendar visita', 'visit', 'Buscar cliente ou técnico…'],
  contracts: ['Contratos e garantia', 'Acompanhe contratos de manutenção e garantias de serviço.', 'Novo contrato', 'contract', 'Buscar contrato ou impressora…']
};

function directoryPage(key) {
  const [title, subtitle, add, kind, placeholder] = directorySpecs[key];
  return `${heading(title, subtitle, button(add, `edit-${kind}`, { css: 'primary', glyph: 'plus' }))}
    <section class="panel"><div class="toolbar">${searchField(key, listSearch[key] ?? '', placeholder)}</div><div id="directory-table">${directoryTable(key)}</div></section>`;
}

const mapUrl = (destination, waypoints = []) => {
  const params = new URLSearchParams({ api: '1', destination });
  if (waypoints.length) params.set('waypoints', waypoints.join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
};

function directoryTable(key) {
  const q = listSearch[key];
  if (key === 'clients') return table(['Nome / Razão social', 'CPF / CNPJ', 'Contato', 'Cidade', 'Equipamentos', ''],
    state.clients.filter(item => matches(q, [item.name, item.document, item.email, item.phone, item.city])).sort(alphabetic).map(item => [
      recordName(item.name, item.type), safe(item.document || '—'), recordName(item.phone || item.email || '—', item.phone && item.email),
      safe([item.city, item.uf].filter(Boolean).join(' / ') || '—'), state.equipment.filter(machine => machine.clientId === item.id).length,
      recordActions(editIcon('client', item.id), sessionUser?.role === 'admin' ? recordMenu(`Opções do cliente ${item.name}`, item.id, button('Excluir cliente', 'delete-client-prompt', { id: item.id, glyph: 'trash', css: 'record-menu-item', extra: 'role="menuitem"' })) : '')
    ]), 'Nenhum cliente encontrado');
  if (key === 'equipment') return table(['Equipamento', 'Nº de série', 'Cliente', 'Patrimônio', ''],
    state.equipment.filter(item => matches(q, [model(item), item.serial, item.asset, client(item.clientId).name])).map(item => [
      recordName(model(item), item.technology), `<span class="row-id">${safe(item.serial)}</span>`, safe(client(item.clientId).name), safe(item.asset || '—'),
      recordActions(button('Histórico', 'history', { id: item.id, glyph: 'clock-counter-clockwise', css: 'plain' }), editIcon('equipment', item.id), sessionUser?.role === 'admin' ? recordMenu(`Opções do equipamento ${model(item)}`, item.id, button('Excluir equipamento', 'delete-equipment-prompt', { id: item.id, glyph: 'trash', css: 'record-menu-item', extra: 'role="menuitem"' })) : '')
    ]), 'Nenhum equipamento encontrado');
  if (key === 'stock') return table(['Item', 'Código', 'Saldo', 'Mínimo', 'Preço unitário', 'Situação', ''],
    state.stock.filter(item => matches(q, [item.name, item.sku, item.type])).sort(alphabetic).map(item => [
      recordName(item.name, item.type), safe(item.sku), `${item.amount} un.`, `${item.minimum} un.`,
      money(item.price), hasLowStock(item) ? chip('Estoque baixo', 2) : chip('Disponível', 5), recordActions(editIcon('stock', item.id), sessionUser?.role === 'admin' ? recordMenu(`Opções do item ${item.name}`, item.id, button('Excluir item', 'delete-stock-prompt', { id: item.id, glyph: 'trash', css: 'record-menu-item', extra: 'role="menuitem"' })) : '')
    ]), 'Nenhum item de estoque encontrado');
  if (key === 'agenda') {
    const visits = state.visits.filter(item => matches(q, [item.technician, client(item.clientId).name, item.address, item.status, item.number?orderNumber(item):''])).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    return `${visits.some(item => item.status === 'Agendada') ? `<div class="settings-details"><span class="muted">Rota na sequência dos horários agendados</span>${button('Montar rota', 'route', { glyph: 'map-trifold' })}</div>` : ''}
    ${table(['Visita', 'Cliente', 'Técnico', 'Endereço', 'Status', ''], visits.map(item => [
      recordName(`${date(item.date)} · ${item.time}`, item.equipmentId ? model(equipment(item.equipmentId)) : ''),
      safe(client(item.clientId).name), safe(item.technician), safe(item.address),
      chip(item.status, { Agendada: 'scheduled', Realizada: 5, Cancelada: 3 }[item.status]),
      recordActions(`<a class="button plain" data-action="visit-route-link" target="_blank" rel="noopener noreferrer" href="${safe(mapUrl(item.address))}">${icon('map-pin')}Ver rota</a>`, visitMenu(item))
    ]), 'Nenhuma visita encontrada', visits)}`;
  }
  const contracts = state.contracts.filter(item => matches(q, [item.name, model(equipment(item.equipmentId)), equipment(item.equipmentId).serial]));
  const warranties = state.orders.filter(item => item.finalizedAt &&
    matches(q, [orderNumber(item), model(equipment(item.equipmentId)), equipment(item.equipmentId).serial]));
  return `${table(['Contrato', 'Equipamento', 'Início', 'Fim', 'Mensalidade', 'Situação', ''], contracts.map(item => [
    recordName(item.name), safe(model(equipment(item.equipmentId))), date(item.start), date(item.end), money(item.monthly),
    item.end < meta.today ? chip('Encerrado', 0) : item.start > meta.today ? chip('Programado', 4) : chip('Vigente', 5), recordActions(editIcon('contract', item.id))
  ]), 'Nenhum contrato encontrado')}
    ${panelHead('Garantias de reparo', 'Garantias registradas nas ordens concluídas')}
    ${table(['OS', 'Equipamento', 'Cobertura até', 'Situação', ''], warranties.map(item => [
      orderNumber(item), safe(model(equipment(item.equipmentId))), date(warrantyDate(item)), warrantyDate(item) >= meta.today ? chip('Vigente', 5) : chip('Expirada', 0),
      recordActions(iconButton('Abrir OS', 'open-order', 'clipboard-text', item.id))
    ]), 'Nenhuma garantia encontrada')}`;
}

function inPeriod(value, from, to) {
  return !!value && (!from || value >= from) && (!to || value <= to);
}

const period = (key, from, to) => `<div class="toolbar"><div class="toolbar-group">
  <label class="field">De<input type="date" data-filter="${key}-from" value="${safe(from)}"></label>
  <label class="field">Até<input type="date" data-filter="${key}-to" value="${safe(to)}"></label>
  ${button('Limpar período', 'reset-period', { id: key, css: 'plain' })}
</div></div>`;

const printLink = (label, kind, id, glyph = 'printer') => `<a class="button" href="/imprimir/${kind}/${safe(id)}" target="_blank" rel="noopener noreferrer">${icon(glyph)}${safe(label)}</a>`;

function financeSummary(from,to,allPending=false) {
  const orders = new Map(state.orders.map(o=>[o.id,o.finalizedAt]));
  const visits = new Map(state.visits.map(v=>[v.id,v.finalizedAt]));
  const filtered=[], paid=[], billed=[], pending=[];
  for(const c of state.charges) {
    const day=localDay((c.visitId ? visits.get(c.visitId) : orders.get(c.orderId)) || c.openedAt);
    const issued=inPeriod(day,from,to);
    const received=c.status==='Pago' && c.paidAt && inPeriod(localDay(c.paidAt),from,to);
    if(issued || received) filtered.push({...c,day});
    if(received) paid.push(c);
    if(issued && ['Pago','Pendente'].includes(c.status)) billed.push(c);
    if((allPending || issued) && c.status==='Pendente') pending.push(c);
  }
  return {filtered,paid,billed,pending};
}

function financeMetrics({paid,billed,pending},home=false) {
  const sum=rows=>money(rows.reduce((n,c)=>n+c.total,0));
  const link=home?['navigate','finance']:[];
  const suffix=home?' no mês':'';
  return metric('Faturamento'+suffix,sum(billed),'O.S. e visitas concluídas','currency-circle-dollar','blue',...link)
    + metric('Recebido'+suffix,sum(paid),'Pela data do pagamento','check-circle','teal',...link)
    + metric('A receber',sum(pending),home?'Todas as pendências':'Pendências por data de conclusão','hourglass-medium','amber',...link);
}

function financePage() {
  const summary=financeSummary(financeFrom,financeTo);
  const {filtered,paid}=summary;
  return `${heading('Financeiro', 'O faturamento considera a conclusão das ordens e visitas. Os recebimentos seguem a data do pagamento.')}
    <div class="metric-grid">${financeMetrics(summary)}
    ${metric('Comissões', money(paid.reduce((value, item) => value + item.commission, 0)), 'Sobre mão de obra recebida', 'users')}
    ${metric('Cobranças', filtered.length, 'Registros no período', 'receipt', 'blue')}</div>
    <section class="panel">${panelHead('Cobranças', 'Serviços concluídos com valor geram cobranças automaticamente.')}
    ${period('finance', financeFrom, financeTo)}
    ${table(['Serviço', 'Cliente', 'Valor', 'Situação', 'Técnico / comissão', ''], filtered.map(item => [
      recordName(item.visitId ? 'Visita #'+item.number : orderNumber(item),date(item.day)), safe(client(item.clientId).name), money(item.total), item.status === 'Pago' ? chip(item.status, 5)+' '+date(localDay(item.paidAt)) : chip(item.status, 2),
      recordName(item.technician || '—', money(item.commission)),
      recordActions(item.status === 'Pago' ? printLink('Recibo', 'cobranca', item.id, 'receipt') : item.status === 'Pendente' ? button('Registrar pagamento', 'pay', { id: item.id, glyph: 'check-circle' }) : '—')
    ]), 'Nenhuma cobrança no período')}</section>`;
}

function histogram(values, valueText = value => value) {
  if (!values.length) return empty('Sem dados no período', '', 'chart-bar');
  const max = Math.max(...values.map(([, value]) => value), 1);
  return `<div class="chart">${values.map(([label, value]) => `<div class="chart-row">
    <span>${safe(label)}</span><span class="bar" aria-hidden="true"><span style="width:${value / max * 100}%"></span></span><strong>${safe(valueText(value))}</strong>
  </div>`).join('')}</div>`;
}

function reportPage() {
  const records = state.orders.filter(item => inPeriod(item.entry, reportFrom, reportTo));
  const finished = records.filter(item => item.finalizedAt);
  const decisions = records.filter(item => item.approval);
  const approved = decisions.filter(item => item.approval.decision === 'Aprovado').length;
  const average = finished.length ? finished.reduce((sum, item) => sum + Math.max(0, (Date.parse(localDay(item.finalizedAt)) - Date.parse(item.entry)) / 86400000), 0) / finished.length : 0;
  const defects = new Map();
  for (const item of records) {
    const key = `${model(equipment(item.equipmentId))} · ${item.issue}`;
    defects.set(key, (defects.get(key) ?? 0) + 1);
  }
  const monthly = new Map();
  for (const item of state.charges) {
    const paid = item.paidAt && localDay(item.paidAt);
    if (!inPeriod(paid, reportFrom, reportTo)) continue;
    const key = paid.slice(0, 7);
    monthly.set(key, (monthly.get(key) ?? 0) + item.total);
  }
  return `${heading('Relatórios', 'Analise prazos de reparo, aprovações, defeitos e faturamento.')}
    <section class="panel" style="margin-bottom:15px">${period('report', reportFrom, reportTo)}</section>
    <div class="metric-grid">${metric('Ordens abertas', records.length, 'Entradas no período', 'clipboard-text')}
    ${metric('Tempo médio de reparo', finished.length ? `${average.toFixed(1).replace('.', ',')} dias` : '—', 'Da entrada à conclusão', 'clock', 'blue')}
    ${metric('Taxa de aprovação', decisions.length ? `${Math.round(approved / decisions.length * 100)}%` : '—', `${approved} de ${decisions.length} orçamentos decididos`, 'check-circle', 'teal')}
    ${financeMetrics(financeSummary(reportFrom,reportTo))}</div>
    <div class="reports-layout"><section class="panel">${panelHead('Defeitos por modelo', 'Agrupados pelo defeito relatado na entrada')}
      ${histogram([...defects].sort((a, b) => b[1] - a[1]).slice(0, 10))}</section>
    <section class="panel">${panelHead('Recebimentos por mês', 'Valores dos pagamentos registrados')}${histogram([...monthly].sort((a, b) => a[0].localeCompare(b[0])).map(([key, value]) => [key.split('-').reverse().join('/'), value]), money)}</section></div>`;
}

function renderPage(active) {
  if (page === 'overview') return dashboard(active);
  if (page === 'orders') return orderPage();
  if (page === 'finance') return financePage();
  if (page === 'reports') return reportPage();
  if (page === 'branding') return brandingPage();
  if (page === 'connections') return connectionsPage();
  if (page === 'users') return usersPage();
  return directoryPage(page);
}

function usersPage() {
  return `${heading('Usuários', 'Cadastre contas e atualize nome de usuário ou senha. Somente administradores podem gerenciar acessos.')}
    <section class="panel user-create"><h2>Novo usuário</h2><form data-form="create-user" class="form-grid">
      ${input('Usuário', 'username', '', { required: true, extra: 'minlength="3" maxlength="50" autocomplete="username"' })}
      ${input('Senha', 'password', '', { type: 'password', required: true, extra: 'minlength="8" maxlength="200" autocomplete="new-password"' })}
      ${select('Tipo de usuário', 'role', [['admin', 'Administrador'], ['technician', 'Técnico']], 'technician', { required: true, full: true })}
      <button class="button primary full" type="submit">${icon('user-plus')}Criar usuário</button><output class="form-error full" role="alert"></output>
    </form></section>
    <section class="panel users-list" style="margin-top:15px">${panelHead('Contas ativas', 'Deixe a senha em branco para mantê-la')}
      ${managedUsers.length ? managedUsers.map(user => `<article class="user-entry"><div class="user-entry-title">${avatar(user.username)}<div><strong>${safe(user.username)}</strong><small>${user.role === 'admin' ? 'Administrador' : 'Técnico'} · Criado em ${date(user.createdAt)}</small></div></div>
        <form data-form="update-user" data-id="${safe(user.id)}" class="form-grid user-edit-form">
          ${input('Nome de usuário', 'username', user.username, { required: true, extra: 'minlength="3" maxlength="50" autocomplete="username"' })}
          ${input('Nova senha', 'password', '', { type: 'password', hint: 'Mínimo de 8 caracteres. Deixe em branco para não alterar.', extra: 'minlength="8" maxlength="200" autocomplete="new-password"' })}
          <button class="button primary" type="submit">${icon('check')}Salvar alterações</button><output class="form-error full" role="alert"></output>
        </form></article>`).join('') : empty('Nenhuma conta cadastrada')}</section>`;
}

function renderAuth(initialized, logo, companyName) {
  document.title = brandCaption(companyName);
  const setup = !initialized;
  app.innerHTML = `<main class="public-shell"><section class="panel public-card auth-card">${brandMarkup(logo, companyName)}
    <h1>${setup ? 'Criar administrador' : 'Acessar o sistema'}</h1>
    <p>${setup ? 'Defina o primeiro usuário administrador. Ele poderá criar as contas dos técnicos.' : 'Entre com seu usuário e senha para continuar.'}</p>
    ${installingDrive ? '<p>Após entrar como administrador, escolha a conta Google que receberá os backups e os anexos.</p>' : ''}
    <form data-auth="${setup ? 'setup' : 'login'}" class="auth-form">
      <label class="field">Usuário<input name="username" required minlength="3" maxlength="50" autocomplete="username"></label>
      <label class="field">Senha<input name="password" type="password" required minlength="8" maxlength="200" autocomplete="${setup ? 'new-password' : 'current-password'}"></label>
      <output class="form-error" role="alert"></output><button class="button primary" type="submit">${setup ? 'Criar administrador' : 'Entrar'}</button>
    </form></section></main>`;
}

function brandingPage() {
  const shop = shopData();
  const oldAddress = shop.street == null && shop.address?.match(/^(.+?),\s*(\d+[a-z]?|s\/n)(?:\s*(?:-|,)\s*(.+))?$/i);
  const oldCity = shop.municipality == null && shop.city?.match(/^(.+?)\s*[-\/,]\s*([A-Za-z]{2})$/);
  const street = shop.street ?? (oldAddress?.[1] || shop.address);
  const municipality = shop.municipality ?? (oldCity?.[1] || shop.city);
  const place = [shop.address, shop.city].filter(Boolean).join(', ');
  const logo = state.branding?.find(item => item.id === 'primary')?.logo ?? '';
  return `${heading('Logomarca', 'Adicione a identidade visual da assistência nos documentos e no acompanhamento da OS.')}
    <form class="panel logo-settings-form" data-shop style="padding:20px;margin-bottom:16px">
      <h2>Dados da loja</h2>
      <p>O nome identifica sua empresa no sistema e nos documentos.</p>
      ${input('Nome da empresa', 'companyName', shop.companyName ?? '', {extra:'maxlength="100" placeholder="Assistência Técnica" autocomplete="organization"'})}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(84px,24%);gap:12px">
        ${input('Rua', 'street', street, {extra:'maxlength="160" style="min-width:0;width:100%"'})}
        ${input('Número', 'number', shop.number ?? oldAddress?.[2], {extra:'maxlength="20" style="min-width:0;width:100%"'})}
        <div style="grid-column:1/-1">${input('Bairro', 'district', shop.district ?? oldAddress?.[3], {extra:'maxlength="160"'})}</div>
        ${input('Cidade', 'municipality', municipality, {extra:'maxlength="70" style="min-width:0;width:100%"'})}
        ${input('UF', 'uf', shop.uf ?? oldCity?.[2], {extra:'maxlength="2" pattern="[A-Za-z]{2}" style="text-transform:uppercase;min-width:0;width:100%" placeholder="SP"'})}
      </div>
      ${input('Telefone', 'phone', shop.phone, {type:'tel', extra:'maxlength="32"'})}
      ${input('CNPJ', 'cnpj', shop.cnpj, {extra:'maxlength="18" placeholder="00.000.000/0000-00"'})}
      <output class="form-error" role="alert"></output>
      <div class="logo-settings-actions"><button class="button primary" type="submit">Salvar dados da loja</button>
      ${place ? `<a class="button" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(place)}">Ver no Google Maps</a>` : ''}</div>
    </form>
    <section class="panel logo-settings">
      <div class="logo-preview" id="brand-logo-preview">${logo ? `<img src="${safe(logo)}" alt="Prévia da logomarca">` : `<div>${icon('image')}<span>Nenhuma logomarca selecionada</span></div>`}</div>
      <div data-form="branding" class="logo-settings-form">
        <h2>Logomarca da assistência</h2>
        <p>Escolha um arquivo PNG ou JPG de até 1 MB. Ele será salvo automaticamente e continuará na aplicação até você escolher outra imagem ou removê-lo.</p>
        <label class="field">Selecionar imagem<input type="file" name="logo" data-brand-logo accept="image/png,image/jpeg"><small>Use uma imagem horizontal ou quadrada, com fundo transparente se desejar.</small></label>
        <output class="form-error" role="alert"></output>
        <div class="logo-settings-actions">${logo ? button('Remover logomarca', 'remove-logo', { css: 'plain', glyph: 'trash' }) : ''}</div>
      </div>
    </section>`;
}

function connectionsPage() {
  const drive = meta.drive;
  if (!drive) return empty('Google Drive indisponível neste servidor.');
  return `${heading(installingDrive ? 'Instalação · Google Drive' : 'Google Drive', 'Escolha a conta que recebe os backups e as cópias dos arquivos das ordens de serviço.')}
    <section class="panel logo-settings"><div class="logo-settings-form"><h2>${drive.connected ? 'Conta conectada' : 'Conectar Google Drive'}</h2>
    ${drive.email ? `<p>Conta de sincronização <strong>${safe(drive.email)}</strong></p>` : ''}
    ${drive.connected && !drive.email ? '<p>O e-mail aparecerá após a próxima verificação do Drive.</p>' : ''}
    <p>O servidor salva uma cópia do banco todos os dias às 22h e recupera o envio pendente ao voltar a funcionar. Fotos e PDFs salvos nas ordens são verificados a cada minuto.</p>
    ${drive.mobileCode ? '<p>Use a mesma conta Google no Android. Código de vínculo</p><code style="overflow-wrap:anywhere;user-select:all">'+safe(drive.mobileCode)+'</code><p>O computador verifica as mudanças a cada minuto. Mantenha a pasta de sincronização privada e preserve seus arquivos.</p>' : drive.connected ? button('Ativar sincronização com Android','drive-mobile',{extra:drive.running?'disabled':''}) : ''}
    ${drive.mobileError ? '<p role="alert">'+safe(drive.mobileError)+'</p>' : ''}
    ${drive.lastBackup ? `<p>Último backup: ${timestamp(drive.lastBackup)}</p>` : ''}
    ${drive.error ? `<p role="alert">Falha no envio: ${safe(drive.error)}</p>` : ''}
    ${drive.running ? '<p>Envio em andamento…</p>' : ''}
    ${installingDrive && drive.connected ? button('Concluir instalação', 'finish-drive-setup', { css: 'primary' }) : ''}
    ${drive.connected ? button('Fazer backup agora', 'drive-backup', {extra: drive.running ? 'disabled' : ''}) + button('Desconectar Drive', 'drive-disconnect', {extra: drive.running ? 'disabled' : ''}) :
      drive.configured ? `<a class="button primary" href="/api/integrations/drive/start${window.bancadaWindows ? '?desktop=1' : ''}">Conectar conta Google</a>` :
      `<p>Configure no servidor: ${safe(drive.missing.join(', '))}. No Windows, abra “Configurar servidor” no painel do aplicativo.</p>`}
    ${installingDrive && !drive.connected ? button('Configurar depois', 'finish-drive-setup', { css: 'plain' }) : ''}
    </div></section>`;

}

function openDialog(title, subtitle, content, footer = '', options = {}) {
  const { width = '', form = '', id = '', tabs = '', topAction = '', target = dialog } = options;
  target.dataset.version = version;
  target.className = width;
  const tag = form ? 'form' : 'div';
  target.innerHTML = `<${tag} class="dialog-shell" ${form ? `data-form="${form}" data-id="${safe(id)}"` : ''}>
    <header class="dialog-top"><div><h2 id="${target.id}-title">${safe(title)}</h2>${subtitle ? `<p>${safe(subtitle)}</p>` : ''}</div>${options.headerAction || ''}${iconButton('Fechar', 'close', 'x')}</header>
    ${topAction ? `<div class="dialog-order-actions">${topAction}</div>` : ''}${tabs}<div class="dialog-body">${content}<output class="form-error" role="alert"></output></div>
    ${footer ? `<footer class="dialog-foot">${footer}</footer>` : ''}</${tag}>`;
  if (!target.open) target.showModal();
}

const saveFooter = (label = 'Salvar', disabled = false) => button('Cancelar', 'close', { css: 'plain' }) +
  button(label, '', { type: 'submit', css: 'primary', glyph: 'check', extra: disabled ? 'disabled' : '' });
const formGrid = elements => `<div class="form-grid">${elements.join('')}</div>`;
const input = (label, name, value = '', settings = {}) => {
  const { type = 'text', full = false, required = false, hint = '', extra = '', disabled = false } = settings;
  return `<label class="field ${full ? 'full' : ''}">${safe(label)}<input name="${name}" type="${type}" value="${safe(value)}" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''} ${extra}>${hint ? `<small>${safe(hint)}</small>` : ''}</label>`;
};
const amountInput = (label, name, value = '', settings = {}) => input(label, name, value, { type: 'number', extra: 'min="0" step="1"', ...settings });
const priceInput = (label, name, value, settings = {}) => input(label, name, currencyField(value), { type: 'number', extra: 'min="0" max="10000000" step="0.01"', required: true, ...settings });
const textarea = (label, name, value = '', { required = false, disabled = false } = {}) => `<label class="field full">${safe(label)}<textarea name="${name}" maxlength="2000" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''}>${safe(value)}</textarea></label>`;

function select(label, name, values, value = '', settings = {}) {
  const { full = false, required = false, disabled = false, placeholder = 'Selecione', extra = '' } = settings;
  return `<label class="field ${full ? 'full' : ''}">${safe(label)}<select name="${name}" ${required ? 'required' : ''} ${disabled ? 'disabled' : ''} ${extra}>
    ${placeholder ? `<option value="">${safe(placeholder)}</option>` : ''}
    ${values.map(item => {
      const [key, text] = Array.isArray(item) ? item : [item, item];
      return `<option value="${safe(key)}" ${String(key) === String(value) ? 'selected' : ''}>${safe(text)}</option>`;
    }).join('')}</select></label>`;
}

const customerOptions = () => [...state.clients].sort(alphabetic).map(item => [item.id, item.name]);
const equipmentOptions = (clientId = '') => state.equipment.filter(item => !clientId || item.clientId === clientId).map(item => [item.id, `${model(item)} · ${item.serial}`]);
const addressText = item => [item.address, item.district, [item.city, item.uf].filter(Boolean).join(' - '), item.zip].filter(Boolean).join(', ');

function visitDocument(visit) {
  return {...visit, visitOrder:true,entry:visit.date,budget:visit.budget||[],labor:visit.labor||0};
}

function showVisitOrder(id) {
  const v=state.visits.find(row=>row.id===id);
  if (!v?.finalizedAt) return;
  const item=visitDocument(v);
  const charge=sessionUser?.role==='admin' && state.charges.find(c=>c.visitId===v.id);
  const details=[
    ['Cliente',client(v.clientId).name],['Equipamento',model(equipment(v.equipmentId))||'Não informado'],
    ['Visita',date(v.date)+' às '+v.time],['Técnico',v.technician],['Endereço',v.address],
    ['Defeito relatado',v.issue],['Serviço realizado',v.diagnosis],['Observações internas',v.notes]
  ];
  openDialog(orderNumber(v)+' · Visita técnica','Ordem de serviço concluída',
    `<div class="detail-list visit-result">${details.filter(([,value])=>value).map(([k,value])=>`<p><strong>${k}</strong> ${safe(value)}</p>`).join('')}
    ${partsEditor(item,true)}
    ${charge ? `<div class="toolbar-group">${chip(charge.status,charge.status==='Pago'?5:2)}
    ${charge.status==='Pago'?printLink('Recibo de pagamento','cobranca',charge.id,'receipt'):charge.status==='Pendente'?button('Registrar pagamento','pay',{id:charge.id}):''}</div>`:''}</div>`,
    button('Visualizar PDF','visit-preview',{id,glyph:'eye'})+
    button('Salvar PDF','visit-save',{id,glyph:'download-simple'})+
    button('Enviar PDF','visit-send',{id,glyph:'paper-plane-tilt',css:'primary'}),
    {width:'wide visit-window'});
  dialog.querySelector('.dialog-body').scrollTop=0;
}

async function visitPdfAction(action,id,target) {
  const visit=state.visits.find(row=>row.id===id);
  if(!visit?.finalizedAt||target.disabled)return;
  const item=visitDocument(visit);
  if(action==='visit-preview')return previewQuote(id,item);
  target.disabled=true;
  try {
    const file=await createOrderPdf(item);
    if(!target.isConnected||!dialog.open)return;
    if(action==='visit-save')return await saveVisitFile(file);
    pendingDocumentShare={item,file,orderPdf:file,email:'mailto:'+encodeURIComponent(client(item.clientId).email||'')+'?subject='+encodeURIComponent('Ordem de serviço '+orderNumber(item))};
    const content=`<div class="send-channel-stack">
      ${button(window.Android?'WhatsApp':'WhatsApp Web','share-whatsapp',{css:'primary',glyph:'whatsapp-logo'})}
      ${button('Salvar PDF','visit-save',{id,glyph:'download-simple'})}
      ${emailButtons(pendingDocumentShare.email)}
    </div>`;
    openDialog('Enviar PDF',file.name,content,button('Voltar','visit-document',{id}),{width:'narrow'});
  } catch(error){formError(error);}
  finally{target.disabled=false;}
}

async function saveVisitFile(file) {
  if(window.Android){
    const data=(await readFile(file)).split(',')[1];
    if(!window.Android.saveVisitPdf?.(data,file.name))throw new Error('Não foi possível abrir o seletor de arquivos.');
  }else downloadPdf(file);
}

function submitVisit(form,record,id,close) {
  Object.assign(record,calculateBudget(form));
  for(const key of ['stockId','quantity','unitPrice'])delete record[key];
  const existing=state.visits.find(row=>row.id===id);
  const finish=close || (record.status==='Realizada' && (existing?.status!=='Realizada'||record.budget.length||record.labor));
  if(!finish)return dialogAction('visit',id,record,'Visita salva.');
  if(record.status==='Cancelada')return formError(new Error('Altere a situação da visita cancelada antes de fechar a ordem.'));
  const units=record.budget.reduce((n,line)=>n+line.quantity,0);
  const rev=Number(dialog.dataset.version);
  openDialog('Fechar ordem da visita?',client(record.clientId).name,
    `<div class="detail-list"><p>A visita será marcada como realizada e a O.S. ficará disponível em PDF.</p>
    ${units?notice('Baixa no estoque: '+units+' unidade(s). Após fechar, os itens e valores não poderão ser alterados.') : ''}
    <div class="os-total"><strong>Total da O.S.</strong><output>${money(total(record))}</output></div></div>`,
    button('Voltar','close')+'<button type="button" class="button primary" data-confirm-visit>Confirmar fechamento</button>',
    {target:registrationDialog,width:'narrow'});
  const confirm=registrationDialog.querySelector('[data-confirm-visit]');
  confirm.onclick=async()=>{
    if(submitting)return;
    submitting=true;
    confirm.disabled=true;
    try {
      const saved=await execute('finish-visit',id,record,rev);
      registrationDialog.close();
      showVisitOrder(saved||id);
      toast('Visita concluída. '+(units?'Estoque atualizado.':'O.S. emitida.'));
    }catch(e){formError(e,registrationDialog);}
    finally{confirm.disabled=false;submitting=false;}
  };
}


function editDirectory(kind, id = '', { context = '', target = dialog } = {}) {
  if ((kind === 'equipment' || kind === 'visit') && !state.clients.length) {
    return prerequisite('Cadastre um cliente', 'Vincule o atendimento ou equipamento a um cliente cadastrado.', 'edit-client', 'Cadastrar cliente');
  }
  if (kind === 'contract' && !state.equipment.length) return prerequisite('Cadastre um equipamento', 'O contrato fica vinculado à ficha da impressora.', 'edit-equipment', 'Cadastrar equipamento');
  const existing = {
    client: state.clients, equipment: state.equipment, stock: state.stock, visit: state.visits, contract: state.contracts
  }[kind].find(item => item.id === id);
  const r = existing ?? {};
  let label;
  let fields;
  if (kind === 'client') {
    label = 'cliente';
    fields = [
      input('Nome / Razão social', 'name', r.name, { required: true, full: true }), select('Tipo de cliente', 'type', ['Pessoa física', 'Pessoa jurídica'], r.type ?? 'Pessoa física', { required: true }),
      input('CPF / CNPJ', 'document', r.document, { extra: 'inputmode="numeric" maxlength="18"' }), input('Telefone / WhatsApp', 'phone', r.phone, { type: 'tel' }),
      input('E-mail', 'email', r.email, { type: 'email' }), input('Endereço, número e complemento', 'address', r.address, { full: true }),
      input('Bairro', 'district', r.district), input('CEP', 'zip', r.zip), input('Cidade', 'city', r.city), input('UF', 'uf', r.uf, { extra: 'maxlength="2"' }),
      textarea('Dados fiscais', 'fiscal', r.fiscal)
    ];
  } else if (kind === 'equipment') {
    label = 'equipamento';
    const customerField = target === registrationDialog
      ? `<div class="full">${recordName(client(context).name, 'Cliente vinculado')}</div><input type="hidden" name="clientId" value="${safe(context)}">`
      : select('Cliente', 'clientId', customerOptions(), r.clientId ?? context, { required: true, full: true });
    fields = [
      customerField,
      input('Marca', 'brand', r.brand, { required: true }), input('Modelo', 'model', r.model, { required: true }),
      input('Número de série', 'serial', r.serial, { required: true }), input('Patrimônio', 'asset', r.asset),
      select('Tecnologia', 'technology', meta.technologies, r.technology, { required: true })
    ];
  } else if (kind === 'stock') {
    label = 'item de estoque';
    fields = [
      input('Nome do item', 'name', r.name, { required: true, full: true }), input('Código / SKU', 'sku', r.sku, { required: true }),
      select('Categoria', 'type', meta.itemTypes, r.type ?? 'Peça', { required: true }),
      amountInput('Saldo (un.)', 'amount', r.amount ?? 0, { required: true }), amountInput('Estoque mínimo (un.)', 'minimum', r.minimum ?? 0, { required: true }),
      priceInput('Preço unitário (R$)', 'price', r.price)
    ];
  } else if (kind === 'visit') {
    if(r.finalizedAt)return showVisitOrder(id);
    label = 'visita técnica';
    fields = [
      select('Cliente', 'clientId', customerOptions(), r.clientId, { required: true, extra: 'data-visit-client' }),
      select('Equipamento', 'equipmentId', r.clientId ? equipmentOptions(r.clientId) : [], r.equipmentId, { placeholder: 'Sem equipamento definido' }),
      input('Técnico', 'technician', r.technician, { required: true }),
      select('Situação', 'status', ['Agendada', 'Realizada', 'Cancelada'], r.status ?? 'Agendada', { required: true }),
      input('Data', 'date', r.date ?? meta.today, { type: 'date', required: true }), input('Hora', 'time', r.time, { type: 'time', required: true }),
      input('Endereço da visita', 'address', r.address, { full: true, required: true }), textarea('Observações internas', 'notes', r.notes),
      textarea('Defeito relatado', 'issue', r.issue), textarea('Serviço realizado', 'diagnosis', r.diagnosis),
      partsEditor(r)
    ];
  } else {
    label = 'contrato';
    fields = [
      input('Nome do contrato', 'name', r.name, { full: true, required: true }),
      select('Equipamento', 'equipmentId', equipmentOptions(), r.equipmentId ?? context, { required: true, full: true }),
      input('Início', 'start', r.start ?? meta.today, { type: 'date', required: true }), input('Fim', 'end', r.end, { type: 'date', required: true }),
      priceInput('Mensalidade (R$)', 'monthly', r.monthly), textarea('Escopo da cobertura', 'coverage', r.coverage)
    ];
  }
  if(kind==='visit') {
    openDialog(existing?'Visita técnica':'Nova visita técnica',existing?client(r.clientId).name:'',formGrid(fields),
      button('Cancelar','close',{css:'plain'})+button('Salvar visita','',{type:'submit'})+
      button('Fechar ordem','',{type:'submit',css:'primary',glyph:'check',extra:'name="finishVisit" value="1"'}),
      {form:'visit',id,width:'wide visit-window'});
    return;
  }
  const article = kind === 'visit' ? 'Nova' : 'Novo';
  const fromIntake = target === registrationDialog;
  openDialog(`${existing ? 'Editar' : article} ${label}`, fromIntake ? 'Salve para voltar à ordem de serviço.' : '',
    formGrid(fields), saveFooter(fromIntake ? 'Salvar e voltar à OS' : 'Salvar'), { form: kind, id, target });
}

function prerequisite(title, subtitle, action, label) {
  openDialog(title, subtitle, empty(title, '', 'info'), button(label, action, { css: 'primary', glyph: 'plus' }), { width: 'narrow' });
}

const accessories = ['Cabo de força', 'Cabo USB', 'Fonte', 'Cartuchos / toners', 'Bandejas'];
const checks = ['Liga normalmente', 'Puxa papel', 'Falha na impressão', 'Danos físicos', 'Vazamento de tinta'];
const options = (label, name, values, selected = [], disabled = false) => `<fieldset class="form-section full"><legend>${safe(label)}</legend><div class="options">${values.map(value => `<label><input type="checkbox" name="${name}" value="${safe(value)}" ${selected.includes(value) ? 'checked' : ''} ${disabled ? 'disabled' : ''}>${safe(value)}</label>`).join('')}</div></fieldset>`;
const notice = (message, variant = '') => `<p class="notice ${variant}">${icon(variant === 'warning' ? 'warning-circle' : 'info')}<span>${safe(message)}</span></p>`;

function coverageFor(machineId, skipId = '') {
  const contracts = state.contracts.filter(item => item.equipmentId === machineId && item.start <= meta.today && item.end >= meta.today);
  const repairs = state.orders.filter(item => item.id !== skipId && item.equipmentId === machineId && item.finalizedAt);
  const warranty = repairs.find(item => warrantyDate(item) >= meta.today);
  const recent = repairs.find(item => {
    const days = (Date.parse(meta.today) - Date.parse(localDay(item.finalizedAt))) / 86400000;
    return days >= 0 && days <= 30;
  });
  return [
    ...contracts.map(item => `Contrato vigente: ${item.name}, até ${date(item.end)}.`),
    warranty ? `Garantia de reparo na ${orderNumber(warranty)} até ${date(warrantyDate(warranty))}.` : '',
    recent && recent.id !== warranty?.id ? `Reparo nos últimos 30 dias na ${orderNumber(recent)}.` : ''
  ].filter(Boolean).map(message => notice(message, 'warning')).join('');
}

function intakeEquipmentField(clientId, selected = '') {
  const choices = clientId ? equipmentOptions(clientId) : [];
  let placeholder = 'Selecione o equipamento';
  if (!clientId) placeholder = 'Selecione o cliente primeiro';
  else if (!choices.length) placeholder = 'Nenhum equipamento cadastrado';
  return select('Equipamento', 'equipmentId', choices, selected, {
    required: true, disabled: !choices.length, placeholder, extra: 'data-order-equipment'
  }) + button('Cadastrar equipamento', 'register-order-party', {
    id: 'equipment', glyph: 'plus', css: 'party-action', extra: clientId ? '' : 'disabled'
  });
}

function intakeParties(machine) {
  const options = customerOptions();
  return [
    `<div class="order-party">${select('Cliente', 'clientId', options, machine?.clientId, {
      required: true, disabled: !options.length,
      placeholder: options.length ? 'Selecione o cliente' : 'Nenhum cliente cadastrado', extra: 'data-order-client'
    })}${button('Cadastrar cliente', 'register-order-party', { id: 'client', glyph: 'plus', css: 'party-action' })}</div>`,
    `<div class="order-party" data-intake-equipment>${intakeEquipmentField(machine?.clientId, machine?.id)}</div>`
  ];
}

function updateIntakeSelection(form) {
  const equipmentId = form.elements.equipmentId.value;
  form.querySelector('#coverage').innerHTML = coverageFor(equipmentId);
  form.querySelector('button[type=submit]').disabled = !equipmentId;
}

function updateIntakeEquipment(form, selected = '') {
  form.querySelector('[data-intake-equipment]').innerHTML = intakeEquipmentField(form.elements.clientId.value, selected);
  updateIntakeSelection(form);
}

function returnToIntake(kind, id) {
  const form = dialog.querySelector('form[data-form="order"][data-id=""]');
  if (!dialog.open || !form) return;
  if (kind === 'client') {
    const customerField = form.elements.clientId;
    customerField.replaceChildren(new Option('Selecione o cliente', ''),
      ...customerOptions().map(([key, name]) => new Option(name, key)));
    customerField.value = id;
    customerField.disabled = false;
  }
  updateIntakeEquipment(form, kind === 'equipment' ? id : '');
  dialog.dataset.version = version;
  form.querySelector('.form-error').textContent = '';
  const next = kind === 'client' ? form.querySelector('[data-action="register-order-party"][data-id="equipment"]') : form.elements.equipmentId;
  next.focus();
}

function orderForm(record, selected) {
  const closed = Boolean(record.finalizedAt);
  const r = record;
  const machine = equipment(r.equipmentId ?? selected);
  const disabled = closed;
  const amount = { disabled };
  return formGrid([
    ...(r.id ? [`<div class="full">${recordName(model(machine), `${client(r.clientId).name} · Série ${machine.serial}`)}</div>`] : intakeParties(machine)),
    `<div class="full" id="coverage">${machine ? coverageFor(machine.id, r.id) : ''}</div>`,
    input('Data de entrada', 'entry', r.entry ?? meta.today, { type: 'date', required: true, disabled }),
    input('Previsão de entrega', 'due', r.due, { type: 'date', disabled }),
    select('Urgência', 'priority', meta.priorities, r.priority ?? 'Normal', { required: true, disabled }),
    input('Técnico responsável', 'technician', r.technician, { disabled }),
    textarea('Defeito relatado pelo cliente', 'issue', r.issue, { required: true, disabled }),
    amountInput('Contador de páginas na entrada', 'meterIn', r.meterIn, amount),
    amountInput('Contador de páginas na saída', 'meterOut', r.meterOut, amount),
    options('Acessórios recebidos', 'accessories', accessories, r.accessories, disabled),
    options('Checklist de entrada', 'checks', checks, r.checks, disabled),
    `<fieldset class="form-section full"><legend>Laudo técnico</legend>${formGrid([
      textarea('Diagnóstico', 'diagnosis', r.diagnosis, { disabled }),
      partsEditor(r, disabled)
    ])}</fieldset>`,
  ]);
}

function fitOrderToScreen() {
  // A janela do Windows pode abrir maior que a área útil do monitor.
  const available = window.screen.availHeight;
  const ratio = available > 0 && window.outerHeight > available ? available / window.outerHeight : 1;
  dialog.style.setProperty('--order-height', (84 * ratio) + 'dvh');
}
window.addEventListener('resize', () => {
  if (dialog.open && dialog.querySelector('form[data-form="order"][data-id=""]')) fitOrderToScreen();
});

function newOrder(selected = '') {
  fitOrderToScreen();
  openDialog('Nova ordem de serviço', 'Selecione o cliente e o equipamento para registrar a entrada.',
    orderForm({}, selected), saveFooter('Abrir ordem', !equipment(selected)), { form: 'order', width: 'wide' });
}

function reopenPrompt(id) {
  const item = order(id);
  if (!item?.finalizedAt || submitting) return;
  const charge = state.charges.find(row => row.orderId === id);
  const parts = item.budget.map(line => `<li>${line.quantity} × ${safe(line.name)}</li>`).join('');
  const content = `<div class="detail-list">
    <p>A OS voltará para <strong>${item.approval?.decision === 'Aprovado' ? 'Aprovada' : 'Aguardando avaliação técnica'}</strong>. Você poderá editar o atendimento e o orçamento.</p>
    ${parts ? `<div><strong>Itens que voltarão ao estoque</strong><ul style="padding-left:20px">${parts}</ul></div>` : ''}
    <p>A data de conclusão e a garantia atuais ficarão no histórico. A nova garantia de 90 dias começa ao concluir novamente.</p>
    ${charge?.status === 'Pago' ? notice('Os pagamentos serão mantidos. Ao concluir, o saldo adicional será cobrado. Confira eventuais créditos.', 'warning')
      : charge ? notice('A cobrança ficará em revisão e será recalculada na próxima conclusão.') : ''}
  </div>`;
  openDialog(`Reabrir ${orderNumber(item)}?`, client(item.clientId).name, content,
    button('Cancelar', 'close', {css:'plain'}) + button('Confirmar reabertura', 'confirm-reopen-order', {id,css:'primary'}),
    {width:'narrow',target:registrationDialog});
  registrationDialog.dataset.finalizedAt = item.finalizedAt;
}

async function confirmReopening(id) {
  if (submitting || !registrationDialog.open) return;
  submitting = true;
  try {
    await execute('reopen-order', id, {confirmed:true, finalizedAt:registrationDialog.dataset.finalizedAt},
      Number(registrationDialog.dataset.version));
    registrationDialog.close();
    showOrder(id, 'details');
    toast('OS reaberta. Você já pode corrigir o atendimento.');
  } catch (error) { formError(error, registrationDialog); }
  finally { submitting = false; }
}

function reopenHistory(item) {
  if (!item.reopenHistory?.length) return '';
  return `<details style="margin:12px 0;overflow-wrap:anywhere"><summary style="cursor:pointer">Histórico de reaberturas (${item.reopenHistory.length})</summary>
    ${item.reopenHistory.slice().reverse().map(row => `<section style="margin-top:12px">
      <strong>Reaberta em ${timestamp(row.reopenedAt)}</strong>
      <p>Conclusão anterior em ${timestamp(row.finalizedAt)} · ${safe(meta.stages[row.stage])}</p>
      <p>Garantia anterior até ${row.warrantyUntil ? safe(row.warrantyUntil.split('-').reverse().join('/')) : '—'}</p>
      <p>${safe(row.issue)} · ${safe(row.diagnosis || 'Sem diagnóstico')}</p>
      ${row.budget.map(part => `<p>${part.quantity} × ${safe(part.name)} · ${money(part.price)} por unidade</p>`).join('')}
      <p>Mão de obra ${money(row.labor)} · Total ${money(row.total)}</p>
    </section>`).join('')}</details>`;
}

const orderSnapshot = form => JSON.stringify([...new FormData(form)]);
function switchOrderTab(id,tab){
  const form=dialog.querySelector('form[data-form="order"]');
  if(!form) return showOrder(id,tab);
  if(submitting || tab==='details')return;
  if(form.dataset.snapshot===orderSnapshot(form))return showOrder(id,tab);
  openDialog('Alterações no atendimento','Antes de abrir a próxima aba',
    '<p>Salve as alterações para incluir os dados atuais no PDF. A OS continuará aberta.</p>',
    button('Voltar','close')+button('Salvar e continuar','save-before-tab',{css:'primary'}),
    {target:registrationDialog,width:'narrow'});
  registrationDialog.querySelector('[data-action=save-before-tab]').onclick=async event=>{
    if(submitting)return;
    registrationDialog.close();
    if(!form.reportValidity())return;
    submitting=true;
    try{
      await execute('order',id,orderFields(form),Number(dialog.dataset.version));
      if(form.isConnected && dialog.open)showOrder(id,tab);
    }catch(e){formError(e)}finally{submitting=false}
  };
}
function showOrder(id, tab = 'details') {
  const item = order(id);
  if (!item) return;
  const machine = equipment(item.equipmentId);
  const tabs = `<div class="modal-tabs" aria-label="Informações da ordem">${[
    ['details', 'Atendimento'], ['budget', 'Orçamento'], ['documents', 'Documentos']
  ].map(([key, label]) => `<button type="button" aria-selected="${key === tab}" data-action="order-tab" data-id="${safe(id)}" data-tab="${key}">${label}</button>`).join('')}</div>`;
  const topAction = `<div class="order-stage-actions">${stageChip(item.stage)}${orderStep(item)}${item.finalizedAt ? button('Reabrir OS', 'reopen-order', {id, glyph:'arrow-counter-clockwise'}) : ''}</div>`;
  const headerAction = button('Mudar status', 'change-status', { id, css: 'primary status-action' });
  const options = { id, tabs, topAction, headerAction, width: 'wide order-window' };
  let content;
  let footer = button('Fechar', 'close');
  if (tab === 'details') {
    const paid = state.charges.filter(c=>c.orderId===id && c.status==='Pago').reduce((n,c)=>n+c.total,0);
    const warning = paid && paid !== total(item) ? notice(`Recebido: ${money(paid)}. ${paid>total(item)?'Crédito a conferir':'Saldo'}: ${money(Math.abs(total(item)-paid))}.`, 'warning') : '';
    content = warning + reopenHistory(item) + orderForm(item);
    if (!item.finalizedAt) {
      options.form = 'order';
      footer = item.stage === 7 && item.reopenHistory?.length
        ? button('Salvar alterações', '', {type:'submit',extra:'name="saveDraft" value="1"'}) +
          button('Concluir', '', {type:'submit',css:'primary',extra:'name="finishOrder" value="1"'})
        : saveFooter(item.stage === 7 ? 'Concluir' : 'Salvar atendimento');
    }
  } else if (tab === 'budget') {
    content = budgetView(item);
    footer = '';
  } else {
    content = documentsView(item);
  }
  openDialog(`Ordem #${item.number}`, `${model(machine)} · ${client(item.clientId).name}`, `${content}`, footer, options);
  const editor=dialog.querySelector('form[data-form="order"]');
  if(editor)editor.dataset.snapshot=orderSnapshot(editor);
}

function orderFields(form, data = new FormData(form)) {
  return {
    ...Object.fromEntries(data),
    equipmentId: form.dataset.id ? order(form.dataset.id).equipmentId : data.get('equipmentId'),
    accessories: data.getAll('accessories'), checks: data.getAll('checks'),
    ...calculateBudget(form)
  };
}

function changeStatus(id, suggestedStage) {
  if (submitting) return;
  const item = order(id);
  const editor = dialog.querySelector('form[data-form="order"]');
  if (editor && !editor.reportValidity()) return;
  const draft = editor ? orderFields(editor) : undefined;
  const value = total(draft || item);
  const choices = item.finalizedAt ? [7, 4, 9, 8, 5] : [0, 1, ...(value ? [2] : []), 7, ...(item.stage === 7 ? [4, 9, 8] : [9]), 6];
  const available = choices.filter(stage => stage !== item.stage).map(stage => [stage, meta.stages[stage]]);
  const content = `<div class="detail-list">
    <div>Status atual · ${stageChip(item.stage)}</div>
    ${select('Novo status', 'stage', available, '', { required: true, placeholder: 'Selecione o status' })}
    <div data-stage-note aria-live="polite"></div>
    ${draft ? '<p class="muted">As alterações no atendimento também serão salvas.</p>' : ''}
  </div>`;
  openDialog('Mudar status', orderNumber(item), content, saveFooter('Salvar status', true),
    { target: registrationDialog, form: 'manual-stage', id, width: 'narrow' });
  const form = registrationDialog.querySelector('form');
  const field = form.elements.stage;
  const submit = form.querySelector('[type=submit]');
  field.addEventListener('change', () => {
    submit.disabled = !field.value;
    const stage = Number(field.value);
    const notes = [
      'A OS volta para a avaliação inicial.',
      'O equipamento fica em análise técnica.',
      'O orçamento ficará aguardando aprovação. Nenhuma mensagem será enviada automaticamente.',
      '',
      item.finalizedAt ? 'O equipamento ficará pronto para retirada, sem nova baixa no estoque.' : 'A OS será concluída e os itens utilizados serão baixados do estoque.',
      'A entrega será registrada sem nova baixa no estoque.',
      'A recusa será registrada sem baixa no estoque.',
      item.finalizedAt ? 'A OS ficará como Aprovada. A conclusão, a garantia e o estoque serão mantidos.' : 'A aprovação ficará registrada. O serviço ainda não será iniciado e o estoque não será alterado.',
      item.finalizedAt ? 'A OS ficará aguardando retirada, sem nova baixa no estoque.' : 'O serviço será concluído e os itens serão baixados do estoque. A OS ficará aguardando retirada.',
      item.finalizedAt ? 'Pronto para retirada, sem nova baixa no estoque.' : 'A OS será concluída com baixa dos itens utilizados.'
    ];
    const approved = item.approval?.decision === 'Aprovado' && !(draft && budgetChanged(item, draft));
    const needsApproval = (!item.finalizedAt || stage === 7) && !approved &&
      (stage === 7 || (value > 0 && readyForPickup(stage)));
    const decision = stage === 6 ? 'Recusado' : needsApproval ? 'Aprovado' : '';
    const reset = stage <= 2 && (item.approval || item.quoteSentAt);
    form.querySelector('[data-stage-note]').innerHTML = !field.value ? '' :
      notice(notes[stage] + (reset ? ' A decisão ou solicitação anterior será cancelada.' : '')) +
      (decision ? `<label class="confirm-decision"><input type="checkbox" required name="decision" value="${decision}">
        ${stage === 6 ? 'Confirmo que o cliente recusou o serviço.' : value ? 'Confirmo que o cliente aprovou o orçamento de ' + money(value) + '.' : 'Confirmo que o cliente aprovou o serviço.'}</label>` : '');
    form.querySelector('.form-error').textContent = '';
  });
  if (suggestedStage !== undefined) {
    field.value = String(suggestedStage);
    field.dispatchEvent(new Event('change'));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    event.stopPropagation();
    if (submitting || !field.value) return;
    submitting = submit.disabled = true;
    const tab = dialog.querySelector('[data-tab][aria-selected=true]')?.dataset.tab;
    try {
      const record = { stage: Number(field.value), decision: form.elements.decision?.value, draft };
      await execute('manual-stage', id, record, Number(dialog.dataset.version));
      registrationDialog.close();
      showOrder(id, tab);
      toast('Status atualizado.');
    } catch (error) {
      formError(error, registrationDialog);
    } finally {
      submitting = submit.disabled = false;
    }
  });
}

function budgetChanged(item, draft) {
  return item.labor !== draft.labor || item.budget.length !== draft.budget.length ||
    item.budget.some((old, i) => {
      const stock = state.stock.find(item => item.id === old.stockId);
      return stock?.name !== old.name || stock?.type !== old.type ||
        ['stockId', 'quantity', 'price'].some(key => old[key] !== draft.budget[i][key]);
    });
}

function completionPreview(id, draft) {
  const item = order(id);
  const machine = equipment(item.equipmentId);
  const person = client(item.clientId);
  const parts = draft.budget.map(line => {
    const stock = state.stock.find(record => record.id === line.stockId);
    return { name: stock?.name ?? 'Peça ou insumo', quantity: line.quantity, price: line.price };
  });
  const totalValue = draft.labor + parts.reduce((sum, line) => sum + line.quantity * line.price, 0);
  return orderSummary({...item,issue:draft.issue,diagnosis:draft.diagnosis},parts,draft.labor,totalValue,false);
}

function orderSummary(item, parts, labor, amount, quote) {
  const machine = equipment(item.equipmentId);
  const rows = [...parts, {name:'Mão de obra', quantity:1, price:labor}];
  return `<article class="service-preview os-summary">
    <header><h2>${quote?'Orçamento':'Ordem de serviço'}</h2><strong>${safe(orderNumber(item))}</strong></header>
    <div class="os-parties"><div><b>Cliente</b>${safe(client(item.clientId).name)}<small>Entrada em ${date(item.entry)}</small></div>
    <div><b>Equipamento</b>${safe(model(machine))}<small>Série ${safe(machine.serial || '—')}</small></div></div>
    <section><p><strong>Defeito relatado</strong>${safe(item.issue || 'Não informado')}</p>
    <p><strong>Diagnóstico</strong>${safe(item.diagnosis || 'Não informado')}</p></section>
    <section><h3>Peças e mão de obra</h3>
    ${table(['Descrição','Qtd.','Valor unitário','Subtotal'],rows.map(line=>[safe(line.name),line.quantity,money(line.price),money(line.quantity*line.price)]))}
    <div class="os-total"><strong>${quote?'Total do orçamento':'Total da ordem de serviço'}</strong><output>${money(amount)}</output></div></section>
  </article>`;
}
function quotePdfPreview(item) {
  return orderSummary(item,item.budget,item.labor,total(item),true);
}

function openCompletionPreview(id, record, expectedVersion) {
  const item = order(id);
  const needsApproval = item.reopenHistory?.length && total(record) > 0 &&
    (item.approval?.decision !== 'Aprovado' || budgetChanged(item, record));
  const confirm = needsApproval ? `<label class="confirm-decision"><input type="checkbox" data-revised-approval>Confirmo que o cliente aprovou o orçamento de ${money(total(record))}.</label>` : '';
  pendingCompletion = { id, record, expectedVersion, needsApproval };
  const footer = button('Concluir e salvar PDF', 'save-completion', { glyph: 'download' }) +
    button('Enviar para o cliente', 'send-completion', { glyph: 'paper-plane-tilt', css: 'primary' });
  openDialog('Concluir ordem de serviço', 'Confira o PDF antes de salvar ou enviar.', completionPreview(id, record) + confirm, footer, { width: 'wide' });
}

function budgetLine(line = {}) {
  const stockOptions = state.stock.map(item => [item.id, `${item.name} · ${item.amount} un.`]);
  return `<div class="budget-line">
    ${select('Peça ou insumo', 'stockId', stockOptions, line.stockId, { required: true })}
    ${amountInput('Qtd.', 'quantity', line.quantity ?? 1, { required: true, extra: 'min="1" max="10000" step="1"' })}
    ${priceInput('Unitário (R$)', 'unitPrice', line.price)}
    ${iconButton('Remover item', 'remove-line', 'trash')}
  </div>`;
}

function partsEditor({ budget = [], labor = 0 }, disabled = false) {
  return `<fieldset class="form-section full parts-entry"><legend>Peças e insumos utilizados</legend>
    ${disabled ? budgetLinesTable(budget) || '<p class="muted">Nenhuma peça ou insumo registrado.</p>' : `
      <p class="muted">O estoque será atualizado ao concluir a ordem.</p>
      <div id="budget-lines" class="budget-editor">${budget.map(budgetLine).join('')}</div>
      <div class="parts-entry-action">${button('Adicionar peça ou insumo', 'add-line', { glyph: 'plus', extra: state.stock.length ? '' : 'disabled' })}</div>
      ${priceInput('Mão de obra (R$)', 'labor', labor, { full: true })}
      ${!state.stock.length ? notice('Cadastre peças ou insumos no estoque para incluí-los nesta ordem.') : ''}`}
    ${disabled ? `<p class="muted"><strong>Mão de obra:</strong> ${money(labor)}</p>` : ''}
    <div class="os-total"><strong>Total da O.S.</strong><output id="budget-total">${money(total({budget,labor}))}</output></div>
  </fieldset>`;
}

function budgetLinesTable(lines) {
  return lines.length ? table(['Item', 'Qtd.', 'Preço', 'Subtotal'], lines.map(line => [
    safe(line.name), line.quantity, money(line.price), money(line.quantity * line.price)
  ])) : '';
}

async function embedBrandLogo(pdf) {
  const value = state?.branding?.find(item => item.id === 'primary')?.logo;
  if (!value) return null;
  try {
    let bytes;
    let type;
    if (value.startsWith('data:')) {
      const match = value.match(/^data:(image\/(?:png|jpeg));base64,(.+)$/i);
      if (!match) return null;
      type = match[1].toLowerCase();
      bytes = Uint8Array.from(atob(match[2]), char => char.charCodeAt(0));
    } else {
      const response = await fetch(value);
      if (!response.ok) return null;
      type = response.headers.get('content-type')?.split(';')[0].toLowerCase();
      bytes = new Uint8Array(await response.arrayBuffer());
    }
    if (type === 'image/png') return await pdf.embedPng(bytes);
    if (type === 'image/jpeg') return await pdf.embedJpg(bytes);
  } catch {}
  return null;
}

function documentShopLines() {
  const shop = shopData();
  const legacy = shop.street == null && shop.address?.match(/^(.+?,\s*(?:\d+[a-z]?|s\/n))\s*[-,]\s*(.+)$/i);
  const street = shop.street == null ? (legacy?.[1] || shop.address) : [shop.street,shop.number].filter(Boolean).join(', ');
  const city = [shop.municipality,shop.uf].filter(Boolean).join(' - ') || shop.city;
  const area = [shop.district || legacy?.[2],city].filter(Boolean).join(' - ');
  const contact = [shop.phone && 'Tel. '+shop.phone,shop.cnpj && 'CNPJ '+shop.cnpj].filter(Boolean).join(' | ');
  return [street,area,contact].filter(Boolean);
}

function pdfTypography(regular) {
  const charset = new Set(regular.getCharacterSet());
  const plain = value => [...String(value ?? '').normalize('NFC').replace(/\s+/g,' ').trim()]
    .map(ch => charset.has(ch.codePointAt(0)) ? ch : '?').join('');
  const wrap = (value, max, size, font = regular) => {
    const rows = [];
    let line = '';
    for (const word of plain(value).split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(next,size) <= max) { line = next; continue; }
      if (line) rows.push(line);
      line = '';
      for (const ch of word) {
        if (font.widthOfTextAtSize(line+ch,size) > max) { rows.push(line); line = ''; }
        line += ch;
      }
    }
    return [...rows, line];
  };
  return {plain,wrap};
}

function drawShopHeading(page, logo, quote, heading, issued, text, wrap, divider, regular, bold, purple, muted) {
  const {width,height}=page.getSize();
  const left=48, right=width-left;
  const logoWidth = logo ? 74 : 0;
  const x = logo ? left+logoWidth+10 : left;
  const space = right-x-(quote ? 155 : 202);
  const lines = documentShopLines().flatMap(line=>wrap(line,space,9));
  const names = wrap(brandCaption(),space,13,bold);
  const extra = (names.length-1)*15;
  const blockHeight = Math.max(52,21+extra+10.5*lines.length);
  const center = 50+blockHeight/2;
  if (logo) {
    const scaled = logo.scale(Math.min(logoWidth/logo.width,blockHeight/logo.height));
    page.drawImage(logo,{x:left+(logoWidth-scaled.width)/2,y:height-center-scaled.height/2,
      width:scaled.width,height:scaled.height});
  }
  const baseline=center-(extra+10.5*lines.length)/2+1;
  names.forEach((name,i)=>text(name,x,baseline+15*i,13,bold,purple));
  lines.forEach((line,i)=>text(line,x,baseline+extra+13+i*10.5,9,regular,muted));
  heading(center-12);
  text('Emissão em '+issued,right,center+24,9,regular,muted,true);
  const y=center+blockHeight/2+21;
  divider(y);
  return y+23;
}

// A altura reservada acompanha a quebra de linhas do termo em cada documento.
function pdfWarranty(pageWidth, regular, bold, ink, accent) {
  const margin = 48, size = 10, leading = 14, bottom = 40;
  const lines = [];
  for (const term of warrantyLines) {
    let current = '';
    for (const word of term.split(' ')) {
      const next = current ? current + ' ' + word : word;
      if (current && regular.widthOfTextAtSize(next, size) > pageWidth - 2 * margin) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    lines.push(current);
  }
  const firstLine = bottom + (lines.length - 1) * leading;
  const titleY = firstLine + 17;
  const ruleY = titleY + 15;
  return {
    bodyBottom: ruleY + 22,
    draw(pdf, pages = pdf.getPages()) {
      for (const page of pages) {
        page.drawLine({ start: { x: margin, y: ruleY }, end: { x: pageWidth - margin, y: ruleY },
          thickness: 0.8, color: accent, opacity: 0.45 });
        page.drawText(warrantyTitle, { x: margin, y: titleY, font: bold, size, color: accent });
        lines.forEach((text, index) => page.drawText(text, {
          x: margin, y: firstLine - index * leading, font: regular, size, color: ink
        }));
      }
    }
  };
}

async function createOrderPdf(item, kind = 'service') {
  const { PDFDocument, StandardFonts, rgb } = await import('/pdf-lib.js');
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const quote = kind === 'quote';
  const title = quote ? 'Orçamento' : 'Ordem de serviço';
  const person = client(item.clientId), device = equipment(item.equipmentId);
  const logo = await embedBrandLogo(pdf);
  const width = 595.28, height = 841.89, left = 48, right = width - left, span = right - left;
  const ink = rgb(.12,.14,.24), muted = rgb(.32,.35,.44), purple = rgb(.32,.21,.67);
  const pale = rgb(.952,.944,.995), light = rgb(.97,.974,.99), rule = rgb(.85,.86,.91), white = rgb(1,1,1);
  const footer = item.visitOrder ? null : pdfWarranty(width, regular, bold, ink, purple);
  const showWarrantyDate = footer && !quote && item.finalizedAt;
  const bottom = height - (footer?.bodyBottom ?? 62);
  const ref = orderNumber(item);
  const formatDay = day => day ? day.slice(0,10).split('-').reverse().join('/') : '—';
  const issued = formatDay(meta.today || localDay(new Date()));
  pdf.setTitle(title + ' | ' + ref);
  pdf.setAuthor(brandCaption());
  const {plain,wrap}=pdfTypography(regular);
  let page, y;
  const text = (value,x,top,size=10,font=regular,color=ink,alignRight=false,max=span) => {
    const str = plain(value);
    const w = font.widthOfTextAtSize(str,size);
    if (w > max) size *= max/w;
    page.drawText(str,{x:alignRight ? x - font.widthOfTextAtSize(str,size) : x,y:height-top,size,font,color});
  };
  const fill = (x,top,w,h,color) => page.drawRectangle({x,y:height-top-h,width:w,height:h,color});
  const divider = top => fill(left,top,span,.65,rule);
  function newPage() {
    page = pdf.addPage([width,height]);
    divider(28);
    const continuation = pdf.getPageCount()>1;
    const heading = top => {
      text(title,right,top,quote ? 25 : 21,bold,ink,true,213);
      text(ref,right,top+19,12,bold,purple,true);
    };
    if (continuation) {
      heading(63);
      text(brandCaption(),left,61,12,bold,purple,false,260);
      text(person.name,left,81,10,regular,muted,false,260);
      divider(101);
      y=119;
      return;
    }
    y = drawShopHeading(page, logo, quote, heading, issued, text, wrap, divider, regular, bold, purple, muted);

  }
  newPage();
  const label = (str,x,top) => text(str,x,top,8.5,bold,purple);
  const clientRows=wrap(person.name,222,11);
  const machineRows=wrap(device?model(device):'Não informado',244,11);
  const serialRows=device?wrap('Série '+(device.serial || '—'),244,9.5):[];
  label('CLIENTE',left,y);
  label('EQUIPAMENTO',left+248,y);
  y+=18;
  const dataRows=Math.max(clientRows.length+1,machineRows.length+serialRows.length);
  for(let i=0;i<dataRows;i++) {
    if(y>bottom) newPage();
    if(i<clientRows.length) text(clientRows[i],left,y,11);
    else if(i===clientRows.length) text(item.visitOrder?'Visita em '+formatDay(item.date)+' às '+item.time:'Entrada em '+formatDay(item.entry),left,y,9.5,regular,muted);
    if(i<machineRows.length) text(machineRows[i],left+248,y,11);
    else if(serialRows[i-machineRows.length]) text(serialRows[i-machineRows.length],left+248,y,9.5,regular,muted);
    y+=15;
  }
  if(!quote) {
    if(y+4>bottom) newPage();
    text(item.finalizedAt ? 'Conclusão em '+formatDay(localDay(item.finalizedAt)) : 'Status: '+meta.stages[item.stage],left,y+4,9.5,regular,muted);
    y+=17;
  }
  y+=6;
  divider(y);
  y+=25;
  const sections=item.visitOrder ?
    [['Técnico',item.technician],['Endereço da visita',item.address],['Defeito relatado',item.issue],['Serviço realizado',item.diagnosis]] :
    [['Defeito relatado',item.issue],['Diagnóstico',item.diagnosis]];
  for(const [heading,body] of sections) {
    const rows=wrap(body || 'Não informado',span-132,10.5);
    if(y+Math.min(rows.length-1,2)*15>bottom) newPage();
    text(heading,left,y,10,bold,muted);
    for(const line of rows) {
      if(y>bottom) newPage();
      text(line,left+132,y,10.5);
      y+=15;
    }
    y+=10;
  }
  y+=10;
  const columns=[left+12,left+272,left+375,right-12];
  function tableHeader() {
    text('Peças e mão de obra',left,y,14,bold);
    y+=13;
    fill(left,y,span,27,pale);
    ['Descrição','Qtd.','Valor unitário','Subtotal'].forEach((h,i)=>text(h,columns[i],y+17.5,9.5,bold,purple,i>0));
    y+=27;
  }
  const rows=[...item.budget,{name:'Mão de obra',quantity:1,price:item.labor}];
  const summaryHeight=showWarrantyDate ? 75 : 48;
  const rowLines=rows.map(row=>wrap(row.name,209,10));
  if(y+40+Math.min(16+rowLines[0].length*14,200)+(rows.length===1?summaryHeight:0)>bottom) newPage();
  tableHeader();
  rows.forEach((row,index)=>{
    const lines=rowLines[index];
    const last=index===rows.length-1;
    const block=16+14*lines.length+(last?summaryHeight:0);
    if(y+block>bottom && y>165) {newPage();tableHeader();}
    let start=0;
    while(start<lines.length) {
      const count=Math.min(lines.length-start,Math.floor((bottom-y-16)/14));
      if(count<1){newPage();tableHeader();continue;}
      const h=16+14*count;
      if(index%2) fill(left,y,span,h,light);
      for(let i=0;i<count;i++) text(lines[start+i],columns[0],y+19+i*14,10);
      if(!start){
        text(row.quantity,columns[1],y+19,10,regular,ink,true,43);
        text(money(row.price),columns[2],y+19,10,regular,muted,true,92);
        text(money(row.price*row.quantity),columns[3],y+19,10,bold,ink,true,103);
      }
      start+=count;
      y+=h;
      divider(y);
    }
  });
  if(y+summaryHeight>bottom) newPage();
  y+=23;
  fill(left,y,span,24,rgb(63/255,72/255,204/255));
  text(quote?'Total do orçamento':'Total da ordem de serviço',left+15,y+16,12,bold,white);
  text(money(total(item)),right-13,y+19,19,bold,white,true,244);
  if(showWarrantyDate) text('Garantia do serviço até '+formatDay(warrantyDate(item)),left,y+46,10,bold,purple);
  footer?.draw(pdf);
  const pages=pdf.getPages();
  pages.forEach((current,i)=>{
    page=current;
    text(ref+'   /   '+(i+1)+' de '+pages.length,right,height-(item.visitOrder?38:85),8.5,regular,muted,true);
  });
  return new File([await pdf.save()], `${kind === 'quote' ? 'Orcamento' : 'OS'}-${item.number}.pdf`, { type: 'application/pdf' });
}

function entryPlaceDate(item) {
  const day = new Date((item.entry || localDay(new Date())) + 'T12:00:00-03:00');
  return (shopData().city || shopData().address || 'Mundo da Impressora') + ', ' + day.toLocaleDateString('pt-BR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo'
  });
}

async function createReceiptPdf(item, payment = null) {
  const { PDFDocument, StandardFonts, rgb } = await import('/pdf-lib.js');
  const pdf = await PDFDocument.create();
  const pageSize = [595.28, 841.89];
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink=rgb(.12,.14,.24), muted=rgb(.32,.35,.44), purple=rgb(.32,.21,.67);
  const {plain,wrap}=pdfTypography(regular);
  const footer = pdfWarranty(pageSize[0], regular, bold, ink, purple);
  let page, y;
  const startPage = () => { page = pdf.addPage(pageSize); y = pageSize[1] - 55; };
  const line = (value, font = regular, size = 10, color = ink) => {
    for (const row of wrap(value ?? '—',pageSize[0]-96,size,font)) {
      if (y < 48) startPage();
      page.drawText(row,{x:48,y,size,font,color});
      y-=16;
    }
    y-=2;
  };
  startPage();
  const title = payment ? 'Recibo de pagamento' : 'Comprovante de entrada';
  pdf.setTitle(title+' | '+orderNumber(item));
  pdf.setAuthor(brandCaption());
  const right=pageSize[0]-48;
  const text=(value,x,top,size,font,color,alignRight=false)=>{
    const str=plain(value);
    page.drawText(str,{x:alignRight ? x-font.widthOfTextAtSize(str,size) : x,y:pageSize[1]-top,size,font,color});
  };
  const heading=top=>{
    text(title,right,top,Math.min(17,192/bold.widthOfTextAtSize(title,1)),bold,ink,true);
    text(orderNumber(item),right,top+19,12,bold,purple,true);
  };
  const divider=top=>page.drawRectangle({x:48,y:pageSize[1]-top-.65,width:right-48,height:.65,color:rgb(.85,.86,.91)});
  divider(28);
  const issued=(meta.today || localDay(new Date())).slice(0,10).split('-').reverse().join('/');
  y=pageSize[1]-drawShopHeading(page,await embedBrandLogo(pdf),false,heading,issued,text,wrap,divider,regular,bold,purple,muted);
  if (payment) {
    const reference = payment.visitId ? 'Visita técnica' : 'Ordem de serviço';
    line(reference + ' · ' + orderNumber(item), bold, 13, purple);
    if (payment.visitId) line('Cobrança nº ' + payment.number);
    y -= 12;
    line('Recebemos de ' + client(item.clientId).name + ' a importância de', regular, 12);
    y -= 10;
    line(money(payment.total), bold, 20, purple);
    y -= 12;
    line('Pagamento em ' + timestamp(payment.paidAt) + (payment.method ? ' via ' + payment.method : '') + '.', regular, 12);
    return new File([await pdf.save()], `Recibo-${item.number}.pdf`, { type:'application/pdf' });
  }
  line(`Cliente: ${client(item.clientId).name}`, regular, 10);
  const machine = equipment(item.equipmentId);
  line(`Equipamento: ${model(machine)} | Série: ${machine.serial}`);
  line(`Entrada: ${date(item.entry)} | Previsão: ${date(item.due)}`);
  line(`Contador: ${item.meterIn ?? 'Não informado'}`);
  y -= 8;
  line('DEFEITO RELATADO', bold, 10, purple);
  line(item.issue || 'Não informado');
  y -= 8;
  line('ACESSÓRIOS RECEBIDOS', bold, 10, purple);
  line(item.accessories.join(', ') || 'Nenhum registrado');
  const signatureExtra = (wrap(brandCaption(),234,10,bold).length-1)*11;
  const blockHeight = footer.bodyBottom + 75 + signatureExtra;
  if (y < blockHeight) startPage();
  const signature = (label, x, end) => {
    page.drawLine({ start: { x, y: y - 29 }, end: { x: end, y: y - 29 }, thickness: 0.6, color: ink });
    const rows = wrap(label,end-x,10,bold);
    const size = 10;
    rows.forEach((row,i) => page.drawText(row, { x: (x + end - bold.widthOfTextAtSize(row,size)) / 2, y: y - 43 - i*(size+1), font:bold, size, color:ink }));
  };
  signature(brandCaption(), 48, 282);
  signature('Cliente', pageSize[0] - 282, pageSize[0] - 48);
  const stamp = entryPlaceDate(item);
  const stampSize = Math.min(10, (pageSize[0] - 96) / regular.widthOfTextAtSize(stamp, 1));
  page.drawText(stamp, { x: (pageSize[0] - regular.widthOfTextAtSize(stamp, stampSize)) / 2, y: y - 66 - signatureExtra, font: regular, size: stampSize, color: ink });
  const excess = y - blockHeight;
  page.setHeight(pageSize[1] - excess);
  page.translateContent(0, -excess);
  page.resetPosition();
  footer.draw(pdf, [page]);
  return new File([await pdf.save()], `Comprovante-${item.number}.pdf`, { type: 'application/pdf' });
}

function downloadPdf(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}


async function saveDocument(pending,file) {
  if (!file) return;
  try { await saveVisitFile(file); }
  catch(e){ formError(e); }
}

function confirmAction(pending) {
  if(pending.completion) return button('Já enviei • concluir OS e gerar cobrança','confirm-completion',{css:'primary'});
  if(pending.file.name.startsWith('Orcamento-') && !pending.item.quoteSentAt && !pending.item.approval && !pending.item.finalizedAt && total(pending.item)>0 && !meta.trackingRestricted)
    return button('Já enviei • solicitar aprovação','confirm-quote',{css:'primary'});
  return '';
}

async function confirmDelivery(target,completion) {
  const p=pendingDocumentShare;
  if(!p || target.disabled || submitting || Boolean(p.completion)!==completion)return;
  target.disabled=true; submitting=true;
  try{
    if(completion){
      const c=p.completion;
      await execute('manual-stage',c.id,{stage:9,draft:c.record,decision:c.needsApproval?'Aprovado':undefined},c.expectedVersion);
      pendingCompletion=null;
    }else{
      if(!p.file.name.startsWith('Orcamento-'))return;
      await execute('send-quote',p.item.id,{},p.version);
    }
    pendingDocumentShare=null;
    showOrder(p.item.id,completion?'details':'budget');
    toast(completion?'OS concluída. Confira o financeiro.':'Orçamento aguardando aprovação.');
  }catch(e){formError(e)}finally{submitting=false;target.disabled=false}
}

async function emailDraft(target){
  const p=pendingDocumentShare;
  if(!p?.file || target.disabled)return;
  target.disabled=true;
  try{
    const params=new URL(p.email).searchParams;
    const subject=params.get('subject')||p.file.name;
    const message=params.get('body')||subject;
    const address=client(p.item.clientId).email?.trim()||'';
    const to=/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(address)?address:'';
    const enc=t=>btoa(unescape(encodeURIComponent(t)));
    const wrap=b=>b.match(/.{1,76}/g).join('\r\n');
    const pdf=(await readFile(p.file)).split(',')[1];
    const name=p.file.name.replace(/[^A-Za-z0-9_.-]/g,'_');
    const lines=['X-Unsent: 1','To: '+to,'Subject: =?UTF-8?B?'+enc(subject)+'?=','MIME-Version: 1.0',
      'Content-Type: multipart/mixed; boundary="os-documento"','','--os-documento',
      'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',wrap(enc(message)),
      '--os-documento','Content-Type: application/pdf','Content-Disposition: attachment; filename="'+name+'"',
      'Content-Transfer-Encoding: base64','',wrap(pdf),'--os-documento--',''];
    downloadPdf(new File([lines.join('\r\n')],name.replace(/\.pdf$/,'.eml'),{type:'message/rfc822'}));
    toast('Abra o arquivo .eml em um aplicativo de e-mail compatível e confira o destinatário.');
  }catch(e){if(e.name!=='AbortError')formError(e)}finally{target.disabled=false}
}
function emailButtons(href){
  return button('E-mail com anexo','draft-email',{glyph:'envelope-simple'})+
    '<a class="button" data-action="share-email" href="'+safe(href)+'">E-mail com anexo manual</a>';
}

async function directOrderPdf(id, email) {
  const item = order(id);
  try {
    const file = await createOrderPdf(item);
    if (!email) return saveDocument({item, file}, file);
    const person = client(item.clientId);
    const subject = encodeURIComponent('Ordem de serviço ' + orderNumber(item));
    const message = encodeURIComponent(`Olá, ${person.name}. Segue a ${orderNumber(item)} em PDF.`);
    const href = `mailto:${encodeURIComponent(person.email || '')}?subject=${subject}&body=${message}`;
    pendingDocumentShare = {item, file, email: href};
    openDialog('Enviar OS por e-mail', orderNumber(item),
      `<p>Confira o destinatário e o anexo antes do envio.</p>${emailButtons(href)}`, '', {width:'narrow'});
  } catch (error) { formError(error); }
}

function documentSendButtons(item, file, subject, message) {
  const person = client(item.clientId);
  const email = `mailto:${encodeURIComponent(person.email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  pendingDocumentShare = { item, file, email, version };
  return `<div class="send-channel-stack">
    <strong>${safe(file.name)}</strong>
    ${button('WhatsApp Web', 'share-whatsapp', { glyph: 'whatsapp-logo', css: 'primary' })}
    <p class="muted">Na janela do PDF, clique em Copiar arquivo. Abra a conversa, pressione Ctrl+V e confira a prévia antes de enviar.</p>
    ${emailButtons(email)}
    ${button('Salvar PDF', 'save-share-pdf', { glyph: 'download-simple' })}
  </div>`;
}

async function shareTargetOptions() {
  if (!pendingDocumentShare) return;
  const pending = pendingDocumentShare;
  const { item, file, email } = pending;
  try {
    pending.orderPdf = file;
  } catch (error) {
    return formError(error);
  }
  if (pending !== pendingDocumentShare) return;
  const content = `<div class="send-channel-stack">
    <strong>${safe(file.name)}</strong>
    <p class="muted">Escolha uma conversa no WhatsApp Web e arraste o PDF da janela flutuante para ela.</p>
    ${button('WhatsApp Web', 'share-whatsapp', { css: 'primary', glyph: 'whatsapp-logo' })}
    ${emailButtons(email)}
    ${button('Salvar PDF', 'save-order-pdf', { glyph: 'download-simple' })}
    ${confirmAction(pending)}
  </div>`;
  openDialog('Compartilhar PDF', orderNumber(item), content, '', { width: 'narrow' });
}

async function shareWhatsApp(target, item) {
  if (target.disabled) return;
  target.disabled = true;
  const output = dialog.querySelector('.form-error');
  if (output) output.textContent = '';
  try {
    const pending = item ? null : pendingDocumentShare;
    const source = item || pending?.item;
    const file = item ? await createOrderPdf(item)
      : pending?.file;
    if (!file) throw new Error('Abra a ordem novamente para gerar o PDF.');
    const pdfBase64 = (await readFile(file)).split(',')[1];
    if (!target.isConnected || !dialog.open) return;
    const result = await api('/api/desktop/whatsapp-web', { pdfName: file.name, pdfBase64 });
    if (!result.dragReady) throw new Error('A janela do PDF não abriu. Atualize o aplicativo e tente novamente.');
    toast('Na janela do PDF, copie o arquivo e cole na conversa com Ctrl+V.');
  } catch (error) {
    if (target.isConnected) formError(new Error(error.message+' Você também pode usar Salvar PDF e anexar o arquivo como documento no WhatsApp.'));
  } finally { target.disabled = false; }
}

function serviceSendOptions(item, file) {
  const person = client(item.clientId);
  const message = `Olá, ${person.name}. Segue o PDF da ${orderNumber(item)}. O serviço está pronto para retirada e a garantia vai até ${date(warrantyDate(item))}.`;
  const subject = `Ordem de serviço ${orderNumber(item)}`;
  return documentSendButtons(item, file, subject, message);
}

function entryReceiptSendOptions(item, file) {
  const person = client(item.clientId);
  const message = `Olá, ${person.name}. Segue o comprovante de entrada da ${orderNumber(item)}.`;
  const subject = `Comprovante de entrada ${orderNumber(item)}`;
  return documentSendButtons(item, file, subject, message);
}

async function sendPaymentReceipt(id) {
  try {
    const payment = state.charges.find(c => c.id === id && c.status === 'Pago');
    if (!payment) throw new Error('Pagamento indisponível.');
    const item = payment.visitId ? chargeVisit(payment) : order(payment.orderId);
    if (!item) throw new Error('Ordem indisponível.');
    const file = await createReceiptPdf(item, payment);
    const person = client(item.clientId);
    const subject = 'Recibo de pagamento · ' + orderNumber(item);
    const message = `Olá, ${person.name}. Segue o recibo de pagamento de ${money(payment.total)} referente à ${orderNumber(item)}.`;
    openDialog('Enviar recibo de pagamento', orderNumber(item) + ' · ' + person.name,
      documentSendButtons(item, file, subject, message), '', {width:'narrow'});
  } catch (error) {
    toast('Não foi possível preparar o recibo: ' + error.message, 'error');
  }
}

async function sendEntryReceipt(id) {
  try {
    const item = order(id);
    const file = await createReceiptPdf(item);
    openDialog('Enviar comprovante de entrada', `${orderNumber(item)} · ${client(item.clientId).name}`,
      entryReceiptSendOptions(item, file), '', { width: 'narrow' });
  } catch (error) {
    toast(`Não foi possível preparar o comprovante: ${error.message}`, 'error');
  }
}

async function finishOrderFromPreview(send) {
  if (!pendingCompletion || submitting) return;
  submitting = true;
  const pending = pendingCompletion;
  try {
    const current = order(pending.id);
    if (pending.needsApproval && !dialog.querySelector('[data-revised-approval]')?.checked)
      throw new Error('Confirme a aprovação do novo orçamento antes de concluir.');
    const pdfOrder = {
      ...current, ...pending.record, finalizedAt: new Date().toISOString(), warrantyUntil: addCalendarDays(meta.today, 90),
      budget: pending.record.budget.map(part => {
        const stock = state.stock.find(entry => entry.id === part.stockId);
        return { ...part, name: stock?.name ?? 'Peça ou insumo', type: stock?.type ?? '' };
      })
    };
    const file = await createOrderPdf(pdfOrder);
    if(send){
      const content=serviceSendOptions(pdfOrder,file);
      pendingDocumentShare.completion=pending;
      openDialog('Enviar PDF para o cliente',orderNumber(current),content+
        notice('Após enviar, confirme a conclusão para baixar o estoque e registrar a cobrança. Fechar sem confirmar descarta as edições desta prévia.')+
        confirmAction(pendingDocumentShare),'',{width:'narrow'});
      return;
    }
    await execute('manual-stage',pending.id,{stage:9,draft:pending.record,
      decision:pending.needsApproval?'Aprovado':undefined},pending.expectedVersion);
    pendingCompletion=null;
    showOrder(pending.id,'details');
    toast('OS concluída. Confira o salvamento do PDF.');
    await saveVisitFile(file);
  } catch (error) {
    formError(error);
  } finally {
    submitting = false;
  }
}

function sendOptions(item, file) {

  const person = client(item.clientId);
  const link = meta.trackingRestricted ? '' : publicLink(item);
  const content = `Olá, ${person.name}. Segue o orçamento em PDF da ${orderNumber(item)} no valor de ${money(total(item))}.${/^https?:/.test(link)?' Acompanhamento: '+link:''}`;
  return documentSendButtons(item, file, `Orçamento ${orderNumber(item)}`, content);
}

async function previewQuote(id,visitItem) {
  const item = visitItem || order(id);
  const layer = registrationDialog;
  if (!item || layer.open) return;
  openDialog('Visualizar PDF', (visitItem?'Visita técnica · ':'Orçamento · ') + orderNumber(item),
    '<div class="pdf-view" aria-live="polite">Preparando PDF…</div>',
    '<div class="pdf-controls" hidden><button type="button" aria-label="Página anterior">‹</button><span></span><button type="button" aria-label="Próxima página">›</button><button type="button" aria-label="Diminuir zoom">−</button><button type="button" aria-label="Aumentar zoom">+</button></div>',
    {target:layer,width:'wide pdf-preview'});
  const view = layer.querySelector('.pdf-view');
  const controls = layer.querySelector('.pdf-controls');
  const [prev,next,minus,plus] = controls.querySelectorAll('button');
  let task, rendering, pageNo = 1, zoom = 1;
  const active = () => layer.open && view.isConnected;
  layer.addEventListener('close', () => {
    rendering?.cancel();
    task?.destroy();
    view.replaceChildren();
  }, {once:true});
  try {
    if (!Promise.withResolvers) Promise.withResolvers = function() {
      let resolve,reject;
      const promise = new this((a,b)=>{resolve=a;reject=b});
      return {promise,resolve,reject};
    };
    const [file,reader,worker] = await Promise.all([
      createOrderPdf(item,visitItem?'service':'quote'),import('/pdf-reader.js'),import('/pdf-render.js')
    ]);
    if (!active()) return;
    globalThis.pdfjsWorker = worker;
    const data = await file.arrayBuffer();
    if (!active()) return;
    task = reader.getDocument({data,isEvalSupported:false,useSystemFonts:true});
    const pdf = await task.promise;
    async function draw() {
      if (!active()) return;
      controls.querySelectorAll('button').forEach(b=>b.disabled=true);
      try {
        const page = await pdf.getPage(pageNo);
        if (!active()) return;
        const canvas = document.createElement('canvas');
        const viewport = page.getViewport({scale:2.5});
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute('aria-label','Página '+pageNo+(visitItem?' da ordem de serviço':' do orçamento'));
        rendering = page.render({canvasContext:canvas.getContext('2d'),viewport});
        await rendering.promise;
        if (!active()) return;
        rendering = null;
        view.replaceChildren(canvas);
        view.parentElement.scrollTo(0,0);
        controls.querySelector('span').textContent = pageNo+' / '+pdf.numPages;
        controls.hidden = false;
        prev.disabled = pageNo===1;
        next.disabled = pageNo===pdf.numPages;
        function resize(delta) {
          zoom+=delta;
          canvas.style.width=(zoom*100)+'%';
          minus.disabled=zoom<=1;
          plus.disabled=zoom>=3;
        }
        resize(0);
        minus.onclick=()=>resize(-.5);
        plus.onclick=()=>resize(.5);
      } catch {
        if (active()) view.textContent='Não foi possível exibir esta página. Feche a prévia e tente novamente.';
      }
    }
    prev.onclick=()=>{pageNo--;draw()};
    next.onclick=()=>{pageNo++;draw()};
    await draw();
  } catch {
    if (active()) view.textContent='Não foi possível abrir o PDF. Feche a prévia e tente novamente.';
  }
}


function budgetView(item) {
  return `<section class="budget-ready">
    ${quotePdfPreview(item)}
    ${item.approval ? notice(`Orçamento ${item.approval.decision.toLowerCase()} em ${timestamp(item.approval.at)}.`) : ''}
    ${total(item)===0 ? notice('Orçamento sem valor. Para incluir preços, edite o atendimento. Você pode enviar uma cópia sem solicitar aprovação.') : item.finalizedAt || item.approval ? notice('O reenvio preserva a decisão do cliente e o status da OS.') : ''}
    <div class="quote-actions">
      ${button('Visualizar PDF', 'preview-quote', {id:item.id,glyph:'eye'})}
      ${button('Enviar PDF para o cliente', 'send-quote', { id: item.id, glyph: 'paper-plane-tilt', css: 'primary', extra: '' })}
    </div>
  </section>`;
}

function openSendQuote(id, file) {
  const item = order(id);
  openDialog('Enviar orçamento', `${orderNumber(item)} · ${client(item.clientId).name}`,
    sendOptions(item, file) + (meta.trackingRestricted ? '' : confirmAction(pendingDocumentShare)), '', { width: 'narrow' });
}

async function sendQuote(id) {
  if (submitting) return;
  submitting = true;
  try {
    const file = await createOrderPdf(order(id), 'quote');
    showOrder(id, 'budget');
    openSendQuote(id, file);
  } catch (error) {
    formError(error);
  } finally {
    submitting = false;
  }
}

function documentsView(item) {
  const charge = state.charges.find(record => record.orderId === item.id);
  return `<div class="detail-list">
      ${item.photos?.length || item.pdf ? `<h3 class="subheading">Anexos salvos</h3>
        ${item.photos?.length ? `<div class="photo-grid">${item.photos.map((photo, index) =>
          `<div class="photo"><img src="${safe(photo)}" alt="Foto da impressora ${index + 1}"></div>`).join('')}</div>` : ''}
        ${item.pdf ? `<a href="/api/media/pdf/${encodeURIComponent(item.id)}">${safe(item.pdf.name)}</a>` : ''}` : ''}
      <h3 class="subheading">Enviar documentos</h3>
      <div class="toolbar-group">
        ${button('Enviar PDF da OS', 'send-os-copy', {id:item.id,css:'primary',glyph:'paper-plane-tilt'})}
        ${button('Enviar comprovante', 'send-entry', {id:item.id,glyph:'paper-plane-tilt'})}
        ${button('Enviar orçamento', 'send-quote', {id:item.id,glyph:'paper-plane-tilt'})}
      </div>
      <h3 class="subheading">Comprovantes</h3><div class="toolbar-group">${printLink('Comprovante de entrada', 'entrada', item.id)}${printLink('Etiqueta de identificação', 'etiqueta', item.id, 'barcode')}</div>
      ${sessionUser?.role === 'admin' ? `
      <h3 class="subheading documents-charge">Cobrança</h3>
      ${charge ? `<div class="toolbar-group">${chip(charge.status, charge.status === 'Pago' ? 5 : 2)} <strong>${money(charge.total)}</strong>
        ${charge.status === 'Pago' ? printLink('Recibo de pagamento', 'cobranca', charge.id, 'receipt') : charge.status === 'Pendente' ? button('Registrar pagamento', 'pay', { id: charge.id }) : ''}</div>` :
        item.finalizedAt && total(item) > 0 ? `<div>${button('Gerar cobrança', 'invoice', { id: item.id, css: 'primary', glyph: 'receipt' })}</div>` :
          '<p>A cobrança fica disponível após a conclusão de uma OS com valor.</p>'}` : ''}
    </div>`;
}

function showHistory(id) {
  const machine = equipment(id);
  const records = state.orders.filter(item => item.equipmentId === id).sort((a, b) => b.number - a.number);
  openDialog('Histórico do equipamento', `${model(machine)} · Série ${machine.serial}`, `
    <div class="detail-list">${coverageFor(id)}
    <p><strong>Cliente</strong> ${safe(client(machine.clientId).name)} · <strong>Patrimônio</strong> ${safe(machine.asset || '—')}</p>
    ${table(['OS', 'Entrada', 'Defeito / diagnóstico', 'Peças e insumos', 'Status', ''], records.map(item => [
      orderNumber(item), date(item.entry), recordName(item.issue, item.diagnosis), safe(item.budget.map(line => `${line.quantity} × ${line.name}`).join(', ') || '—'), stageChip(item.stage),
      recordActions(iconButton('Abrir atendimento', 'open-order', 'clipboard-text', item.id))
    ]), 'Nenhuma ordem para este equipamento')}</div>`, button('Nova OS para este equipamento', 'new-order', { id, css: 'primary', glyph: 'plus' }), { width: 'wide' });
}

function activity() {
  const low = state.stock.filter(hasLowStock);
  const alerts = low.map(item => `<button type="button" class="search-result" data-action="edit-stock" data-id="${safe(item.id)}">
    <span class="metric-symbol amber">${icon('package')}</span><span><strong>${safe(item.name)}</strong><small>${item.amount} un. em estoque · mínimo de ${item.minimum} un.</small></span></button>`);
  const events = state.activities.slice(0, 12).map(item => `<div class="activity-item"><span class="metric-symbol">${icon('clipboard-text')}</span><span>
    <strong>OS-${item.number} ${safe(item.text)}</strong><small>${timestamp(item.at)}</small></span></div>`);
  const demo = state.demo ? `<div style="margin-top:14px">${button('Remover dados de demonstração', 'confirm-demo', { css: 'danger' })}</div>` : '';
  openDialog('Atividade e alertas', 'Estoque mínimo e últimas movimentações das ordens.', `
    <h3 class="subheading">Estoque</h3>${alerts.join('') || '<p class="muted">Nenhum item atingiu o nível mínimo.</p>'}
    <h3 class="subheading" style="margin-top:16px">Ordens de serviço</h3>${events.join('') || '<p class="muted">As novas movimentações aparecerão aqui.</p>'}${demo}`, '', { width: 'narrow' });
}

function chargeVisit(charge) {
  return state.visits.find(visit => visit.id === charge.visitId);
}

function showPayment(id) {
  const item = state.charges.find(record => record.id === id && record.status === 'Pendente');
  if (!item) return;
  const visit = item.visitId ? chargeVisit(item) : null;
  if (item.visitId && !visit) return toast('Visita indisponível.', 'error');
  if (visit) return dialogAction('payment', id, {}, 'Recebimento registrado.');
  const reference = orderNumber(item);
  openDialog('Registrar pagamento', `${reference} · ${money(item.total)}`,
    select('Forma de pagamento', 'method', meta.paymentMethods, 'Pix', { required: true }), saveFooter('Confirmar recebimento'), { width: 'narrow', form: 'payment', id });
}

function routeOptions() {
  const values = state.visits.filter(item => item.status === 'Agendada');
  const technicians = [...new Set(values.map(item => item.technician))].sort();
  if (!technicians.length) return toast('Nenhuma visita agendada.', 'error');
  openDialog('Montar rota', 'As paradas seguem a ordem dos horários agendados.', formGrid([
    input('Data', 'date', values.some(item => item.date === meta.today) ? meta.today : [...values].sort((a, b) => a.date.localeCompare(b.date))[0].date, { type: 'date', required: true }),
    select('Técnico', 'technician', technicians, technicians[0], { required: true }),
    '<div class="route-options full" id="route-preview"></div>'
  ]), '', { form: 'route', width: 'narrow' });
  updateRoute();
}

function updateRoute() {
  const form = dialog.querySelector('[data-form=route]');
  const values = Object.fromEntries(new FormData(form));
  const visits = state.visits.filter(item => item.status === 'Agendada' && item.date === values.date && item.technician === values.technician).sort((a, b) => a.time.localeCompare(b.time));
  const output = form.querySelector('#route-preview');
  if (!visits.length) {
    output.innerHTML = '<p class="muted">Nenhuma visita agendada para este período.</p>';
    return;
  }
  const routes = [];
  for (let i = 0; i < visits.length; i += 4) routes.push(visits.slice(i, i + 4));
  output.innerHTML = visits.map(item => `<p class="muted">${safe(item.time)} · ${safe(client(item.clientId).name)} · ${safe(item.address)}</p>`).join('') +
    routes.map((group, index) => `<div><a class="button primary" target="_blank" rel="noopener noreferrer" href="${safe(mapUrl(group.at(-1).address, group.slice(0, -1).map(item => item.address)))}">${icon('map-trifold')}${routes.length === 1 ? 'Abrir rota' : `Abrir trecho ${index + 1}`}</a></div>`).join('');
}

function searchResults(query) {
  if (!query.trim()) return empty('Busque ordens, clientes ou equipamentos', 'Também é possível usar um número de série.', 'magnifying-glass');
  const make = (title, subtitle, id, action, glyph) => `<button type="button" class="search-result" data-action="${action}" data-id="${safe(id)}">
    <span class="metric-symbol">${icon(glyph)}</span><span><strong>${safe(title)}</strong><small>${safe(subtitle)}</small></span></button>`;
  return [
    ...state.orders.filter(item => orderMatch(item, { query, stage: '' })).slice(0, 5).map(item => make(orderNumber(item), `${model(equipment(item.equipmentId))} · ${client(item.clientId).name}`, item.id, 'open-order', 'clipboard-text')),
    ...state.equipment.filter(item => matches(query, [model(item), item.serial])).slice(0, 4).map(item => make(model(item), item.serial, item.id, 'history', 'printer')),
    ...state.clients.filter(item => matches(query, [item.name, item.document, item.email])).slice(0, 4).map(item => make(item.name, item.type, item.id, 'edit-client', 'users'))
  ].join('') || empty('Nenhum registro encontrado', 'Tente buscar por outro termo.', 'magnifying-glass');
}

function openSearch() {
  searchReturn = document.activeElement;
  openDialog('Buscar no sistema', '', `<div class="search-box">${searchField('global', '', 'Nome, OS, número de série…')}</div><div id="global-results">${searchResults('')}</div>`, '', { width: 'narrow' });
  dialog.querySelector('[data-filter=global]').focus();
}

function calculateBudget(form) {
  return {
    labor: form.elements.labor ? cents(form.elements.labor.value) : order(form.dataset.id).labor,
    budget: [...form.querySelectorAll('.budget-line')].map(row => ({
      stockId: row.querySelector('[name=stockId]').value,
      quantity: Number(row.querySelector('[name=quantity]').value),
      price: cents(row.querySelector('[name=unitPrice]').value)
    }))
  };
}

function updateTotal() {
  const form = dialog.querySelector('[data-form=budget], [data-form=order], [data-form=visit]');
  if (!form?.querySelector('#budget-total')) return;
  form.querySelector('#budget-total').textContent = money(total(calculateBudget(form)));
}

function formError(error, target = dialog) {
  const output = target.querySelector('.form-error');
  if (target.open && output) output.textContent = error.message;
  else toast(error.message, 'error');
}

async function dialogAction(command, id, record, message, tab) {
  if (submitting) return;
  submitting = true;
  try {
    await execute(command, id, record, dialog.open ? Number(dialog.dataset.version) : version);
    if (tab) showOrder(id, tab);
    else if (dialog.open) dialog.close();
    toast(message);
  } catch (error) {
    formError(error);
  } finally {
    submitting = false;
  }
}

function confirmOrderDeletion(id) {
  const item = order(id);
  if (!item) return;
  const linkedCharges = state.charges.filter(charge => charge.orderId === id);
  const canDelete = linkedCharges.length === 0 || item.stage === 5 && sessionUser?.role === 'admin';
  const chargeTotal = linkedCharges.reduce((sum, charge) => sum + charge.total, 0);
  const message = !canDelete
    ? notice(linkedCharges.length && item.stage === 5
      ? 'Apenas o administrador pode excluir uma OS entregue com cobrança vinculada.'
      : 'Esta OS possui cobrança vinculada. A exclusão fica disponível após a entrega.', 'warning')
    : linkedCharges.length
      ? notice(`A exclusão é permanente. A cobrança vinculada de ${money(chargeTotal)} também será removida do financeiro${linkedCharges.some(charge => charge.status === 'Pago') ? ', incluindo esse valor dos recebimentos registrados' : ''}.`, 'warning')
      : notice('A exclusão é permanente e remove os dados e as atividades desta OS.', 'warning');
  const footer = button('Cancelar', 'close', { css: 'plain' }) +
    button('Excluir ordem', 'delete-order', { id, glyph: 'trash', css: 'danger', extra: canDelete ? '' : 'disabled' });
  openDialog(`Excluir ${orderNumber(item)}?`, `${model(equipment(item.equipmentId))} · ${client(item.clientId).name}`, message, footer, { width: 'narrow' });
}

function confirmClientDeletion(id) {
  const item = client(id);
  if (!item) return;
  const equipmentIds = new Set(state.equipment.filter(record => record.clientId === id).map(record => record.id));
  const orders = state.orders.filter(record => record.clientId === id || equipmentIds.has(record.equipmentId));
  const visits = state.visits.filter(record => record.clientId === id || equipmentIds.has(record.equipmentId));
  if(visits.some(v=>v.finalizedAt))return openDialog('Cliente com visita concluída',item.name,
    notice('O cadastro está vinculado a uma ordem de visita concluída e não pode ser excluído.','warning'),button('Fechar','close'),{width:'narrow'});
  const contracts = state.contracts.filter(record => equipmentIds.has(record.equipmentId));
  const charges = state.charges.filter(record => record.clientId === id || orders.some(order => order.id === record.orderId));
  const hasLinks = equipmentIds.size + orders.length + visits.length + contracts.length + charges.length > 0;
  const paid = charges.filter(record => record.status === 'Pago').reduce((sum, record) => sum + record.total, 0);
  const pending = charges.filter(record => record.status === 'Pendente').reduce((sum, record) => sum + record.total, 0);
  const isAdmin = sessionUser?.role === 'admin';
  const blockedForRole = hasLinks && !isAdmin && orders.length > 0;
  const details = [
    equipmentIds.size && `${equipmentIds.size} equipamento(s)`,
    orders.length && `${orders.length} O.S.`,
    visits.length && `${visits.length} visita(s)`,
    contracts.length && `${contracts.length} contrato(s)`
  ].filter(Boolean).join(', ');
  const message = blockedForRole
    ? notice('Apenas o administrador pode excluir um cliente com ordens de serviço ou cobranças vinculadas.', 'warning')
    : hasLinks
      ? notice(`A exclusão permanente também removerá ${details || 'os cadastros vinculados'}${charges.length ? `. Serão excluídas ${charges.length} cobrança(s)${paid ? `, abatendo ${money(paid)} dos recebimentos` : ''}${pending ? ` e ${money(pending)} dos valores pendentes` : ''}` : ''}.`, 'warning')
      : notice('A exclusão é permanente e remove os dados deste cliente.', 'warning');
  const footer = button('Cancelar', 'close', { css: 'plain' }) +
    button('Excluir cliente', 'delete-client', { id, glyph: 'trash', css: 'danger', extra: blockedForRole ? 'disabled' : '' });
  openDialog(`Excluir ${item.name}?`, item.type, message, footer, { width: 'narrow' });
}

function confirmEquipmentDeletion(id) {
  const item = equipment(id);
  if (!item) return;
  const orderCount = state.orders.filter(record => record.equipmentId === id).length;
  const visitCount = state.visits.filter(record => record.equipmentId === id).length;
  const contractCount = state.contracts.filter(record => record.equipmentId === id).length;
  const hasLinks = orderCount + visitCount + contractCount > 0;
  const details = [orderCount && `${orderCount} O.S.`, visitCount && `${visitCount} visita(s)`, contractCount && `${contractCount} contrato(s)`].filter(Boolean).join(', ');
  const message = hasLinks
    ? notice(`Este equipamento está vinculado a ${details}. Remova esses vínculos antes de excluí-lo.`, 'warning')
    : notice('A exclusão é permanente e remove a ficha deste equipamento.', 'warning');
  const footer = button('Cancelar', 'close', { css: 'plain' }) +
    button('Excluir equipamento', 'delete-equipment', { id, glyph: 'trash', css: 'danger', extra: hasLinks ? 'disabled' : '' });
  openDialog(`Excluir ${model(item)}?`, `${client(item.clientId).name} · Série ${item.serial}`, message, footer, { width: 'narrow' });
}

function confirmStockDeletion(id) {
  const item = state.stock.find(record => record.id === id);
  if (!item) return;
  const orderCount = [...state.orders,...state.visits].filter(order => order.budget?.some(line => line.stockId === id)).length;
  const hasLinks = orderCount > 0;
  const message = hasLinks
    ? notice(`Este item está vinculado a ${orderCount} ordem(ns) ou visita(s) e não pode ser excluído.`, 'warning')
    : notice(`A exclusão é permanente e remove ${item.amount} unidade(s) do cadastro de estoque.`, 'warning');
  const footer = button('Cancelar', 'close', { css: 'plain' }) +
    button('Excluir item', 'delete-stock', { id, glyph: 'trash', css: 'danger', extra: hasLinks ? 'disabled' : '' });
  openDialog(`Excluir ${item.name}?`, `${item.sku} · Saldo: ${item.amount} un.`, message, footer, { width: 'narrow' });
}

function closeRecordMenus(except = null) {
  document.querySelectorAll('.record-menu-popover:not([hidden])').forEach(menu => {
    const wrap = menu.closest('.record-menu-wrap');
    if (wrap === except) return;
    menu.hidden = true;
    wrap?.querySelector('[data-action="record-menu"]')?.setAttribute('aria-expanded', 'false');
  });
}

async function handleSubmit(event) {
  if (event.target.matches('form[data-shop]')) {
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    const form = event.target;
    try {
      const values = Object.fromEntries(new FormData(form));
      await execute('branding', 'primary', values);
      toast('Dados da loja salvos.');
    } catch (error) {
      form.querySelector('output').textContent = error.message;
    } finally { submitting = false; }
    return;
  }
  const authForm = event.target.closest('form[data-auth]');
  if (authForm) {
    event.preventDefault();
    const output = authForm.querySelector('.form-error');
    const values = Object.fromEntries(new FormData(authForm));
    try { await api(`/api/auth/${authForm.dataset.auth}`, values); location.reload(); }
    catch (error) { output.textContent = error.message; }
    return;
  }
  const usersForm = event.target.closest('form[data-form="create-user"]');
  if (usersForm) {
    event.preventDefault();
    const output = usersForm.querySelector('.form-error');
    const values = Object.fromEntries(new FormData(usersForm));
    try {
      await api('/api/auth/users', values);
      managedUsers = (await api('/api/auth/users')).users;
      renderShell(); toast(values.role === 'admin' ? 'Usuário administrador criado.' : 'Usuário técnico criado.');
    } catch (error) { output.textContent = error.message; }
    return;
  }
  const userEditForm = event.target.closest('form[data-form="update-user"]');
  if (userEditForm) {
    event.preventDefault();
    const output = userEditForm.querySelector('.form-error');
    const values = Object.fromEntries(new FormData(userEditForm));
    try {
      await api(`/api/auth/users/${encodeURIComponent(userEditForm.dataset.id)}`, values, 'PATCH');
      if (values.password && sessionUser.id === userEditForm.dataset.id) {
        toast('Senha atualizada. Entre novamente com a nova senha.');
        location.reload();
        return;
      }
      managedUsers = (await api('/api/auth/users')).users;
      renderShell();
      toast(values.password ? 'Usuário atualizado. A nova senha já está ativa.' : 'Nome de usuário atualizado.');
    } catch (error) { output.textContent = error.message; }
    return;
  }
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  const command = form.dataset.form;
  if (command === 'route' || submitting) return;
  const target = form.closest('dialog');
  const formData = new FormData(form);
  const record = command === 'order' ? orderFields(form, formData) : Object.fromEntries(formData);
  const id = form.dataset.id;
  if (command === 'visit') return submitVisit(form,record,id,event.submitter?.name==='finishVisit');
  if (command === 'stock') record.price = cents(record.price);
  if (command === 'contract') record.monthly = cents(record.monthly);
  if (command === 'budget') return dialogAction('budget', id, calculateBudget(form), 'Orçamento salvo.', 'budget');
  if (command === 'stage') return dialogAction('stage', id, record, 'Status atualizado.', 'service');
  if (command === 'order' && id && order(id).stage === 7 && (!order(id).reopenHistory?.length || event.submitter?.name === 'finishOrder')) return openCompletionPreview(id, record, Number(target.dataset.version));
  submitting = true;
  form.querySelector('button[type=submit]').disabled = true;
  try {
    const newId = await execute(command, id, record, Number(target.dataset.version));
    if (target === registrationDialog) {
      target.close();
      returnToIntake(command, newId);
      toast(command === 'client' ? 'Cliente cadastrado e selecionado.' : 'Equipamento cadastrado e selecionado.');
      return;
    }
    if (command === 'order' && id) {
      showOrder(newId, 'details');
      toast('Atendimento salvo; status mantido.');
    } else if (command === 'order') {
      showOrder(newId, 'details');
      toast('Ordem de serviço aberta.');
    }
    else target.close();
    if (command !== 'order') toast(command === 'payment' ? 'Recebimento registrado.' : 'Cadastro salvo.');
  } catch (error) {
    formError(error, target);
  } finally {
    submitting = false;
    const submit = form.querySelector('button[type=submit]');
    if (submit) submit.disabled = false;
  }
}

async function handleClick(event) {
  const menuWrap = event.target.closest('.record-menu-wrap');
  closeRecordMenus(menuWrap);
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, id, tab, decision } = target.dataset;
  if (!action) return;
  if (action.startsWith('edit-')) return editDirectory(action.slice(5), id);
  switch (action) {
    case 'finish-drive-setup':
      installingDrive = false;
      sessionStorage.removeItem('setup-drive');
      return go('overview');
    case 'drive-mobile':
    case 'drive-backup':
    case 'drive-disconnect':
      target.disabled = true;
      try {
        await api('/api/drive/' + action.slice(6), {});
        toast(action === 'drive-mobile' ? 'Sincronização ativada.' : action === 'drive-backup' ? 'Backup salvo no Drive.' : 'Google Drive desconectado.');
      } catch (error) { toast(error.message, 'error'); }
      finally { await refresh(true); }
      return;
    case 'logout': return api('/api/auth/logout', {}).then(() => location.reload()).catch(error => toast(error.message, 'error'));
    case 'navigate':
      if (id === 'orders') filters.orders.stage = '';
      return go(id);
    case 'menu':
      mobile = !mobile;
      renderShell();
      return;
    case 'search': return openSearch();
    case 'activity': return activity();
    case 'open-share-options': return shareTargetOptions();
    case 'direct-order-pdf': return directOrderPdf(id, false);
    case 'direct-order-email': return directOrderPdf(id, true);
    case 'save-share-pdf': return saveDocument(pendingDocumentShare, pendingDocumentShare?.file);
    case 'whatsapp-order': return shareWhatsApp(target, order(id));
    case 'share-whatsapp': return shareWhatsApp(target);
    case 'save-order-pdf': return saveDocument(pendingDocumentShare, pendingDocumentShare?.orderPdf);
    case 'draft-email': return emailDraft(target);
    case 'confirm-completion': return confirmDelivery(target,true);
    case 'confirm-quote': return confirmDelivery(target,false);
    case 'share-email':
      if (pendingDocumentShare?.file) {
        toast('Anexe o PDF no aplicativo de e-mail.');
        return saveDocument(pendingDocumentShare, pendingDocumentShare.file);
      }
      return;
    case 'close': {
      const layer = target.closest('dialog');
      if (!(layer === registrationDialog && submitting)) layer.close();
      return;
    }
    case 'new-order': return newOrder(id);
    case 'remove-logo': return dialogAction('branding', 'primary', { logo: '' }, 'Logomarca removida.');
    case 'register-order-party': {
      const clientId = target.closest('form').elements.clientId.value;
      if (id === 'equipment' && !clientId) return;
      return editDirectory(id, '', { context: clientId, target: registrationDialog });
    }
    case 'open-order': return showOrder(id);
    case 'reopen-order': return reopenPrompt(id);
    case 'confirm-reopen-order': return confirmReopening(id);
    case 'change-status': return changeStatus(id);
    case 'order-tab': return switchOrderTab(id, tab);
    case 'record-menu': {
      const menu = target.closest('.record-menu-wrap')?.querySelector('.record-menu-popover');
      if (!menu) return;
      if (!menu.hidden) {
        closeRecordMenus();
        return;
      }
      menu.hidden = false;
      const anchor = target.getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      const gap = 5;
      const pad = 8;
      const top = anchor.bottom + bounds.height + gap <= window.innerHeight - pad
        ? anchor.bottom + gap
        : Math.max(pad, anchor.top - bounds.height - gap);
      const left = Math.min(window.innerWidth - bounds.width - pad, Math.max(pad, anchor.right - bounds.width));
      menu.style.top = `${top}px`;
      menu.style.left = `${left}px`;
      target.setAttribute('aria-expanded', 'true');
      return;
    }
    case 'delete-visit-prompt': {
      closeRecordMenus();
      const v = state.visits.find(item => item.id === id);
      if (!v || sessionUser?.role !== 'admin') return;
      const charges = state.charges.filter(c => c.visitId === id);
      let warning = 'A exclusão da visita é permanente.';
      if (charges.length) warning += ' As cobranças vinculadas também serão excluídas do financeiro.';
      if (charges.some(c => c.status === 'Pago' || c.paidAt)) warning += ' Isso inclui recebimentos já registrados.';
      if (v.finalizedAt && v.budget?.length) warning += ' O estoque não será alterado.';
      return openDialog('Excluir ordem de visita?', client(v.clientId).name + ' · ' + date(v.date) + ' às ' + v.time,
        notice(warning, 'warning'), button('Cancelar', 'close', {css:'plain'}) +
        button('Excluir ordem', 'delete-visit', {id, glyph:'trash', css:'danger'}), {width:'narrow'});
    }
    case 'delete-visit': return dialogAction('delete-visit', id, {}, 'Ordem de visita excluída.');
    case 'delete-order-prompt':
      closeRecordMenus();
      return confirmOrderDeletion(id);
    case 'delete-order': return dialogAction('delete-order', id, {}, 'Ordem de serviço excluída.');
    case 'delete-client-prompt':
      closeRecordMenus();
      return confirmClientDeletion(id);
    case 'delete-client': return dialogAction('delete-client', id, {}, 'Cliente excluído.');
    case 'delete-equipment-prompt':
      closeRecordMenus();
      return confirmEquipmentDeletion(id);
    case 'delete-equipment': return dialogAction('delete-equipment', id, {}, 'Equipamento excluído.');
    case 'delete-stock-prompt':
      closeRecordMenus();
      return confirmStockDeletion(id);
    case 'delete-stock': return dialogAction('delete-stock', id, {}, 'Item de estoque excluído.');
    case 'history': return showHistory(id);
    case 'orders-filter':
      filters.orders.stage = id;
      filters.orders.query = '';
      return go('orders');
    case 'view':
      filters[page].view = id;
      document.querySelectorAll('.segments [data-action=view]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.id === id)));
      document.querySelector('#order-display').innerHTML = orderDisplay(page);
      return;
    case 'add-line':
      dialog.querySelector('#budget-lines').insertAdjacentHTML('beforeend', budgetLine());
      dialog.querySelector('.budget-line:last-child select').focus();
      updateTotal();
      return;
    case 'remove-line':
      target.closest('.budget-line').remove();
      updateTotal();
      return;
    case 'visit-route-link': return;
    case 'visit-document': return showVisitOrder(id);
    case 'visit-preview':
    case 'visit-save':
    case 'visit-send': return visitPdfAction(action,id,target);
    case 'preview-quote': return previewQuote(id);
    case 'send-quote': return sendQuote(id);
    case 'advance-order': {
      const stage = Number(target.dataset.next);
      const editor = dialog.open && dialog.querySelector('form[data-form="order"]');
      if (editor && !editor.reportValidity()) return;
      const draft = editor ? orderFields(editor) : undefined;
      return dialogAction('advance-order', id, {stage, draft}, meta.stages[stage], dialog.open ? 'details' : undefined);
    }
    case 'save-completion': return finishOrderFromPreview(false);
    case 'send-completion': return finishOrderFromPreview(true);
    case 'record-decision':
      return dialogAction('decision', id, { decision }, 'Decisão registrada.', 'budget');
    case 'reopen-quote':
      return dialogAction('reopen-quote', id, {}, 'Orçamento reaberto.', 'budget');
    case 'invoice': return dialogAction('invoice', id, {}, 'Cobrança gerada.', 'documents');
    case 'pay': return showPayment(id);
    case 'route': return routeOptions();
    case 'reset-period':
      if (id === 'finance') financeFrom = financeTo = '';
      else reportFrom = reportTo = '';
      document.querySelector('#content').innerHTML = renderPage();
      return;
    case 'confirm-demo':
      return openDialog('Remover dados de demonstração?', 'Os registros cadastrados por você serão preservados, assim como os exemplos vinculados a eles.',
        notice('Essa remoção é definitiva.', 'warning'), button('Cancelar', 'close') + button('Remover exemplos', 'clear-demo', { css: 'danger' }), { width: 'narrow' });
    case 'clear-demo':
      return dialogAction('clear-demo', '', {}, 'Dados de demonstração removidos.');
    case 'print': return window.print();
    case 'send-os-copy': {
      try {
        const item=order(id);
        const file=await createOrderPdf(item);
        if(target.isConnected) openDialog('Enviar PDF da OS',file.name,
          documentSendButtons(item,file,'Ordem de serviço '+orderNumber(item),'Segue a ordem de serviço em PDF.'),'',{width:'narrow'});
      }catch(e){formError(e)}
      return;
    }
    case 'send-payment': return sendPaymentReceipt(id);
    case 'send-entry': return sendEntryReceipt(id);
    case 'back-orders': return location.assign('/#orders');
    case 'tracking-decision': return trackingDecision(decision);
  }
}

function handleInput(event) {
  const input = event.target;
  const key = input.dataset.filter;
  if (key === 'global') {
    document.querySelector('#global-results').innerHTML = searchResults(input.value);
  } else if (key === 'stage' && filters[page]) {
    filters[page].stage = input.value;
    document.querySelector('#order-display').innerHTML = orderDisplay(page);
  } else if (filters[key]) {
    filters[key].query = input.value;
    document.querySelector('#order-display').innerHTML = orderDisplay(key);
  } else if (directorySpecs[key]) {
    listSearch[key] = input.value;
    document.querySelector('#directory-table').innerHTML = directoryTable(key);
  } else if (input.closest('[data-form=budget], [data-form=order], [data-form=visit]') && (input.closest('.budget-line') || input.name === 'labor')) {
    if (input.name === 'stockId') {
      const stock = state.stock.find(item => item.id === input.value);
      if (stock) input.closest('.budget-line').querySelector('[name=unitPrice]').value = currencyField(stock.price);
    }
    updateTotal();
  }
}

const readFile = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Não foi possível abrir a imagem.'));
  reader.readAsDataURL(file);
});

async function handleChange(event) {
  const element = event.target;
  const key = element.dataset.filter ?? '';
  const form = element.form;
  if (['finance-from', 'finance-to', 'report-from', 'report-to'].includes(key)) {
    if (key === 'finance-from') financeFrom = element.value;
    if (key === 'finance-to') financeTo = element.value;
    if (key === 'report-from') reportFrom = element.value;
    if (key === 'report-to') reportTo = element.value;
    document.querySelector('#content').innerHTML = renderPage();
    document.querySelector(`[data-filter=${key}]`).focus();
  } else if (element.hasAttribute('data-order-client')) {
    updateIntakeEquipment(form);
  } else if (element.hasAttribute('data-order-equipment')) {
    updateIntakeSelection(form);
  } else if (element.hasAttribute('data-visit-client')) {
    form.elements.equipmentId.replaceChildren(new Option('Sem equipamento definido', ''),
      ...equipmentOptions(element.value).filter(([id]) => equipment(id).clientId === element.value).map(([id, text]) => new Option(text, id)));
    form.elements.address.value = element.value ? addressText(client(element.value)) : '';
  } else if (element.hasAttribute('data-brand-logo')) {
    const file = element.files?.[0];
    const logoForm = element.closest('[data-form="branding"]');
    const output = logoForm?.querySelector('.form-error');
    if (!file) return;
    if (file.size > 1_048_576 || !/^image\/(png|jpeg)$/.test(file.type)) {
      element.value = '';
      if (output) output.textContent = 'Selecione uma imagem PNG ou JPG de até 1 MB.';
      return;
    }
    if (submitting) return;
    const preview = document.querySelector('#brand-logo-preview');
    const savedLogo = state.branding?.find(item => item.id === 'primary')?.logo ?? '';
    try {
      const source = await readFile(file);
      if (!preview || !element.isConnected) return;
      preview.innerHTML = `<img src="${safe(source)}" alt="Prévia da logomarca">`;
      submitting = true;
      element.disabled = true;
      if (output) output.textContent = 'Salvando logomarca…';
      await execute('branding', 'primary', { logo: source });
      toast('Logomarca salva e ficará armazenada até ser substituída ou removida.');
    } catch (error) {
      if (preview?.isConnected) preview.innerHTML = savedLogo
        ? `<img src="${safe(savedLogo)}" alt="Logomarca atual">`
        : `<div>${icon('image')}<span>Nenhuma logomarca selecionada</span></div>`;
      if (output?.isConnected) output.textContent = error.message;
    } finally {
      submitting = false;
      if (element.isConnected) {
        element.disabled = false;
        element.value = '';
      }
    }
  } else if (form?.dataset.form === 'route') updateRoute();
}

function handleDrag() {
  app.addEventListener('dragstart', event => {
    const card = event.target.closest('.kanban-card');
    if (!card) return;
    dragged = card.dataset.id;
    event.dataTransfer.setData('text/plain', dragged);
    event.dataTransfer.effectAllowed = 'move';
  });
  app.addEventListener('dragover', event => {
    const column = event.target.closest('.kanban-col');
    if (!column || !dragged) return;
    event.preventDefault();
    app.querySelectorAll('.kanban-col.over').forEach(item => item.classList.remove('over'));
    column.classList.add('over');
  });
  app.addEventListener('drop', event => {
    const column = event.target.closest('.kanban-col');
    if (!column || !dragged) return;
    event.preventDefault();
    const id = dragged;
    const stage = Number(column.dataset.stage);
    dragged = '';
    column.classList.remove('over');
    const current = order(id);
    if (!current || current.stage === stage) return;
    if (stage === 7 || (current.finalizedAt && current.stage === 7)) {
      showOrder(id);
      return changeStatus(id, stage);
    }
    dialogAction('stage', id, { stage }, 'Status atualizado.');
  });
  app.addEventListener('dragend', () => {
    dragged = '';
    app.querySelectorAll('.kanban-col.over').forEach(item => item.classList.remove('over'));
  });
}

let trackingRoute;
let trackingRevision;
function trackingQuoteDocument(record, quote) {
  return `<article class="service-preview quote-pdf-preview">
    <header><span class="eyebrow">Orçamento</span><h2>${orderNumber(record)}</h2><p>${safe(record.client)} · ${safe(record.machine)} · Série ${safe(record.serial)}</p></header>
    <section><h3>Atendimento</h3>
      <p><strong>Defeito relatado</strong>${safe(record.issue || 'Não informado')}</p>
      <p><strong>Diagnóstico</strong>${safe(record.diagnosis || 'Não informado')}</p>
    </section>
    <section><h3>Peças e mão de obra</h3>
      ${quote.items.length ? table(['Peça ou insumo', 'Qtd.', 'Unitário', 'Subtotal'], quote.items.map(line => [safe(line.name), line.quantity, money(line.price), money(line.quantity * line.price)])) : '<p>Nenhuma peça ou insumo registrado.</p>'}
      <p><strong>Mão de obra</strong>${money(quote.labor)}</p>
      <div class="total-line"><strong>Total do orçamento</strong><output>${money(quote.total)}</output></div>
    </section>
    <section class="quote-approval-note"><strong>Autorização do serviço</strong><span>Use os botões abaixo para aprovar ou recusar este orçamento.</span></section>
  </article>`;
}

function renderTracking(record) {
  document.title = brandCaption(record.companyName);
  const quote = record.quote;
  trackingRevision = quote?.revision;
  app.innerHTML = `<main class="public-shell"><article class="panel public-card quote-public-card">
    ${brandMarkup(record.logo, record.companyName)}<div><h1>Acompanhar ordem #${record.number}</h1><p>${safe(record.machine)}</p></div>
    <div class="summary-row">${chip(record.stage, record.stageIndex)}</div>
    ${record.quoteSentAt && !quote?.approval ? '<p class="tracking-hint">Verifique seu WhatsApp ou a caixa de entrada do e-mail (seu orçamento já foi enviado).</p>' : ''}
    <p>Entrada em <strong>${date(record.entry)}</strong> · Previsão de entrega <strong>${date(record.due)}</strong></p>
    ${quote ? `${trackingQuoteDocument(record, quote)}
      ${quote.approval ? notice(`Orçamento ${quote.approval.decision.toLowerCase()} em ${timestamp(quote.approval.at)}.`) : ''}
      ${quote.available ? `<div class="toolbar-group">${button('Aprovar orçamento', 'tracking-decision', { css: 'primary', glyph: 'check', extra: 'data-decision="Aprovado"' })}
      ${button('Recusar', 'tracking-decision', { css: 'danger', extra: 'data-decision="Recusado"' })}</div>` : ''}
    ` : ''}</article></main>`;
}

async function trackingDecision(decision) {
  if (submitting) return;
  submitting = true;
  app.querySelectorAll('[data-action=tracking-decision]').forEach(item => { item.disabled = true; });
  try {
    renderTracking(await api(trackingRoute, { decision, revision: trackingRevision }));
    toast('Sua decisão foi registrada.');
  } catch (error) {
    toast(error.message, 'error');
    const latest = await api(trackingRoute).catch(() => null);
    if (latest) renderTracking(latest);
    else app.querySelectorAll('[data-action=tracking-decision]').forEach(item => { item.disabled = false; });
  } finally {
    submitting = false;
  }
}

function renderPrint(kind, id) {
  const charge = kind === 'cobranca' ? state.charges.find(item => item.id === id && item.status === 'Pago') : null;
  const visitReceipt = Boolean(charge?.visitId);
  const item = visitReceipt ? chargeVisit(charge) : order(kind === 'cobranca' ? charge?.orderId : id);
  if (!item) throw new Error('Documento indisponível.');
  const person = client(item.clientId);
  let sheet;
  if (kind === 'etiqueta') {
    const machine = equipment(item.equipmentId);
    sheet = `<section class="print-sheet barcode-sheet"><h1>${orderNumber(item)}</h1>
      <p>${safe(model(machine))}<br>Série ${safe(machine.serial)}</p><img src="/api/media/barcode/${safe(item.id)}" alt="Código de barras da ${orderNumber(item)}"></section>`;
  } else if (kind === 'cobranca') {
    const reference = visitReceipt
      ? `a visita técnica ${safe(orderNumber(item))}`
      : `a ordem de serviço ${safe(orderNumber(item))}`;
    sheet = `<section class="print-sheet">${serviceOrderBrandMarkup(item, 'Recibo de pagamento')}<h1>Recibo de pagamento</h1>
      ${visitReceipt ? `<p>Cobrança nº ${safe(charge.number)}</p>` : ''}
      <p>Recebemos de <strong>${safe(person.name)}</strong> a importância de <strong>${money(charge.total)}</strong> para ${reference}.</p>
      <p>Recebimento em ${timestamp(charge.paidAt)}${charge.method ? ' via ' + safe(charge.method) : ''}.</p></section>`;
  } else {
    const machine = equipment(item.equipmentId);
    const printTerms = `<style>
      @page { margin: 12mm 15mm }
      .entry-heading {display:flex;align-items:center;gap:10pt;border-block:1px solid #d9dbe8;padding:21pt 0;break-inside:avoid;color:#5036ab;font:bold 13pt/1.2 Arial,sans-serif}
      .entry-heading img {width:74pt;height:52pt;object-fit:contain}
      .entry-heading .entry-store {flex:1;min-width:0}
      .entry-heading .entry-ref {text-align:right;font-size:12pt}
      .entry-heading .entry-ref h1 {margin:0 0 5pt;font:bold 17pt/1.1 Arial,sans-serif;color:#1f243d}
      .entry-heading small {display:block;color:#525970;font:normal 9pt/1.2 Arial,sans-serif;margin-top:4pt}
      .entry-sheet>p {font:normal 10pt/1.8 Arial,sans-serif;color:#292e40}
      .entry-sheet>p b {display:block;color:#5034ba;text-transform:uppercase}
      @media screen and (max-width:680px){.entry-heading{flex-wrap:wrap}.entry-heading .entry-ref{width:100%;text-align:left}.entry-heading img{width:56pt}}
      .entry-end { break-inside: avoid; min-width: 0 }
      .entry-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 24px; margin: 40px 0 16px; font-size: 10pt; text-align: center }
      .entry-fields span { border-top: 1px solid; padding-top: 5px; font-weight: bold }
      .entry-fields div { grid-column: 1 / -1 }
    </style>`;
    sheet = `${printTerms}<section class="print-sheet entry-sheet"><header class="entry-heading">
        ${shopData().logo ? `<img src="${safe(shopData().logo)}" alt="Logomarca">` : ''}
        <div class="entry-store">${safe(brandCaption())}<small>${documentShopLines().map(safe).join('<br>')}</small></div>
        <div class="entry-ref"><h1>Comprovante de entrada</h1>${safe(orderNumber(item))}<small>Emissão em ${safe((meta.today || localDay(new Date())).slice(0,10).split('-').reverse().join('/'))}</small></div>
      </header>
      <p>Cliente: ${safe(person.name)}<br>Equipamento: ${safe(model(machine))} | Série: ${safe(machine.serial)}<br>Entrada: ${date(item.entry)} | Previsão: ${date(item.due)}<br>Contador: ${item.meterIn ?? '—'}</p>
      <p><b>Defeito relatado</b>${safe(item.issue)}</p>
      <p><b>Acessórios recebidos</b>${safe(item.accessories.join(', ') || 'Nenhum registrado')}</p>
      <div class="entry-end">
        <div class="entry-fields"><span>${safe(brandCaption())}</span><span>Cliente</span><div>${safe(entryPlaceDate(item))}</div></div>
        ${warrantyFooter}
      </div></section>`;
  }
  const actions = charge
    ? button('Enviar', 'send-payment', {glyph:'paper-plane-tilt', css:'primary', id:charge.id})
    : kind === 'entrada'
    ? button('Enviar', 'send-entry', { glyph: 'paper-plane-tilt', css: 'primary', id: item.id }) + button('Voltar', 'back-orders', { glyph: 'arrow-left' }) + button('Imprimir', 'print', { glyph: 'printer' })
    : button('Imprimir', 'print', { css: 'primary', glyph: 'printer' });
  app.innerHTML = `<main class="print-shell"><div class="print-actions">${actions}</div>${sheet}</main>`;
}

async function initialize() {
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);
  document.addEventListener('submit', handleSubmit);
  const path = location.pathname;
  try {
    if (path.startsWith('/acompanhar/')) {
      trackingRoute = `/api/tracking/${path.split('/').at(-1)}`;
      renderTracking(await api(trackingRoute));
      setInterval(() => {
        if (!document.hidden && !submitting && !app.contains(document.activeElement)) api(trackingRoute).then(renderTracking).catch(() => {});
      }, 12000);
      return;
    }
    const auth = await api('/api/auth/status');
    if (!auth.initialized || !auth.user) { renderAuth(auth.initialized, auth.logo, auth.companyName); return; }
    sessionUser = auth.user;
    syncState(await api('/api/state'));
    if (path.startsWith('/imprimir/')) {
      const [, , kind, id] = path.split('/');
      renderPrint(kind, id);
      return;
    }
    page = pageInfo.has(location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
    if (sessionUser.role !== 'admin' && ['finance', 'reports', 'users', 'branding', 'connections'].includes(page)) page = 'overview';
    const integration = new URLSearchParams(location.search).get('integration');
    if (integration?.startsWith('drive-')) {
      toast(integration === 'drive-connected' ? 'Google Drive conectado.' : 'A conexão com o Drive não foi concluída.', integration === 'drive-connected' ? '' : 'error');
      history.replaceState(null, '', '/#connections');
    }
    renderShell();
    handleDrag();
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (registrationDialog.open || dialog.open && dialog.querySelector('[data-order-client]')) return;
        openSearch();
      }
    });
    registrationDialog.addEventListener('cancel', event => {
      if (submitting) event.preventDefault();
    });
    dialog.addEventListener('close', () => {
      if (searchReturn?.isConnected) searchReturn.focus();
      searchReturn = null;
    });
    setInterval(() => {
      if (!document.hidden && !dialog.open && !dragged && !document.activeElement?.matches('input,select,textarea')) refresh().catch(() => {});
    }, 9000);
  } catch (error) {
    app.innerHTML = `<main class="public-shell"><section class="panel public-card">${brandMarkup()}
      ${empty('Não foi possível abrir esta página', error.message, 'warning-circle')}
      <a class="button" href="${safe(path)}">Tentar novamente</a></section></main>`;
  }
}

initialize();
