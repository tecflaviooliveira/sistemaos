from pathlib import Path
p=next(Path('native51/smali_classes2').rglob('PdfShare.smali'))
s=p.read_text('utf8')
a=s.index('    const-string v1, "email"',s.index('.method private static openShare'))
b=s.index('.end method',a)
s=s[:a]+"""    :try_chooser
    const-string v1, "Compartilhar PDF"
    invoke-static {v0, v1}, Landroid/content/Intent;->createChooser(Landroid/content/Intent;Ljava/lang/CharSequence;)Landroid/content/Intent;
    move-result-object v0
    const/4 v1, 0x1
    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;
    invoke-virtual {p0, v0}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :end_chooser
    .catch Ljava/lang/RuntimeException; {:try_chooser .. :end_chooser} :error_chooser
    return-void
    :error_chooser
    move-exception v1
    const-string v1, "Não foi possível abrir o compartilhamento. Use Salvar PDF e anexe o arquivo."
    const/4 v2, 0x1
    invoke-static {p0, v1, v2}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;
    move-result-object v1
    invoke-virtual {v1}, Landroid/widget/Toast;->show()V
    return-void
"""+s[b:]
a=s.index('    const-string v0, "email"',s.index('.method public static declared-synchronized share'))
b=s.index('    :cond_0',a)
s=s[:a]+"""    const/4 v1, 0x0
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_2
"""+s[b:]
a=s.index('    if-eqz v6, :normal_pdf')
b=s.index('    .line 51',a)
s=s[:a]+s[b:]
s=s.replace('    move-object v6, p3','').replace('    const/16 p0, 0x18','    const/16 p0, 0x100')
p.write_text(s,'utf8')
p=Path('assets/app.js')
s=p.read_text('utf8').replace("window.Android?'WhatsApp':'WhatsApp Web'","'Compartilhar PDF'").replace("button('WhatsApp', 'share-whatsapp'","button('Compartilhar pelo Android', 'share-whatsapp'").replace("glyph:'whatsapp-logo'","glyph:'share-network'").replace("glyph: 'whatsapp-logo'","glyph: 'share-network'")
s=s.replace('Escolha a conversa no WhatsApp e confirme o envio do PDF.','Escolha WhatsApp, WhatsApp Business ou outro aplicativo e confira o anexo antes de enviar.').replace('Não foi possível compartilhar. Confira se o WhatsApp ou WhatsApp Business está instalado.','Não foi possível preparar o anexo. Use Salvar PDF e anexe o arquivo na conversa.').replace("toast('Confira o envio no WhatsApp.');","toast('Escolha o aplicativo e confirme o envio.');")
p.write_text(s,'utf8',newline='\n')
