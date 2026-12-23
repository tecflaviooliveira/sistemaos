const randomUUID = () => crypto.randomUUID();

export const stages = [
  'Aguardando avaliação técnica', 'Equipamento em análise técnica', 'Aguardando aprovação do cliente',
  null, 'Equipamento pronto para ser retirado', 'Concluído', 'Serviço recusado',
  'Aprovada', 'Aguardando Retirada', 'Pronto para retirar'
];

export const technologies = ['Jato de tinta', 'Laser', 'Térmica', 'Tanque de tinta', 'Matricial'];
export const priorities = ['Normal', 'Alta', 'Urgente'];
export const itemTypes = ['Peça', 'Insumo'];
export const paymentMethods = ['Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Outro'];
export const timezone = 'America/Sao_Paulo';
export const localDate = (date = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format(date);
const addDays = (value, days) => {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

const demoDate = (offset) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return localDate(date);
};

const demoPeople = [
  ['Camila Nogueira', 'Pessoa física'], ['Studio Horizonte', 'Pessoa jurídica'],
  ['Lucas Ferreira', 'Pessoa física'], ['Papelaria Central', 'Pessoa jurídica'],
  ['Mariana Costa', 'Pessoa física'], ['Clínica Vitta', 'Pessoa jurídica'],
  ['Ricardo Alves', 'Pessoa física'], ['Mercado Primavera', 'Pessoa jurídica'],
  ['Juliana Ramos', 'Pessoa física'], ['Henrique Lima', 'Pessoa física']
];

const demoMachines = [
  ['Epson', 'EcoTank L3250', 'Tanque de tinta'], ['HP', 'LaserJet Pro M404dn', 'Laser'],
  ['Brother', 'DCP-L2540DW', 'Laser'], ['Canon', 'PIXMA G3110', 'Tanque de tinta'],
  ['Epson', 'EcoTank L4260', 'Tanque de tinta'], ['Zebra', 'ZD220', 'Térmica'],
  ['HP', 'DeskJet Ink Advantage 2774', 'Jato de tinta'], ['Epson', 'TM-T20X', 'Térmica'],
  ['Brother', 'HL-L2360DW', 'Laser'], ['Canon', 'MAXIFY GX6010', 'Tanque de tinta']
];

export function sampleData() {
  const clients = demoPeople.map(([name, type], i) => ({
    id: `c${i + 1}`, name, type, document: '', email: `cliente${i + 1}@example.com`,
    phone: '', zip: '', address: '', district: '', city: '', uf: '', fiscal: ''
  }));
  const equipment = demoMachines.map(([brand, model, technology], i) => ({
    id: `e${i + 1}`, clientId: clients[i].id, brand, model, technology, serial: `DEMO-${2520 + i}`,
    asset: i % 2 ? `PAT-${102 + i}` : ''
  }));
  const stock = [
    { id: 's1', name: 'Rolete de tração HP', sku: 'PÇ-001', type: 'Peça', amount: 2, minimum: 5, price: 8800 },
    { id: 's2', name: 'Tinta preta Epson T544', sku: 'IN-024', type: 'Insumo', amount: 3, minimum: 5, price: 6990 },
    { id: 's3', name: 'Fusor Brother DCP', sku: 'PÇ-016', type: 'Peça', amount: 1, minimum: 2, price: 48000 },
    { id: 's4', name: 'Toner Brother TN-2370', sku: 'IN-028', type: 'Insumo', amount: 15, minimum: 5, price: 16800 },
    { id: 's5', name: 'Kit de limpeza', sku: 'IN-032', type: 'Insumo', amount: 23, minimum: 5, price: 4590 }
  ];
  const faults = ['Impressão com falhas', 'Atolamento de papel', 'Impressora não reconhece toner',
    'Linhas na impressão', 'Impressora não liga', 'Falha na leitura de etiquetas', 'Papel não é puxado',
    'Impressão irregular', 'Manchas no papel', 'Vazamento de tinta', 'Impressão com falhas', 'Ruídos na impressão'];
  const state = {
    clients, equipment, stock, orders: [], visits: [], contracts: [], charges: [], branding: [],
    activities: [], sequence: 1061, demo: true
  };
  const pattern = [3, 2, 3, 4, 0, 2, 3, 0, 2, 0, 4, 3, 5, 5, 5];
  state.orders = pattern.map((stage, i) => {
    const closed = stage >= 4;
    const equipmentId = equipment[i % equipment.length].id;
    const entry = demoDate(-(Math.floor(i / 2) + 1));
    return {
      id: `o${i + 1}`, number: 1060 - i, equipmentId, clientId: equipment[i % equipment.length].clientId,
      stage, stageVersion: 2, priority: i === 2 ? 'Urgente' : i === 4 ? 'Alta' : 'Normal', token: randomUUID(),
      createdAt: new Date(`${entry}T15:00:00-03:00`).toISOString(),
      entry, due: demoDate([1, 3, 5, 0, 2, 4][i % 6]), technician: stage >= 2 ? ['Ana Lima', 'Paulo Reis'][i % 2] : '',
      issue: faults[i % faults.length], accessories: ['Cabo de força'], checks: [], photos: [],
      meterIn: 3200 + i * 120, meterOut: closed ? 3210 + i * 120 : null,
      diagnosis: closed ? 'Limpeza e calibração do conjunto de impressão.' : '',
      budget: [], labor: closed ? [32000, 48500, 94000][i % 3] : stage === 2 ? 19500 : 0,
      quoteSentAt: stage === 2 ? new Date(`${entry}T15:00:00-03:00`).toISOString() : null,
      quoteToken: stage === 2 ? randomUUID() : null,
      approval: stage >= 3 ? { decision: 'Aprovado', at: new Date(`${entry}T15:00:00-03:00`).toISOString() } : null,
      finalizedAt: closed ? `${stage === 5 ? demoDate(-2) : demoDate(0)}T10:00:00-03:00` : null,
      warrantyUntil: closed ? addDays(stage === 5 ? demoDate(-2) : demoDate(0), 90) : '', commission: 10
    };
  });
  state.charges = state.orders.filter(order => order.stage === 5).map((order, i) => ({
    id: `f${i + 1}`, orderId: order.id, number: order.number, clientId: order.clientId,
    total: order.labor, technician: order.technician, commission: Math.round(order.labor * .1),
    status: 'Pago', openedAt: `${demoDate(0)}T10:00:00-03:00`, paidAt: `${demoDate(0)}T11:00:00-03:00`, method: 'Pix'
  }));
  return state;
}

export function emptyData() {
  return {
    clients: [], equipment: [], stock: [], orders: [], visits: [], contracts: [],
    charges: [], branding: [], activities: [], sequence: 1000, demo: false
  };
}

export const total = order => (order.labor ?? 0) + (order.budget ?? []).reduce((value, item) => value + item.quantity * item.price, 0);

export class Invalid extends Error {}
function requireValue(value, message) {
  if (!value) throw new Invalid(message);
}

const clean = (value, size = 500) => String(value ?? '').trim().slice(0, size);
const fields = (source, names) => Object.fromEntries(names.map(name => [name, clean(source[name], 2000)]));
const count = (value, label, max = 1e9) => {
  const parsed = Number(value);
  requireValue(Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= max, `${label} inválido.`);
  return parsed;
};
const optionalCount = (value, label) => value === '' || value == null ? null : count(value, label);
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value).toJSON()?.slice(0, 10) === value;
const findBy = (records, id, label) => {
  const record = records.find(item => item.id === id);
  requireValue(record, `${label} não encontrado.`);
  return record;
};

