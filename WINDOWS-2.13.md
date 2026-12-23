# Windows 2.13 — Envio por WhatsApp Web

O programa instalado recebeu a correção em public/app.js e server.mjs. O servidor já foi reiniciado pelo menu Configurações do servidor → Reiniciar servidor. Fechar apenas a janela deixa o serviço ativo. Não precisa reinstalar. O instalador 2.13 contém a mesma correção. A versão 2.12 é anterior à correção.

1. Abra a OS e escolha Orçamento → Enviar PDF para o cliente. Para enviar a ordem completa ou o comprovante, escolha Documentos e selecione o arquivo desejado.
2. Confira o nome do PDF e clique em WhatsApp Web.
3. Na janela do PDF, clique em Copiar arquivo. Abra a conversa certa no WhatsApp Web e pressione Ctrl+V. Também é possível arrastar o PDF para a conversa.
4. Confira o destinatário e a prévia e envie pelo WhatsApp. Se a prévia não abrir, salve o PDF e use a opção Documento no WhatsApp Web.
5. Se o orçamento estiver em aberto e tiver valor, use Já enviei para solicitar aprovação após o envio. Reenviar uma cópia de orçamento aprovado ou de OS concluída não altera o status.

O teste com dados fictícios confirmou o botão ativo nos cenários sem valor, com valor, aprovado e concluído, e a abertura da janela de compartilhamento pelo servidor local com um orçamento. Nenhuma mensagem foi enviada. O destinatário e o envio final continuam sob controle do operador.

Na instalação local, o teste da OS 1001 gerou Orcamento-1001.pdf e abriu a janela Anexar PDF ao WhatsApp Web. Nenhuma mensagem foi enviada.

