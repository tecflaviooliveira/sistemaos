from pathlib import Path
import re
def read(p):return Path(p).read_text('utf8')
def write(p,s):Path(p).write_text(s,'utf8',newline='\n')
m=read('win/model.mjs')
m=m.replace("'Serviço em andamento'","null").replace("'Entregue'","'Concluído'")
m=m.replace('    if (!order.createdAt)',"""    if (order.stage === 3) {
      order.stage = order.finalizedAt ? 9 : order.approval?.decision === 'Aprovado' || !total(order) ? 7 : 0;
      changed = true;
    }
    if (!order.createdAt)""")
m=m.replace('{stage: 3, finalizedAt',"{stage: order.approval?.decision === 'Aprovado' ? 7 : 0, finalizedAt")
m=m.replace('  // A resposta pelo link registra a decisão sem mover a OS.',"  if (decision === 'Aprovado') order.stage = 7;").replace("'Aprovado' ? 3 : 6","'Aprovado' ? 7 : 6")
m=m.replace("order.stage === 3, 'Inicie o serviço antes de concluir.'","order.stage === 7, 'Aprove a ordem antes de fechar.'").replace("order.stage === 3, 'O serviço precisa estar em andamento para ser concluído.'","order.stage === 7, 'Aprove a ordem antes de fechar.'")
m=m.replace('    const revisedApproval = order.stage === 7 && next.stage === 1;','').replace(' || (stage === 3 && (value > 0 || revisedApproval))','').replace('(stage === 7 || (stage === 3 && [2, 7].includes(next.stage)))','stage === 7')
m=re.sub(r"        if \(stage === 3\).*\n        const startApproved = .*\n","",m).replace('startApproved || ![','![')
m=m.replace("  ensureServiceCharges(state);","  migrateOrderStages(state);\n  ensureServiceCharges(state);")
m=m.replace("    case 'manual-stage':", """    case 'advance-order': {
      const target = {0:7, 7:9, 9:5, 4:5, 8:5}[order.stage];
      requireValue(target && target === record.stage, 'O status da ordem mudou. Atualize a lista.');
      return changeOrderStage(state, order, {stage:target, decision:target === 7 ? 'Aprovado' : undefined, draft:record.draft});
    }
    case 'manual-stage':""")
for p in ['win/model.mjs','assets/model.mjs']:write(p,m)
write('win/server.mjs',read('win/server.mjs').replace('order.stageVersion !== 2 ||','order.stage === 3 || order.stageVersion !== 2 ||'))
write('assets/mobile.js',read('assets/mobile.js').replace('import {ensureServiceCharges','import {migrateOrderStages,ensureServiceCharges').replace('const view={...head.state,charges','const view={...head.state,orders:head.state.orders.map(o=>({...o})),charges').replace('      ensureServiceCharges(view);','      migrateOrderStages(view);\n      ensureServiceCharges(view);'))
w=read('win/public/app.js')
def part(a,b):return w[w.index(a):w.index(b,w.index(a))]
for p in ['win/public/app.js','assets/app.js']:
 s=read(p)
 if p.startswith('assets'):
  s=s.replace('const recordMenu =',part('function visitMenu','function visitRowAttributes')+'const recordMenu =').replace("editIcon('visit', item.id))","editIcon('visit', item.id), visitMenu(item))")
  s=s.replace("    case 'delete-order-prompt':",part("    case 'delete-visit-prompt':","    case 'delete-order-prompt':")+"    case 'delete-order-prompt':")
  s=s[:s.index('  const scheduled =')]+part('  const scheduled =','  return scheduled +')+s[s.index('  return scheduled +'):]
  css=read('win/public/style.css')
  write('assets/style.css',read('assets/style.css').replace('.scheduled-visit+.scheduled-visit{',css[css.index('.scheduled-entry{'):css.index('{border-top:1px solid #f1d8e6}',css.index('.scheduled-entry{'))]+'{'))
 s=s.replace('7, 3, ','7, ').replace('Serviço em andamento','Aprovada').replace('O serviço ficará em andamento. A baixa no estoque ocorre na conclusão.','').replace(' || (stage === 3 && (value > 0 || item.stage === 7))','')
 s=s.replace('function orderResults(key)',"""function orderStep(item) {
  const next = item.stage === 0 ? ['Aprovar',7] : item.stage === 7 ? ['Fechar',9] :
    readyForPickup(item.stage) ? ['Concluído',5] : null;
  return next ? button(next[0], 'advance-order', {id:item.id, glyph:'check', css:'small', extra:'data-next="'+next[1]+'"'}) : '';
}

function orderResults(key)""")
 s=re.sub(r"\$\{item.stage === 3 \? button\('Fechar'.*? : ''\}",'${orderStep(item)}',s)
 s=s.replace('order-stage-actions">${stageChip(item.stage)}','order-stage-actions">${stageChip(item.stage)}${orderStep(item)}')
 s=s.replace("      </button>`).join('') : '<p class=\"kanban-empty", "      </button>${orderStep(item)}`).join('') : '<p class=\"kanban-empty")
 s=s.replace('item.stage === 3','item.stage === 7').replace('order(id).stage === 3','order(id).stage === 7').replace('stage:4,draft','stage:9,draft')
 s=re.sub("    case 'close-service':.*", """    case 'advance-order': {
      const stage = Number(target.dataset.next);
      const editor = dialog.open && dialog.querySelector('form[data-form="order"]');
      if (editor && !editor.reportValidity()) return;
      const draft = editor ? orderFields(editor) : undefined;
      return dialogAction('advance-order', id, {stage, draft}, meta.stages[stage], dialog.open ? 'details' : undefined);
    }""",s)
 s=s.replace('A OS voltará para <strong>Aprovada</strong>.','A OS voltará para <strong>${item.approval?.decision === \'Aprovado\' ? \'Aprovada\' : \'Aguardando avaliação técnica\'}</strong>.')
 write(p,s)