function saveRecord(records, id, record, label) {
  if (id) {
    Object.assign(findBy(records, id, label), record);
    return id;
  }
  const newId = randomUUID();
  records.push({ id: newId, ...record });
  return newId;
}

function saveClient(state, id, source) {
  const record = fields(source, ['name', 'type', 'document', 'email', 'phone', 'zip', 'address', 'district', 'city', 'uf', 'fiscal']);
  requireValue(record.name, 'Informe o nome do cliente.');
  requireValue(['Pessoa física', 'Pessoa jurídica'].includes(record.type), 'Selecione o tipo de cliente.');
  if (record.document) {
    const digits = record.document.replace(/\D/g, '');
    requireValue(digits.length === (record.type === 'Pessoa física' ? 11 : 14), 'Confira a quantidade de dígitos do CPF ou CNPJ.');
    requireValue(!state.clients.some(client => client.id !== id && client.document.replace(/\D/g, '') === digits), 'Documento já vinculado a um cliente.');
  }
  return saveRecord(state.clients, id, record, 'Cliente');
}

function saveEquipment(state, id, source) {
  const record = fields(source, ['clientId', 'brand', 'model', 'technology', 'serial', 'asset']);
  findBy(state.clients, record.clientId, 'Cliente');
  requireValue(record.brand && record.model && record.serial, 'Informe marca, modelo e número de série.');
  requireValue(technologies.includes(record.technology), 'Selecione a tecnologia da impressora.');
  requireValue(!state.equipment.some(machine => machine.id !== id && machine.serial.toLowerCase() === record.serial.toLowerCase()), 'Número de série já cadastrado.');
  return saveRecord(state.equipment, id, record, 'Equipamento');
}

