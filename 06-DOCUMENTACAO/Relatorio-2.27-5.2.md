# Assistência Técnica • Windows 2.27 e Android 5.2

## Onde encontrar as novidades

Em Ordens de serviço, selecione Todos os tipos, Assistência na loja ou Visita técnica. A lista e o Kanban consultam as mesmas visitas da Agenda. Clique na linha ou no cartão para editar ou concluir uma visita. O registro finalizado abre a OS e seus documentos. O status das visitas segue os três valores existentes, Agendada, Realizada e Cancelada. Para proteger o estoque e o faturamento, as visitas não podem ser arrastadas para etapas da loja.

Antes de receber o número de OS, uma visita usa VT- seguido dos primeiros oito caracteres do identificador. A conclusão mantém a sequência da loja. A Visão geral soma as agendadas às ordens em aberto, mostra as duas pendências vencidas mais recentes e até cinco próximas visitas, além das contagens de hoje e em atraso. Valores na Visão geral continuam ocultos até o toque no olho. A contabilização financeira segue as cobranças existentes.

## Lembretes

Em Visita Técnica → Lembretes, marque um ou mais horários ou desative os avisos. Opções disponíveis de 1 dia, 2 horas, 1 hora, 30 minutos, 15 minutos e no horário. Adotei como padrão 2 horas, 30 minutos e no horário. A agenda usa o horário de Brasília. O administrador configura o computador servidor. No Android, a configuração é local por conta Google. A sincronização transfere visitas, preservando as preferências de cada dispositivo.

A versão anterior usava intervalos fixos e avisos resumidos. Agora os avisos identificam a visita, cliente, data, hora, endereço, equipamento disponível e técnico. Há controle de repetição por visita, horário e antecedência. Alterar a agenda atualiza os próximos avisos após a sincronização. Um alerta já entregue pode permanecer no histórico do sistema.

No Windows, fechar o painel mantém o servidor ativo. Usar Sair ou desligar o PC interrompe os avisos. Para iniciar após entrar no Windows, coloque um atalho do aplicativo instalado na pasta aberta por Win+R e shell:startup. Não use o instalador como atalho. O instalador não força essa mudança. O clique no balão abre a visita no navegador local e pode exigir login. O notificador aguarda o clique por até 90 segundos.

No Android, abra o aplicativo após atualizar e permita notificações. Se já negou a permissão, confira Configurações → Aplicativos → Assistência Técnica → Notificações. Os alarmes locais são reprogramados no reinício e na atualização. Podem atrasar por economia de bateria. Após forçar a parada, abra o aplicativo novamente. Mudanças remotas só passam a valer quando o aparelho lê o Drive. O aplicativo fechado não consulta continuamente a nuvem.

## Instalação e verificações

Antes de atualizar, faça backup da base e encerre o servidor pelo ícone da bandeja. O instalador reaproveita o invólucro anterior e pode exibir numeração antiga. A versão Android 5.2 mantém br.com.mundodaimpressora.osloja4, código 52 e a mesma assinatura da 5.1. Não desinstale a 5.1. SHA-1 B5:CF:9C:3A:5F:76:91:4C:94:C1:BF:F9:B2:A2:67:E5:FA:3D:F8:71.

Os agentes de lista, Android e lembretes Windows implementaram e verificaram suas partes. Testei a integração em bases isoladas, com registros fictícios. A criação pela API, alterações e reagendamento pela interface, cancelamento, conclusão, exclusão, filtros, pesquisa, lista, Kanban e cobrança única passaram. Sem excesso de largura na lista em 320, 360, 412, 1280 e 1440 px. Os testes cobriram pagamentos, estoque, revisão de saldo, PDFs, compartilhamento simulado, conflitos e recebimento de revisão Windows pelo código Android com Drive simulado.

Verifiquei os seis horários, deduplicação, desativação e reinício do monitor com SQLite em memória. O notificador Windows iniciou com dados fictícios. Os links de abertura foram testados na interface. Assinatura APK v1/v2/v3, alinhamento e integridade aprovados. O pacote do EXE foi lido com Python e .NET e comparado com os fontes. O executável não tem assinatura Authenticode nova.

Não foram executados instalação sobre dados reais, reinicialização física, entrega visual e clique nativo das notificações, login Google, Drive real ou envio externo. Não havia aparelho Android disponível. A interface móvel e a ponte nativa foram testadas por simulação.

## Manutenção

Abra Versao52 no PowerShell 7. Os originais estão em backup. Para recompilar o notificador Windows execute .\win\build-notif.ps1 e depois python windows.py. A recompressão sem perdas de Phosphor.json usa o arquivo phosphor.deflate já fornecido. Se precisar recriá-lo, rode python -m pip install zopfli e python compact.py. Para o Android, entre em nativo e execute .\build.ps1, volte a Versao52 e execute .\assinar.ps1. O script exige a chave original já restaurada. Execute python verify.py para comparar os pacotes e gerar os hashes.

Os testes de navegador usam Node.js 24, Chrome e playwright-core instalado em Android51 pelo npm ci. Execute node test-lista.mjs, node test-ui.mjs, node test-mobile.mjs, node test-reminders.mjs, node test.mjs, node balance.mjs e node sync-test.mjs. Para os recibos use node share-test.mjs e repita com a variável MOBILE=1. Preserve a estrutura relativa das pastas.
