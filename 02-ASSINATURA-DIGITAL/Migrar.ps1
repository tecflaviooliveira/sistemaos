param([switch]$Restaurar)
$ErrorActionPreference='Stop'
$base="$PSScriptRoot/AssistenciaOS51"
$portatil="$PSScriptRoot/osloja51-portatil.p12"
$dest="$HOME/.android/AssistenciaOS51"
$tool="$PSScriptRoot/../03-FERRAMENTAS/MundoImpressoraBuild/jdk/jdk-17.0.21.1+2/bin/keytool.exe"
if($Restaurar -and (Test-Path $dest)){throw 'Destino existente. Nada foi substituído.'}
if(!$Restaurar -and (Test-Path $portatil)){throw 'Arquivo portátil já existe.'}
try {
 if(!$Restaurar){
  $env:OS_ORIG=[Net.NetworkCredential]::new('',(Get-Content "$base/senha.dpapi"|ConvertTo-SecureString)).Password
  $senha=Read-Host 'Crie uma senha forte e guarde-a fora do backup' -AsSecureString
  $env:OS_PORT=[Net.NetworkCredential]::new('',$senha).Password
  if($senha.Length -lt 16 -or $env:OS_PORT -cne [Net.NetworkCredential]::new('',(Read-Host 'Repita a senha' -AsSecureString)).Password){throw 'Use pelo menos 16 caracteres e repita a mesma senha.'}
  & $tool -importkeystore -srckeystore "$base/osloja51.p12" -srcstorepass:env OS_ORIG -destkeystore $portatil -deststoretype PKCS12 -deststorepass:env OS_PORT -srcalias osloja51 -noprompt
  if($LASTEXITCODE){throw 'Falha na exportação'}
 }else{
  $senha=Read-Host 'Senha da cópia portátil' -AsSecureString
  $env:OS_PORT=[Net.NetworkCredential]::new('',$senha).Password
 }
 $cert=[Security.Cryptography.X509Certificates.X509Certificate2]::new($portatil,$env:OS_PORT,[Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet)
 if(!$cert.HasPrivateKey -or $cert.Thumbprint -ne 'B5CF9C3A5F76914C94C1BFF9B2A267E5FA3DF871'){throw 'Certificado incorreto'}
 if($Restaurar){
  New-Item -ItemType Directory $dest | Out-Null
  Copy-Item -LiteralPath $portatil -Destination "$dest/osloja51.p12"
  ConvertFrom-SecureString $senha | Set-Content "$dest/senha.dpapi"
 }
 'Chave conferida com sucesso.'
}finally{$env:OS_ORIG=$null;$env:OS_PORT=$null}
