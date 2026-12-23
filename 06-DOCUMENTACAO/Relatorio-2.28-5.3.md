# Sincronização • Windows 2.28 e Android 5.3

## Resultado

O teste automático com Drive simulado registrou média de 1,38 s do Windows até a linha aparecer no Android e 1,22 s do Android até o banco Windows. Foram cinco criações por sentido, sem atualização manual, com 35 ms de espera introduzida por chamada. Os máximos e P95 foram 1,89 s e 1,77 s respectivamente. A interface móvel iniciou em 847 ms nesta execução do Chrome. A medição usa o mecanismo Windows com SQLite em memória e o aplicativo web Android com ponte nativa simulada. A segunda direção não inclui o próximo redesenho da janela Windows, que consulta o servidor local a cada segundo. A amostra não comprova latência de produção.

O relatório bench-relatorio.md apresenta média, P95, máximo, volume de dados e consultas para 100, 1.000 e 10.000 ordens antes e depois. Ele mede os módulos isolados, sem espera automática. Com 10.000 ordens o tempo ocioso caiu 90,3% e o tempo de cada transmissão caiu 68,7% e 75,6% respectivamente. A abertura fria nesse ensaio piorou 6,2% nesse tamanho e 44,7% na base de 1.000. Foram três aberturas por tamanho, sujeitas à carga do computador. Não foi medida a abertura física dos aplicativos.

## O que mudou

Antes o servidor acionava o Drive a cada 60 segundos e as telas consultavam a cada 9 segundos. Havia validação de pasta repetida, renovação frequente de token, comparação integral das coleções e espera pelo envio remoto durante o salvamento Android. A migração do Windows lia toda a base mesmo sem mudanças.

Agora cada gravação aciona a fila em cerca de 70 ms no Android ou 90 ms no Windows, agrupando edições próximas. O servidor usa cache de token, revisões em memória, bloqueio de segunda instância e separa a rotina de cópia de segurança. O intervalo normal após uma consulta é de 1,35 s no Windows ativo e 6,5 s em segundo plano. O Android verifica a cada 1,4 s durante a atividade e 2,4 s após dois minutos sem alterações, além de retomar ao voltar à tela e recuperar a conexão. Os tempos de rede, espera por falhas e economia de energia se somam aos intervalos.

O painel no topo indica a situação, as pendências, a última confirmação, o histórico e a ação manual. Informações da conta e resolução ficam restritas ao administrador. As telas recebem uma resposta curta quando nada mudou. A aplicação evita atualizar conteúdo por cima de formulários abertos, campos em edição, menus e arrastos. O registro remoto é conferido após o fechamento. Se a versão mudou, salvar um formulário antigo pode exigir revisão. Os lembretes seguem a nova agenda após a leitura local.

## Offline e conflitos

O Windows usa a versão e a base SQLite locais. No Android, a última base confirmada e o estado pendente são gravados em transação IndexedDB por conta e código de vínculo. É uma fila compactada. As alterações cumulativas seguem juntas. Não utiliza um arquivo por toque. Não limpe o armazenamento do celular com alterações pendentes. O primeiro vínculo exige internet. Uma reabertura offline depende de a camada nativa fornecer sessão e código válidos. Não há serviço móvel permanente. Quando o Android suspende ou encerra o processo, a atualização pode aguardar a reabertura.

A estrutura de revisões do Drive permanece compatível. O ID reservado para a próxima revisão impede sobrescrever outro envio. Após perda de resposta, a aplicação verifica a cadeia antes de tentar novamente. Alterações em registros distintos podem ser unidas. Divergências no mesmo registro, numeração simultânea, choque de estoque e dependências inconsistentes podem suspender a sincronização. Nenhuma renumeração automática de documentos já emitidos é feita. Enquanto houver pendências, um número local pode coincidir com o de outro dispositivo. Antes de entregar a OS, aguarde a confirmação e confira a numeração.

