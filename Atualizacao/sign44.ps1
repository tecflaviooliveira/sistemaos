$ErrorActionPreference='Stop'
$d="$env:TEMP/osaudit23"
$java="$d/runtime/jdk4py/java-runtime/bin/java.exe"
$jar="$d/android-15/lib/apksigner.jar"
$dest="../Assistencia-Tecnica-4.4.apk"
& "$d/android-15/zipalign.exe" -f -p 4 unsigned.apk aligned.apk
if ($LASTEXITCODE){throw 'align'}
$k="$HOME/.android/AssistenciaOS4"
try{
$env:OS4_KEY_PASS=[Net.NetworkCredential]::new('',(Get-Content "$k/senha.dpapi" | ConvertTo-SecureString)).Password
& $java --enable-native-access=ALL-UNNAMED -jar $jar sign --ks "$k/osloja4.p12" --ks-pass env:OS4_KEY_PASS --v4-signing-enabled false --out $dest aligned.apk
if ($LASTEXITCODE){throw 'sign'}
}finally{$env:OS4_KEY_PASS=$null}
& $java --enable-native-access=ALL-UNNAMED -jar $jar verify --verbose --print-certs $dest | Select-Object -First 12
& "$d/android-15/zipalign.exe" -c -p 4 $dest
