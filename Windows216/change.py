from pack import *
def edit(n,a,b):
 f=Path('win')/n
 s=f.read_text(encoding='utf8')
 assert s.count(a)==1,a
 f.write_text(s.replace(a,b),encoding='utf8',newline='\n')
app='public/app.js'
edit(app,'function visitRowAttributes',"""function visitMenu(item) {
  if (sessionUser?.role !== 'admin') return '';
  return recordMenu('Opções da visita de ' + client(item.clientId).name, item.id,
    button('Excluir ordem', 'delete-visit-prompt', { id:item.id, glyph:'trash', css:'record-menu-item', extra:'role="menuitem"' }));
}

function visitRowAttributes""")
edit(app,'Ver rota</a>`)','Ver rota</a>`, visitMenu(item))')
edit(app,'`<button type="button" class="scheduled-visit"','`<div class="scheduled-entry"><button type="button" class="scheduled-visit"')
edit(app,"    </button>`).join('')}</section>`;\n  return scheduled","    </button>${visitMenu(v)}</div>`).join('')}</section>`;\n  return scheduled")
edit('public/style.css','.scheduled-visit+.scheduled-visit{','.scheduled-entry{display:flex;align-items:center;background:#fff8fc;padding-right:8px}.scheduled-entry .scheduled-visit{min-width:0;flex:1}.scheduled-entry+.scheduled-entry{')
edit(app,"    case 'delete-order-prompt':","""    case 'delete-visit-prompt': {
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
    case 'delete-order-prompt':""")
edit('server.mjs',"    if (user.role === 'technician' && ['payment'", """    if (body.command === 'delete-visit' && user.role !== 'admin') throw new HttpError(403, 'Apenas o administrador pode excluir visitas.');
    if (user.role === 'technician' && ['payment'""")
edit('model.mjs',"    case 'delete-order': {","""    case 'delete-visit': {
      const visit = findBy(state.visits, id, 'Visita');
      state.visits = state.visits.filter(item => item.id !== visit.id);
      state.charges = state.charges.filter(item => item.visitId !== visit.id);
      return;
    }
    case 'delete-order': {""")