function saveStock(state, id, source) {
  const record = fields(source, ['name', 'sku', 'type']);
  requireValue(record.name && record.sku && itemTypes.includes(record.type), 'Informe nome, código e categoria.');
  requireValue(!state.stock.some(item => item.id !== id && item.sku.toLowerCase() === record.sku.toLowerCase()), 'Código já cadastrado.');
  record.amount = count(source.amount, 'Saldo');
  record.minimum = count(source.minimum, 'Estoque mínimo');
  record.price = count(source.price, 'Preço');
  saveRecord(state.stock, id, record, 'Item');
}

function saveVisit(state, id, source, finish = false) {
  const visit = id ? findBy(state.visits, id, 'Visita') : null;
  const record = fields(source, ['clientId', 'equipmentId', 'technician', 'date', 'time', 'address', 'notes', 'status']);
  for (const key of ['issue', 'diagnosis']) record[key] = clean(source[key] ?? visit?.[key], 2000);
  if (finish) record.status = 'Realizada';
  findBy(state.clients, record.clientId, 'Cliente');
  if (record.equipmentId) {
    const machine = findBy(state.equipment, record.equipmentId, 'Equipamento');
    requireValue(machine.clientId === record.clientId, 'Selecione um equipamento do cliente.');
  }
  requireValue(record.technician && record.address && validDate(record.date) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(record.time), 'Informe endereço, técnico, data e hora válidos.');
  requireValue(['Agendada', 'Realizada', 'Cancelada'].includes(record.status), 'Status inválido.');
  requireValue(record.status !== 'Agendada' || !state.visits.some(visit => visit.id !== id && visit.status === 'Agendada' && visit.date === record.date && visit.time === record.time && visit.technician.toLowerCase() === record.technician.toLowerCase()), 'Já existe uma visita para esse técnico no horário informado.');
  const { labor, budget } = validatedBudget(state, {
    labor: source.labor === undefined ? visit?.labor ?? 0 : source.labor,
    budget: source.budget === undefined ? visit?.budget ?? [] : source.budget
  });
  if (visit?.finalizedAt) {
    const financialLines = lines => lines.map(({ stockId, quantity, price }) => [stockId, quantity, price]);
    requireValue(record.status === 'Realizada' && labor === (visit.labor ?? 0) &&
      JSON.stringify(financialLines(budget)) === JSON.stringify(financialLines(visit.budget ?? [])),
    'Uma visita concluída não pode ser reaberta nem ter seus valores ou itens alterados.');
    requireValue(record.clientId === visit.clientId, 'Não é possível trocar o cliente de uma visita concluída.');
    return saveRecord(state.visits, id, record, 'Visita');
  }
  Object.assign(record, { labor, budget });
  const conclude = finish || record.status === 'Realizada' && (labor > 0 || budget.length > 0);
  const deductions = conclude ? stockDeductions(state, budget) : [];
  if (conclude) {
    record.finalizedAt = new Date().toISOString();
    record.number = visit?.number ?? state.sequence;
  }
  const visitId = saveRecord(state.visits, id, record, 'Visita');
  if (conclude && record.number === state.sequence) state.sequence++;
  for (const { item, quantity } of deductions) item.amount -= quantity;
  if (conclude) ensureCharge(state, { ...record, id: visitId }, 'visitId');
  return visitId;
}

function saveContract(state, id, source) {
  const record = fields(source, ['equipmentId', 'name', 'start', 'end', 'coverage']);
  findBy(state.equipment, record.equipmentId, 'Equipamento');
  requireValue(record.name && validDate(record.start) && validDate(record.end) && record.end >= record.start, 'Informe o nome e um período válido.');
  record.monthly = count(source.monthly, 'Mensalidade');
  saveRecord(state.contracts, id, record, 'Contrato');
}

