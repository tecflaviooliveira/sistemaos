# Desempenho da sincronização com Drive simulado

Comparei os módulos sync.mjs do Windows 2.27 e Android 5.2 com os do Windows 2.28 e Android 5.3. O teste executa os módulos reais no Node.js v24.16.0 e intercepta todas as requisições em memória. Os tempos medidos incluem o processamento JavaScript e a espera do temporizador de 10 ms por requisição, sujeita ao agendamento do Windows. O teste usa dados fictícios e não acessa contas, arquivos do Drive ou bases de clientes.

As setas mostram as médias por operação antes e depois. Os bytes incluem corpos HTTP de envio e resposta, sem cabeçalhos, TLS ou compressão. Valor negativo na redução indica aumento do tempo. O P95 segue o método do posto mais próximo.

## 100 ordens

| Operação | Antes, ms (média / P95 / máx.) | Depois, ms (média / P95 / máx.) | Redução média | Requisições | Bytes |
|---|---:|---:|---:|---:|---:|
| Abrir base | 107,2 / 188,9 / 188,9 | 47,7 / 51,1 / 51,1 | 55,5% | 4,0 → 4,0 | 60139,0 → 60139,0 |
| Consulta sem mudanças | 35,9 / 46,3 / 46,4 | 18,7 / 32,3 / 40,9 | 47,9% | 2,0 → 1,1 | 74,0 → 5,6 |
| Windows → Android | 125,3 / 135,1 / 137,4 | 119,7 / 125,7 / 383,7 | 4,4% | 8,0 → 7,0 | 5070,9 → 4998,9 |
| Android → Windows | 114,0 / 118,8 / 119,4 | 97,4 / 123,2 / 227,0 | 14,6% | 7,0 → 6,0 | 5073,2 → 5001,2 |

## 1.000 ordens

| Operação | Antes, ms (média / P95 / máx.) | Depois, ms (média / P95 / máx.) | Redução média | Requisições | Bytes |
|---|---:|---:|---:|---:|---:|
| Abrir base | 76,8 / 78,3 / 78,3 | 111,0 / 145,9 / 145,9 | -44,7% | 4,0 → 4,0 | 566839,0 → 566839,0 |
| Consulta sem mudanças | 49,7 / 70,4 / 74,7 | 17,2 / 28,7 / 38,0 | 65,5% | 2,0 → 1,1 | 74,0 → 5,6 |
| Windows → Android | 171,5 / 208,7 / 235,7 | 109,5 / 136,5 / 186,4 | 36,1% | 8,0 → 7,0 | 35670,9 → 35598,9 |
| Android → Windows | 156,2 / 178,9 / 200,6 | 89,2 / 103,0 / 114,3 | 42,9% | 7,0 → 6,0 | 35673,2 → 35601,2 |

## 10.000 ordens

| Operação | Antes, ms (média / P95 / máx.) | Depois, ms (média / P95 / máx.) | Redução média | Requisições | Bytes |
|---|---:|---:|---:|---:|---:|
| Abrir base | 113,6 / 130,4 / 130,4 | 120,6 / 137,6 / 137,6 | -6,2% | 4,0 → 4,0 | 5652841,0 → 5652841,0 |
| Consulta sem mudanças | 213,1 / 418,3 / 665,1 | 20,8 / 28,8 / 76,4 | 90,3% | 2,0 → 1,1 | 74,0 → 5,6 |
| Windows → Android | 464,4 / 721,1 / 906,7 | 145,1 / 191,3 / 217,5 | 68,7% | 8,0 → 7,0 | 359670,9 → 359598,9 |
| Android → Windows | 591,7 / 1193,9 / 1253,8 | 144,6 / 174,6 / 184,1 | 75,6% | 7,0 → 6,0 | 359673,2 → 359601,2 |

## Interpretação

Cada tamanho de base inclui três aberturas por openBase sem cache, 20 consultas ociosas no PC e 20 edições por direção. A abertura mede a leitura da base inicial pelo módulo compartilhado, sem login, WebView ou renderização. Cada edição altera o campo de defeito de uma ordem. O emissor publica e o receptor consulta imediatamente. O banco do PC é simulado em memória. As requisições são por operação e não representam o consumo por hora, que depende dos intervalos e da atividade.

O teste não mede os intervalos até a próxima consulta automática, fila persistente, autenticação, gravação em disco, atualização visual, bateria ou rede real. Os tempos não comprovam a meta de 1 a 3 segundos entre aparelhos. A comparação de latências depende da carga local.

## Confiabilidade

Em cada versão e tamanho de base, o teste verifica 40 edições alternadas, igualdade entre os registros, ausência de numeração duplicada e continuidade das revisões. Em seguida força uma edição divergente do mesmo registro e uma colisão de publicação, verifica a união de duas edições em registros diferentes, injeta uma interrupção e uma resposta HTTP 503 e publica novamente após recuperar a conexão. Os dois conflitos e as duas falhas por cenário são intencionais. Todas as verificações passaram sem duplicação observada.

## Reprodução

Com as pastas Versao52 e Versao53 lado a lado, execute node bench.mjs em Versao53. Os arquivos bench-antes.json e bench-depois.json guardam as observações individuais. Se necessário, extraia a pasta Versao52 do arquivo backup/fontes52.tar no diretório superior.
