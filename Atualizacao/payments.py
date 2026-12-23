from pathlib import Path
for d in ['win','assets']:
 p=Path(d)/'model.mjs'
 s=p.read_text('utf8')
 a=s.index('      return changeOrderStage(state, order, {stage:target')
 b=s.index('\n',a)
 s=s[:a]+s[a:b].replace('return changeOrderStage','changeOrderStage')+"""
      if (target === 5) {
        const paidAt = new Date().toISOString();
        for (const charge of state.charges) {
          if (charge.orderId === order.id && charge.status === 'Pendente' && charge.total > 0) {
            Object.assign(charge, {status:'Pago', paidAt, method:'', paidOnCompletion:true});
          }
        }
      }
      return;"""+s[b:]
 p.write_text(s,'utf8',newline='\n')
 p=Path('win/public/app.js' if d=='win' else 'assets/app.js')
 s=p.read_text('utf8').replace("financeSummary(month+'-01', month+'-31')","financeSummary(month+'-01', month+'-31', true)").replace('function financeSummary(from,to)', 'function financeSummary(from,to,allPending=false)').replace("if(issued && c.status==='Pendente')","if((allPending || issued) && c.status==='Pendente')").replace("home?'Serviços concluídos no mês'","home?'Todas as pendências'")
 s=s.replace("timestamp(payment.paidAt) + ' via ' + payment.method + '.'","timestamp(payment.paidAt) + (payment.method ? ' via ' + payment.method : '') + '.'").replace("${timestamp(charge.paidAt)} via ${safe(charge.method)}","${timestamp(charge.paidAt)}${charge.method ? ' via ' + safe(charge.method) : ''}")
 s=s.replace("""extra:'data-next="'+next[1]+'"'""","""extra:'data-next="'+next[1]+'"' + (next[1] === 5 ? ' title="Concluir e registrar o recebimento do saldo pendente"' : '')""")
 assert 'Todas as pendências' in s and 'allPending || issued' in s
 p.write_text(s,'utf8',newline='\n')
