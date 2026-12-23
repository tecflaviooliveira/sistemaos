from pathlib import Path
for d in ['assets','win/public']:
 p=Path(d)/'app.js'
 s=p.read_text('utf8')
 s=s.replace('createEntryPdf(item)', 'createReceiptPdf(item)').replace('function createReceiptPdf(item)', 'function createReceiptPdf(item, payment = null)')
 s=s.replace("  const title = 'Comprovante de entrada';","  const title = payment ? 'Recibo de pagamento' : 'Comprovante de entrada';")
 a=s.index('  line(`Cliente:',s.index('function createReceiptPdf'))
 s=s[:a]+"""  if (payment) {
    const reference = payment.visitId ? 'Visita técnica' : 'Ordem de serviço';
    line(reference + ' · ' + orderNumber(item), bold, 13, purple);
    if (payment.visitId) line('Cobrança nº ' + payment.number);
    y -= 12;
    line('Recebemos de ' + client(item.clientId).name + ' a importância de', regular, 12);
    y -= 10;
    line(money(payment.total), bold, 20, purple);
    y -= 12;
    line('Pagamento em ' + timestamp(payment.paidAt) + ' via ' + payment.method + '.', regular, 12);
    return new File([await pdf.save()], `Recibo-${item.number}.pdf`, { type:'application/pdf' });
  }
"""+s[a:]
 s=s.replace('async function sendEntryReceipt(id) {',"""async function sendPaymentReceipt(id) {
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

async function sendEntryReceipt(id) {""")
 s=s.replace("    case 'send-entry':","    case 'send-payment': return sendPaymentReceipt(id);\n    case 'send-entry':")
 s=s.replace("  const actions = kind === 'entrada'", """  const actions = charge
    ? button('Enviar', 'send-payment', {glyph:'paper-plane-tilt', css:'primary', id:charge.id})
    : kind === 'entrada'""")
 if d=='assets':
  s=s.replace("glyph = 'printer') => `<a","glyph = 'printer') => kind === 'cobranca' ? button(label,'show-receipt',{id,glyph}) : `<a")
  s=s.replace("    case 'send-payment':","    case 'show-receipt': return renderPrint('cobranca', id);\n    case 'send-payment':")
  s=s.replace('  app.innerHTML = `<main class="print-shell">',"""  if (charge) return openDialog('Recibo de pagamento', orderNumber(item),
    sheet.slice(sheet.indexOf('</h1>') + 5, -'</section>'.length), actions, {width:'narrow'});
  app.innerHTML = `<main class="print-shell">""")
 p.write_text(s,'utf8',newline='\n')
p=Path('win/server.mjs')
p.write_text(p.read_text('utf8').replace('OS|Orcamento|Comprovante)','OS|Orcamento|Comprovante|Recibo)'),'utf8',newline='\n')