function updateOrder(state, id, source) {
  const order = id ? findBy(state.orders, id, 'Ordem de serviço') : null;
  requireValue(!order?.finalizedAt, 'A OS já foi concluída.');
  const editable = fields(source, ['equipmentId', 'entry', 'due', 'priority', 'technician', 'issue', 'diagnosis']);
  const machine = findBy(state.equipment, editable.equipmentId, 'Equipamento');
  requireValue(!order || order.equipmentId === machine.id, 'O equipamento fica vinculado à OS após a abertura.');
  if (!order && source.clientId !== undefined) {
    requireValue(machine.clientId === source.clientId, 'Selecione um equipamento do cliente.');
  }
  requireValue(editable.issue && validDate(editable.entry), 'Informe o defeito relatado e a data de entrada.');
  requireValue(!editable.due || validDate(editable.due) && editable.due >= editable.entry, 'Informe uma previsão igual ou posterior à entrada.');
  requireValue(priorities.includes(editable.priority), 'Selecione a urgência.');
  editable.meterIn = optionalCount(source.meterIn, 'Contador de entrada');
  editable.meterOut = optionalCount(source.meterOut, 'Contador de saída');
  requireValue(editable.meterIn == null || editable.meterOut == null || editable.meterOut >= editable.meterIn, 'O contador de saída deve ser igual ou superior ao de entrada.');
  editable.accessories = Array.isArray(source.accessories) ? source.accessories.slice(0, 20).map(value => clean(value, 100)).filter(Boolean) : [];
  editable.checks = Array.isArray(source.checks) ? source.checks.slice(0, 20).map(value => clean(value, 100)).filter(Boolean) : [];
  if (source.pdf !== undefined) {
    const file = source.pdf;
    requireValue(file === null || (file && typeof file.name === 'string' && file.name.length <= 180 &&
      typeof file.data === 'string' && file.data.length < 7_000_000 &&
      /^data:application\/pdf;base64,JVBER[a-z0-9+/]+=*$/i.test(file.data)), 'Envie um PDF de até 5 MB.');
    editable.pdf = file;
  }
  editable.photos = source.photos === undefined ? (order?.photos ?? []) : source.photos;
  requireValue(Array.isArray(editable.photos) && editable.photos.length <= 6 && editable.photos.every(photo =>
    typeof photo === 'string' && photo.length < 1_500_000 && (
      /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(photo) || /^\/api\/media\/photo\/[\da-f]{64}$/i.test(photo)
    )), 'Envie até seis fotos JPEG, PNG ou WebP de até 1 MB cada.');
  if (order) {
    Object.assign(order, editable);
    if (Array.isArray(source.budget)) updateBudget(state, order, { labor: source.labor ?? order.labor, budget: source.budget });
  }
  else {
    const newOrder = {
      ...editable, id: randomUUID(), clientId: machine.clientId, number: state.sequence, stage: 0, stageVersion: 2, token: randomUUID(), createdAt: new Date().toISOString(),
      labor: 0, budget: [], approval: null, quoteSentAt: null, finalizedAt: null, commission: 10
    };
    if (source.budget !== undefined) updateBudget(state, newOrder, { labor: source.labor ?? 0, budget: source.budget });
    state.sequence++;
    state.orders.unshift(newOrder);
    log(state, newOrder, 'aberta');
    return newOrder.id;
  }
  return order.id;
}

function log(state, order, text) {
  state.activities.unshift({ number: order.number, text, at: new Date().toISOString() });
  state.activities.length = Math.min(state.activities.length, 50);
}

export function migrateOrderStages(state, now = Date.now()) {
  let changed = false;
  for (const order of state.orders) {
    if (order.stageVersion !== 2) {
      if (order.stage === 1 && order.quoteSentAt) order.stage = 2;
      else if (order.stage === 4) order.stage = 3;
      else if (order.stage === 5) order.stage = 4;
      else if (order.stage === 6) order.stage = 5;
      order.stageVersion = 2;
      changed = true;
    }
    if (order.stage === 3) {
      order.stage = order.finalizedAt ? 9 : order.approval?.decision === 'Aprovado' || !total(order) ? 7 : 0;
      changed = true;
    }
    if (!order.createdAt) {
      order.createdAt = order.openedAt || new Date(now).toISOString();
      changed = true;
    }
  }
  return changed;
}

function validatedBudget(state, source) {
  const labor = count(source.labor, 'Mão de obra');
  requireValue(Array.isArray(source.budget) && source.budget.length <= 60, 'O orçamento deve ter até 60 itens.');
  const budget = source.budget.map(line => {
    requireValue(line && typeof line === 'object', 'Item de orçamento inválido.');
    const item = findBy(state.stock, line.stockId, 'Item de estoque');
    const quantity = count(line.quantity, 'Quantidade', 10000);
    requireValue(quantity > 0, 'A quantidade precisa ser maior que zero.');
    return { stockId: item.id, name: item.name, type: item.type, quantity, price: count(line.price, 'Preço') };
  });
  return { labor, budget };
}

function updateBudget(state, order, source) {
  requireValue(!order.finalizedAt, 'A OS já foi concluída.');
  const { labor, budget } = validatedBudget(state, source);
  if (labor === order.labor && JSON.stringify(budget) === JSON.stringify(order.budget)) return;
  order.labor = labor;
  order.budget = budget;
  order.approval = null;
  order.quoteSentAt = null;
  order.quoteToken = null;
  if (order.stage === 2 || order.stage === 7) order.stage = 1;
}

