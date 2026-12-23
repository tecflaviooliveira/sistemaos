from pathlib import Path
for folder in ['win/public','assets']:
 p=Path(folder)/'app.js'
 s=p.read_text('utf8')
 assert 'const eyeButton' not in s
 lines=[]
 internal=True
 for l in s.splitlines(True):
  if 'function trackingQuoteDocument' in l:internal=False
  if internal and 'money(' in l and not any(x in l for x in ['text(money(', 'Olá,','notice(', 'recordName(item.technician','Registrar pagamento','sum=rows','metric(']):
   l=l.replace('money(','cash(').replace('.textContent = cash(','.innerHTML = cash(')
  if 'class="dialog-top"' in l:l=l.replace('safe(subtitle)','safeWithCash(subtitle)')
  if 'const notice =' in l:l=l.replace('safe(message)','safeWithCash(message)')
  if 'const recordName =' in l:l=l.replace('safe(sub)','safeWithCash(sub)')
  lines.append(l)
 s=''.join(lines)
 s=s.replace('const metric =',Path('eye.js').read_text('utf8')+'\nconst metric =')
 s=s.replace('  return `<${tag} class="metric"','  const financial = String(value).startsWith("R$");\n  const card = `<${tag} class="metric"').replace('class="metric-value">${safe(value)}','class="metric-value">${financial ? maskText(value,false) : safe(value)}').replace('>${safe(note)}</span></${tag}>`;','>${safe(note)}</span></${tag}>`;\n  return financial ? `<div class="cash-card">${card}${eyeButton()}</div>` : card;')
 assert 'class="cash-card"' in s
 a=s.index('const priceInput =')
 b=s.index('\n',a)
 s=s[:a]+s[a:b].rstrip(';')+""".replace('<input ', '<span class="cash-input"><span class="cash-mask">••••</span><input inert ').replace('</label>', eyeButton() + '</span></label>');"""+s[b:]
 p.write_text(s,'utf8',newline='\n')
 css=p.with_name('style.css')
 css.write_text(css.read_text('utf8')+'\n'+Path('eye.css').read_text('utf8'),'utf8',newline='\n')
