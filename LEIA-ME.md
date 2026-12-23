# Assistência Técnica — Android 4.0 e Windows 2.12

## Antes de usar

Faça backup da base antes de instalar no Windows. O instalador reaproveita o programa de instalação anterior e pode mostrar o número antigo. Não execute duas versões do servidor na mesma base. Atualize o computador antes de sincronizar cobranças complementares. O aplicativo antigo pode rejeitar a sincronização quando houver mais de uma cobrança por OS.

O Android 4.0 usa um novo pacote. Pode coexistir com o 3.0 e não herda automaticamente os arquivos locais dele. Mantenha a versão anterior até conferir os dados. Entre com a mesma conta Google e confira a sincronização antes de lançar serviços. Evite editar a mesma OS simultaneamente nas duas versões.

## Salvar e enviar

- Salvar PDF baixa o documento sem solicitar aprovação.
- Ao compartilhar o comprovante, o arquivo mantém o nome Comprovante-N.pdf.
- Depois de enviar um orçamento, use “Já enviei • solicitar aprovação”. O sistema depende da sua confirmação. Não verifica a entrega no WhatsApp.
- Na conclusão, “Concluir e salvar PDF” registra o serviço e abre o salvamento. Cancelar o salvamento do arquivo não desfaz a conclusão.
- Em “Enviar para o cliente”, confira o envio e depois use “Já enviei • concluir OS e gerar cobrança”. Se fechar sem confirmar, a prévia será descartada. Salve as alterações antes se quiser mantê-las.
- Para e-mail no Windows, abra o .eml em um cliente compatível, confira o anexo e o destinatário e envie. No Android, selecione o aplicativo de e-mail e informe o destinatário. A opção de anexo manual continua disponível.
- Ao concluir novamente uma OS paga, o sistema conserva pagamentos anteriores e cobra o saldo positivo. Se houver crédito, confira a diferença nos detalhes da OS. Nenhum estorno é automático. A correção vale nas próximas conclusões e não altera retroativamente os registros anteriores.

## Verificações

Teste em Chrome com dados fictícios, servidor local e chamadas externas simuladas. O comprovante correto chegou à integração simulada. O PDF salvo não mudou o status. O orçamento salvo manteve a data de envio vazia. Antes da confirmação do compartilhamento havia zero cobranças e a ordem continuava em andamento. Depois da confirmação havia uma cobrança e a ordem estava pronta para retirada. O arquivo .eml continha um anexo PDF válido. A revisão de R$ 150 para R$ 250 gerou R$ 100 pendentes. Nova revisão para R$ 280 atualizou o saldo para R$ 130 sem duplicar a cobrança.

Foram verificados a integridade dos pacotes e o alinhamento e assinatura do APK. Ainda falta validar a instalação nativa, a sincronização com conta real, o compartilhamento em aparelho Android e o envio externo. O executável Windows não tem assinatura digital, assim como o original.

## Manutenção

Pacote Android br.com.mundodaimpressora.osloja4, versão 4.0, código 40.
Certificado SHA-1 1B:6A:1D:D4:77:9C:21:6D:98:A6:26:4F:55:12:E1:B4:4B:2A:F1:6B.
Projeto Google assistencia-tecnica-517417.
A nova chave de assinatura fica na pasta .android\AssistenciaOS4 do perfil Windows. A senha local é protegida pelo perfil. Guarde uma cópia segura da chave com senha própria antes de trocar de computador. Não compartilhe a pasta da chave com os clientes.

O ZIP reúne os módulos alterados, testes e partes do processo de empacotamento. Os scripts dependem da estrutura temporária de compilação e dos pacotes originais. Não é um projeto nativo completo.