function reopenOrder(state, order, record) {
  requireValue(order.finalizedAt && record.finalizedAt === order.finalizedAt && record.confirmed === true,
    'Confira a conclusão atual da OS e confirme a reabertura.');
  const used = new Map();
  for (const line of order.budget) {
    requireValue(Number.isSafeInteger(line.quantity) && line.quantity >= 0, 'Quantidade inválida no orçamento.');
    used.set(line.stockId, (used.get(line.stockId) || 0) + line.quantity);
  }
  const changes = [];
  for (const [stockId, units] of used) {
    const part = findBy(state.stock, stockId, 'Item de estoque');
    const amount = part.amount + units;
    requireValue(Number.isSafeInteger(amount) && amount >= 0, 'Confira o saldo do item antes de reabrir.');
    changes.push({part, amount});
  }
  const charge = state.charges.find(row=>row.orderId===order.id && row.status!=='Pago') ?? state.charges.find(row=>row.orderId===order.id);
  const snapshot = {
    reopenedAt: new Date().toISOString(), stage: order.stage, finalizedAt: order.finalizedAt,
    warrantyUntil: order.warrantyUntil, technician: order.technician, issue: order.issue,
    diagnosis: order.diagnosis, labor: order.labor, budget: order.budget.map(line => ({...line})),
    approval: order.approval, quoteSentAt: order.quoteSentAt, total: total(order),
    charge: charge ? {id: charge.id, status: charge.status, total: charge.total} : null
  };
  order.reopenHistory = [...(order.reopenHistory || []), snapshot];
  for (const change of changes) change.part.amount = change.amount;
  if (charge && ['Pendente', 'Sem valor'].includes(charge.status)) charge.status = 'Em revisão';
  Object.assign(order, {stage: order.approval?.decision === 'Aprovado' ? 7 : 0, finalizedAt: null, warrantyUntil: '', quoteSentAt: null, quoteToken: null});
  log(state, order, changes.length ? 'reaberta com devolução de peças ao estoque' : 'reaberta para correção');
}

function stockDeductions(state, budget) {
  const used = new Map();
  for (const item of budget) used.set(item.stockId, (used.get(item.stockId) ?? 0) + item.quantity);
  const deductions = [];
  for (const [stockId, quantity] of used) {
    const item = findBy(state.stock, stockId, 'Item de estoque');
    requireValue(item.amount >= quantity, `Saldo insuficiente para ${item.name}. Disponível: ${item.amount}.`);
    deductions.push({ item, quantity });
  }
  return deductions;
}

function ensureCharge(state, service, key, index) {
  if (!service.id || !service.finalizedAt) return false;
  const id = (key === 'orderId' ? 'charge-order-' : 'charge-visit-') + service.id;
  const charge = index ? index[key].get(service.id) : state.charges.find(row => row[key] === service.id);
  if (charge && (charge.status !== 'Em revisão' || charge.paidAt)) return false;
  const amount = total(service);
  if (!Number.isSafeInteger(amount) || amount < 0 || (!amount && !charge)) return false;
  const values = {
    number: service.number, clientId: service.clientId, total: amount, technician: service.technician,
    commission: key === 'orderId' && service.technician ? Math.round((service.labor ?? 0) * (service.commission ?? 0) / 100) : 0,
    status: amount ? 'Pendente' : 'Sem valor', openedAt: service.finalizedAt
  };
  if (charge) Object.assign(charge, values);
  else {
    if (index ? index.ids.has(id) : state.charges.some(row => row.id === id)) return false;
    index?.ids.add(id);
    state.charges.unshift({ id, [key]: service.id, ...values, method: '', paidAt: null });
  }
  return true;
}

export function ensureServiceCharges(state) {
  const index={ids:new Set(),orderId:new Map(),visitId:new Map()};
  for (const c of state.charges) {
    index.ids.add(c.id);
    if(c.orderId) index.orderId.set(c.orderId,c);
    if(c.visitId) index.visitId.set(c.visitId,c);
  }
  let changed = false;
  for (const order of state.orders ?? []) {
    if (ensureCharge(state, order, 'orderId', index)) changed = true;
  }
  for (const visit of state.visits ?? []) {
    if (visit.status === 'Realizada' && ensureCharge(state, visit, 'visitId', index)) changed = true;
  }
  return changed;
}

function finalize(state, order, stage = 4) {
  requireValue(!order.finalizedAt, 'A OS já foi concluída.');
  requireValue(total(order) === 0 || order.approval?.decision === 'Aprovado', 'Registre a aprovação do orçamento antes de concluir.');
  const deductions = stockDeductions(state, order.budget);
  for (const { item, quantity } of deductions) item.amount -= quantity;
  order.finalizedAt = new Date().toISOString();
  order.warrantyUntil = addDays(localDate(new Date(order.finalizedAt)), 90);
  order.stage = stage;
  const linked=state.charges.filter(c=>c.orderId===order.id);
  const paid=linked.filter(c=>c.status==='Pago');
  if(!paid.length) ensureCharge(state, order, 'orderId');
  else {
    const balance=total(order)-paid.reduce((n,c)=>n+c.total,0);
    const commission=Math.max(0,(order.technician?Math.round(order.labor*(order.commission??0)/100):0)-paid.reduce((n,c)=>n+(c.commission||0),0));
    let extra=linked.find(c=>c.status!=='Pago');
    if(!extra && balance>0){
      extra={id:'charge-extra-'+order.id+'-'+paid.length,orderId:order.id,number:order.number,clientId:order.clientId};
      state.charges.unshift(extra);
    }
    if(extra) Object.assign(extra,{total:Math.max(0,balance),status:balance>0?'Pendente':'Sem valor',openedAt:order.finalizedAt,
      technician:order.technician,commission:Math.min(commission,Math.max(0,balance)),method:'',paidAt:null});
  }
  log(state, order, 'concluída');
}