Em caso de conflito, abra o indicador e escolha Revisar versões. Salve a cópia para comparação. No Android use o texto selecionável e guarde-o em local privado. É possível adiar ou aplicar o Drive após arquivar os dados locais. Aplicar o Drive substitui todo o estado pendente, inclusive registros locais não conflitantes. Reaplique manualmente as diferenças desejadas. Não há editor de mesclagem por campo. As revisões de ambas as plataformas mantêm os IDs das coleções para compatibilidade. Com muitos registros, esse custo e o tamanho de fotos continuam relevantes.

## Testes e limites

Os agentes desktop, phone e bench trabalharam em Windows, Android e comparação de desempenho. A integração verificou o pacote do EXE com Python e .NET, os 2.122 itens internos, a estrutura do APK, alinhamento e assinaturas v1, v2 e v3. Pacote br.com.mundodaimpressora.osloja4, versionCode 53 e SHA-1 B5:CF:9C:3A:5F:76:91:4C:94:C1:BF:F9:B2:A2:67:E5:FA:3D:F8:71. Não foi adicionada assinatura Authenticode ao EXE.

Passaram os testes de criação de ordens em ambos os sentidos, status, estoque, cobrança, pagamento, visitas, reagendamento, cancelamento, conclusão, exclusão, empresa, clientes, equipamentos, edição em paralelo, recarga offline, envio com resposta perdida, conflito, confirmação e restauração. Também foram verificados PDFs, compartilhamento simulado, lembretes, preservação de rascunho e larguras de tela de 320 a 1440 px. Não houve uso de clientes reais ou dados reais no Drive. A abertura sobre uma instalação anterior, autenticação Google, recebimento de notificação em aparelho, bateria, memória de longo prazo e tráfego real continuam sem validação física.

## Drive e alternativas

As consultas individuais ficaram mais leves. A frequência maior pode elevar o total diário de requisições. As cotas são compartilhadas por usuário e projeto e podem variar conforme a política aplicável. Confira o consumo efetivo no console do projeto. Há espera progressiva para falhas e limites. O histórico não é apagado nem compactado remotamente. A cadeia atual permite procurar diretamente a próxima revisão. A API Changes exigiria manter tokens e percorrer alterações não relacionadas. Notificações push exigiriam um endpoint HTTPS e renovação dos canais. O WorkManager periódico tem intervalo mínimo de 15 minutos e não atende sozinho à meta de segundos.

| Opção | Velocidade e confiabilidade | Segurança, custo e manutenção |
|---|---|---|
| Drive atual | Depende das consultas e da conexão. Permite retomar por revisão. | OAuth e base privada atuais. Acompanhar cotas e consumo. |
| Drive com webhook e aviso por WebSocket | Pode reduzir a espera e as consultas ociosas. Ainda requer recuperação quando um aviso falha. | Requer servidor HTTPS disponível, validação de canais, autorização por conta, renovação e hospedagem. |
| Firestore ou Supabase Realtime com Drive para backup | Eventos e transações no servidor podem centralizar a numeração. | Exige migração, regras de acesso, manutenção, controle de leituras, conexões e custos. |

Nenhuma infraestrutura foi criada. Primeiro recomendo medir em dois aparelhos reais e observar o volume de chamadas. Se necessário, avaliar um intermediário de notificações que transporte apenas a indicação de nova revisão.

Referências oficiais consultadas em [cotas do Drive](https://developers.google.com/workspace/drive/api/guides/quotas), [Changes](https://developers.google.com/workspace/drive/api/guides/manage-changes), [notificações](https://developers.google.com/workspace/drive/api/guides/push) e [WorkManager](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work).

## Instalação e proteção

Faça uma cópia da base, confirme o envio de pendências e encerre o servidor Windows pela bandeja antes de atualizar. O instalador aproveita o invólucro anterior e pode mostrar a numeração antiga. Instale o APK sobre o 5.2 sem desinstalar. Os arquivos antigos foram mantidos. A pasta sistemaos já tinha osloja51.p12 e senha.dpapi rastreados pelo Git. Não publique esse repositório antes de revisar a exposição da assinatura, inclusive no histórico. Esta entrega não executou commit ou push.
