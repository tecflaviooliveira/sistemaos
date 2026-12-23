# Backup de desenvolvimento • Android 5.1

A pasta contém a chave privada de assinatura. Mantenha o backup protegido e faça uma segunda cópia em mídia segura. A pasta atual está no mesmo disco do projeto.

## Antes de deixar o computador original

A senha.dpapi só funciona no perfil original. No PowerShell 7, abra a pasta backup desenvolvimento e execute

    .\02-ASSINATURA-DIGITAL\Migrar.ps1

Crie uma senha forte de pelo menos 16 caracteres e guarde-a separadamente. Confirme a mensagem de sucesso e a presença de 02-ASSINATURA-DIGITAL\osloja51-portatil.p12 antes de transferir a pasta ou formatar o PC.

## No computador novo

Instale PowerShell 7, Python e Node.js. Use Chrome para testes. Abra o PowerShell 7 na raiz do backup e execute

    .\02-ASSINATURA-DIGITAL\Migrar.ps1 -Restaurar

Informe a senha portátil. O script confere a chave e cria a proteção do novo perfil sem substituir diretórios existentes. Copie 03-FERRAMENTAS\MundoImpressoraBuild para %LOCALAPPDATA% e faça uma cópia de trabalho de 01-PROJETO-COMPLETO\sistema os Versao-4.

Só execute assinar.ps1 dentro de Android51 após restaurar a chave. Sem a pasta da chave, ele gera outra assinatura. Confira o SHA-1 em 04-GOOGLE-CLOUD. Não execute port.py sobre mudanças novas, pois ele recria arquivos a partir do APK 5.0. O projeto depende do APK base para os módulos nativos compilados. A conta Google e os dados reais do telefone não fazem parte deste backup de desenvolvimento.