export function decide(state, order, decision) {
  requireValue(!order.finalizedAt && order.quoteSentAt && !order.approval && total(order) > 0, 'Este orçamento não está disponível para decisão.');
  requireValue(['Aprovado', 'Recusado'].includes(decision), 'Decisão inválida.');
  order.approval = { decision, at: new Date().toISOString() };
  if (decision === 'Aprovado') order.stage = 7;
  log(state, order, `com orçamento ${decision.toLowerCase()}`);
}

function removeDemo(state) {
  requireValue(state.demo, 'Os dados de demonstração já foram removidos.');
  const real = record => !/^[cefos]\d+$/.test(record.id);
  state.charges = state.charges.filter(row => real(row) && !/^charge-order-o\d+$/.test(row.id));
  state.orders = state.orders.filter(item => real(item) || state.charges.some(charge => charge.orderId === item.id));
  const equipmentInUse = new Set([...state.orders, ...state.visits, ...state.contracts].map(item => item.equipmentId));
  state.equipment = state.equipment.filter(item => real(item) || equipmentInUse.has(item.id));
  const customersInUse = new Set([...state.orders, ...state.equipment, ...state.visits, ...state.charges].map(item => item.clientId));
  state.clients = state.clients.filter(item => real(item) || customersInUse.has(item.id));
  const stockInUse = new Set([...state.orders, ...state.visits].flatMap(item => (item.budget ?? []).map(line => line.stockId)));
  state.stock = state.stock.filter(item => real(item) || stockInUse.has(item.id));
  state.activities = state.activities.filter(item => state.orders.some(order => order.number === item.number));
  state.demo = false;
}

const pickupStages = [4, 8, 9];
const completedStages = [...pickupStages, 5, 7];

function changeOrderStage(state, order, record) {
  const stage = record.stage;
  requireValue(Number.isInteger(stage) && stages[stage], 'Selecione um status válido.');
  if (stage === order.stage && !(stage === 7 && record.draft)) return;
  if (order.finalizedAt) {
    requireValue(completedStages.includes(order.stage) && completedStages.includes(stage),
      'Selecione uma opção disponível para a OS concluída.');
    if (stage === 7 && order.approval?.decision !== 'Aprovado') {
      requireValue(record.decision === 'Aprovado', 'Confirme a aprovação do cliente.');
      order.approval = {decision: 'Aprovado', at: new Date().toISOString()};
    }
    order.stage = stage;
    log(state, order, `movida para ${stages[stage]}`);
    return;
  }
  requireValue(stage !== 5, 'Conclua o serviço antes de registrar a entrega.');
  requireValue(stage === 9 || !pickupStages.includes(stage) || order.stage === 7, 'Aprove a ordem antes de fechar.');
  // Valide o atendimento e a mudança em conjunto antes de alterar a OS.
  const next = { ...order };
  if (record.draft) updateOrder({ ...state, orders: [next] }, order.id, record.draft);
  const value = total(next);
  if (pickupStages.includes(stage)) {
    if (value > 0 && next.approval?.decision !== 'Aprovado') {
      requireValue(record.decision === 'Aprovado', 'Confirme a aprovação do orçamento atualizado.');
      next.approval = { decision: 'Aprovado', at: new Date().toISOString() };
    }
    finalize(state, next, stage);
  } else {
    if (stage === 2) requireValue(value > 0, 'Inclua um valor no orçamento para solicitar aprovação.');
    const reuseApproval = (next.approval?.decision === 'Aprovado' && stage === 7) ||
      (stage === 6 && next.stage === 2 && next.approval?.decision === 'Recusado');

    let decision = null;
    if (stage === 6) decision = 'Recusado';
    if (stage === 7) decision = 'Aprovado';
    if (decision && !reuseApproval) requireValue(record.decision === decision, 'Confirme a decisão do cliente.');
    next.stage = stage;
    if (!reuseApproval) next.approval = decision ? { decision, at: new Date().toISOString() } : null;
    next.quoteSentAt = stage === 2 ? new Date().toISOString() : next.approval ? next.quoteSentAt : null;
    next.quoteToken = stage === 2 ? randomUUID() : null;
    log(state, next, `movida para ${stages[stage]}`);
  }
  Object.assign(order, next);
}

