# Manutenção • versão 5.3

Arquivos do Android em assets e nativo. Backend Windows em win e interface em win/public. Cada plataforma usa sua cópia idêntica de sync.mjs. Os módulos JavaScript em cada app.js já incorporam a interface. Os componentes nativos Android e notificadores da edição anterior não precisaram ser alterados.

## Compilar

Na pasta Versao53, use PowerShell 7, Python 3.14 e Node.js 24. Restaure a pasta MundoImpressoraBuild no diretório %LOCALAPPDATA% e siga as instruções de transferência da assinatura do computador de origem. O script assinar.ps1 exige a chave em %USERPROFILE%\.android\AssistenciaOS51 e verifica o certificado. Não gere outra chave. Preserve backup com os instaladores 2.27 e 5.2 e o arquivo phosphor.deflate. Para rodar os testes de navegador, instale Chrome e use npm ci em Android51, no mesmo nível de Versao53. No pacote de fontes, execute python preparar.py para extrair as dependências do Windows do instalador original antes dos testes.

1. Use python windows.py para montar o EXE com os fontes atuais.
2. Use .\assinar.ps1 para montar, alinhar e assinar o APK.
3. Use python verify.py para ler e comparar os arquivos e emitir SHA-256.

A saída fica na pasta superior. Faça uma cópia de trabalho para não substituir a entrega. A edição nativa exigiria ferramentas adicionais. O projeto usa componentes previamente compilados do aplicativo original.

## Testes

Use node seguido pelo nome de cada arquivo de teste. test-auto.mjs usa rede interceptada e mede os temporizadores reais. test-desktop.mjs cobre SQLite, recuperação e colisões. test-phone.mjs cobre IndexedDB, resposta perdida e revisão de conflitos. test-fluxos.mjs verifica operações e reaplicação de revisões. test-ui.mjs, test-lista.mjs, test-reminders.mjs, sync-test.mjs, test-mobile.mjs, test.mjs, balance.mjs, share-test.mjs e visit-title.mjs cobrem regressões. Para visit-title use MOBILE=1 no ambiente. Execute um teste por vez. A referência para bench.mjs fica em Versao52. Os testes usam bases descartáveis, sem acesso às credenciais de produção.

Não publique o backup ou a pasta da chave. Em caso de conflito, uma cópia local é arquivada ao aplicar o Drive. No Windows fica na tabela drive_meta com prefixo archive e no Android no IndexedDB assistencia-pendencias-v1 sob a conta, raiz e chave arquivo. Proteja essas cópias como dados de clientes. A restauração seletiva exige revisão manual.