export function mutate(state, command, data) {
  migrateOrderStages(state);
  ensureServiceCharges(state);
  const { id, record = {} } = data;
  switch (command) {
    case 'client': return saveClient(state, id, record);
    case 'equipment': return saveEquipment(state, id, record);
    case 'stock': return saveStock(state, id, record);
    case 'visit': return saveVisit(state, id, record);
    case 'finish-visit': return saveVisit(state, id, record, true);
    case 'contract': return saveContract(state, id, record);
    case 'order': return updateOrder(state, id, record);
    case 'branding': {
      const previous = state.branding?.find(row => row.id === 'primary') ?? {};
      const logo = String(record.logo ?? previous.logo ?? '');
      requireValue(!logo || (logo.length <= 1_400_000 && /^data:image\/(?:png|jpeg);base64,[a-z0-9+/]+=*$/i.test(logo)) || /^\/api\/media\/logo\/[\da-f]{64}$/i.test(logo), 'Envie uma logomarca PNG ou JPEG de até 1 MB.');
      const shop = { id: 'primary', logo };
      for (const [key, limit] of Object.entries({ companyName: 100, address: 350, city: 75, phone: 32, cnpj: 18 })) {
        const value = String(record[key] ?? previous[key] ?? '').trim();
        requireValue(value.length <= limit && !/[^ -~À-ÿºª°–—]/u.test(value), 'Confira o tamanho e os caracteres dos dados da loja.');
        shop[key] = value;
      }
      if (record.street != null || previous.street != null) {
        for (const [key, limit] of Object.entries({street:160, number:20, district:160, municipality:70, uf:2})) {
          const value = String(record[key] ?? previous[key] ?? '').trim();
          requireValue(value.length <= limit && !/[^ -~À-ÿºª°–—]/u.test(value), 'Confira os campos do endereço.');
          shop[key] = value;
        }
        shop.uf = shop.uf.toUpperCase();
        requireValue(!shop.uf || /^[A-Z]{2}$/.test(shop.uf), 'Informe a UF com duas letras.');
        const street = [shop.street, shop.number].filter(Boolean).join(', ');
        shop.address = [street, shop.district].filter(Boolean).join(' - ');
        shop.city = [shop.municipality, shop.uf].filter(Boolean).join(' - ');
      }
      state.branding = [shop];
      return;
    }
    case 'delete-client': {
      const client = findBy(state.clients, id, 'Cliente');
      const equipmentIds = new Set(state.equipment.filter(item => item.clientId === client.id).map(item => item.id));
      requireValue(!state.visits.some(visit => visit.finalizedAt && (visit.clientId === client.id || equipmentIds.has(visit.equipmentId))),
        'Este cliente possui visitas concluídas e não pode ser excluído.');
      const orders = state.orders.filter(item => item.clientId === client.id || equipmentIds.has(item.equipmentId));
      const orderIds = new Set(orders.map(item => item.id));
      const orderNumbers = new Set(orders.map(item => item.number));
      const chargeIds = new Set(state.charges.filter(item => item.clientId === client.id || orderIds.has(item.orderId)).map(item => item.id));
      state.orders = state.orders.filter(item => !orderIds.has(item.id));
      state.charges = state.charges.filter(item => !chargeIds.has(item.id));
      state.visits = state.visits.filter(item => item.clientId !== client.id && !equipmentIds.has(item.equipmentId));
      state.contracts = state.contracts.filter(item => !equipmentIds.has(item.equipmentId));
      state.activities = state.activities.filter(item => !orderNumbers.has(item.number));
      state.equipment = state.equipment.filter(item => !equipmentIds.has(item.id));
      state.clients = state.clients.filter(item => item.id !== client.id);
      return;
    }
    case 'delete-equipment': {
      const equipment = findBy(state.equipment, id, 'Equipamento');
      const hasLinks = state.orders.some(item => item.equipmentId === equipment.id) ||
        state.visits.some(item => item.equipmentId === equipment.id) ||
        state.contracts.some(item => item.equipmentId === equipment.id);
      requireValue(!hasLinks, 'Este equipamento possui ordens de serviço, visitas ou contratos vinculados e não pode ser excluído.');
      state.equipment = state.equipment.filter(item => item.id !== equipment.id);
      return;
    }
    case 'delete-stock': {
      const stock = findBy(state.stock, id, 'Item de estoque');
      const hasLinks = [...state.orders, ...state.visits].some(record => record.budget?.some(line => line.stockId === stock.id));
      requireValue(!hasLinks, 'Este item está vinculado ao orçamento de uma ordem de serviço ou visita e não pode ser excluído.');
      state.stock = state.stock.filter(item => item.id !== stock.id);
      return;
    }
    case 'delete-visit': {
      const visit = findBy(state.visits, id, 'Visita');
      state.visits = state.visits.filter(item => item.id !== visit.id);
      state.charges = state.charges.filter(item => item.visitId !== visit.id);
      return;
    }
    case 'delete-order': {
      const order = findBy(state.orders, id, 'Ordem de serviço');
      const linkedCharges = state.charges.filter(charge => charge.orderId === order.id);
      requireValue(linkedCharges.length === 0 || order.stage === 5, 'Não é possível excluir uma O.S. com cobrança vinculada antes da entrega.');
      state.orders = state.orders.filter(item => item.id !== order.id);
      state.charges = state.charges.filter(charge => charge.orderId !== order.id);
      state.activities = state.activities.filter(activity => activity.number !== order.number);
      return;
    }
    case 'clear-demo': return removeDemo(state);
  }
  if (command === 'payment') {
    const charge = findBy(state.charges, id, 'Cobrança');
    const automatic = charge.visitId && record.method == null && state.visits.some(v => v.id === charge.visitId);
    requireValue(charge.status === 'Pendente' && (automatic || paymentMethods.includes(record.method)), 'Pagamento inválido.');
    Object.assign(charge, { status: 'Pago', method: record.method ?? '', paidAt: new Date().toISOString() });
    return;
  }
  const order = findBy(state.orders, id, 'Ordem de serviço');
  switch (command) {
    case 'reopen-order': return reopenOrder(state, order, record);
    case 'advance-order': {
      const target = {0:7, 1:7, 7:9, 9:5, 4:5, 8:5}[order.stage];
      requireValue(target && target === record.stage, 'O status da ordem mudou. Atualize a lista.');
      changeOrderStage(state, order, {stage:target, decision:target === 7 ? 'Aprovado' : undefined, draft:record.draft});
      if (target === 5) {
        const paidAt = new Date().toISOString();
        for (const charge of state.charges) {
          if (charge.orderId === order.id && charge.status === 'Pendente' && charge.total > 0) {
            Object.assign(charge, {status:'Pago', paidAt, method:'', paidOnCompletion:true});
          }
        }
      }
      return;
    }
    case 'manual-stage': return changeOrderStage(state, order, record);
    case 'budget': return updateBudget(state, order, record);
    case 'order-pdf':
      if (order.finalizedAt || order.approval || ![0, 1, 3].includes(order.stage)) return;
      order.stage = 2;
      log(state, order, `movida para ${stages[2]} após gerar o PDF da OS`);
      return;
    case 'send-quote':
      requireValue(!order.finalizedAt && total(order) > 0 && !order.approval, 'Salve um orçamento com valor antes de enviar.');
      if (!order.quoteSentAt) {
        order.quoteSentAt = new Date().toISOString();
        order.quoteToken = randomUUID();
        log(state, order, 'com orçamento disponibilizado');
      }
      order.stage = 2;
      return;
    case 'decision':
      decide(state, order, record.decision);
      order.stage = record.decision === 'Aprovado' ? 7 : 6;
      return;
    case 'reopen-quote':
      requireValue(!order.finalizedAt && order.approval?.decision === 'Recusado', 'A reabertura exige um orçamento recusado.');
      order.approval = null;
      order.quoteSentAt = null;
      order.quoteToken = null;
      order.stage = 1;
      return;
    case 'stage': {
      if (order.finalizedAt && order.stage === 7) return changeOrderStage(state, order, record);
      const stage = count(record.stage, 'Status', stages.length - 1);
      if (stage === order.stage) return;
      if (order.finalizedAt && pickupStages.includes(order.stage) && pickupStages.includes(stage)) {
        order.stage = stage;
        log(state, order, `movida para ${stages[stage]}`);
        return;
      }
      if (pickupStages.includes(stage)) {
        requireValue(order.stage === 7, 'Aprove a ordem antes de fechar.');
        return finalize(state, order, stage);
      }
      if (stage === 5) requireValue(pickupStages.includes(order.stage) && order.finalizedAt, 'Conclua o serviço antes de registrar a entrega.');
      else {
        requireValue(!order.finalizedAt, 'Uma OS concluída só pode seguir para a entrega.');
        if (stage === 1) requireValue(order.stage === 0, 'A análise técnica só pode começar após a avaliação inicial.');
        if (stage === 2) requireValue(order.quoteSentAt && !order.approval, 'Disponibilize o orçamento na aba Orçamento.');
        requireValue(![2, 3, 6, 7].includes(stage), 'Este status é atualizado pelo fluxo de orçamento e aprovação.');
      }
      order.stage = stage;
      log(state, order, `movida para ${stages[stage]}`);
      return;
    }
    case 'invoice':
      requireValue(order.finalizedAt && total(order) > 0, 'A cobrança exige uma OS concluída com valor.');
      requireValue(!state.charges.some(charge => charge.orderId === order.id), 'A OS já tem uma cobrança.');
      ensureCharge(state, order, 'orderId');
      return;
    default: throw new Invalid('Operação desconhecida.');
  }
}
