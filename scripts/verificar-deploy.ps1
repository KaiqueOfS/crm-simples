# Confere, ANTES de gastar um deploy, se o ultimo commit passa nos limites do
# SnapDeploy gratuito e se a demo sobe. Uso (na raiz do projeto):
#   .\scripts\verificar-deploy.ps1
# Trabalha numa copia limpa do HEAD, numa pasta temporaria: nao le o .env.
# Detalhes em docs/DEPLOY.md.

$raiz = Split-Path -Parent $PSScriptRoot
$trabalho = Join-Path ([IO.Path]::GetTempPath()) ("orbis-deploy-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
$copia = Join-Path $trabalho "copia"
$resultados = New-Object System.Collections.ArrayList
$avisos = New-Object System.Collections.ArrayList
$total = [Diagnostics.Stopwatch]::StartNew()

function Add-Resultado($nome, $ok, $detalhe) {
    [void]$resultados.Add([pscustomobject]@{ Nome = $nome; Ok = $ok; Detalhe = $detalhe })
    $marca = if ($ok) { "OK    " } else { "FALHOU" }
    Write-Host ("[{0}] {1} {2}" -f $marca, $nome, $detalhe)
}

# Roda um comando numa pasta, com a saida num log. Devolve os segundos, ou $null se falhar.
function Invoke-Etapa($nome, $pasta, $comando) {
    $log = Join-Path $trabalho (($nome -replace '[^a-zA-Z0-9]', '-') + ".log")
    $relogio = [Diagnostics.Stopwatch]::StartNew()
    Push-Location $pasta
    cmd /c "$comando > `"$log`" 2>&1"
    $codigo = $LASTEXITCODE
    Pop-Location
    $segundos = [int]$relogio.Elapsed.TotalSeconds
    if ($codigo -eq 0) {
        Add-Resultado $nome $true "(${segundos}s)"
        return $segundos
    }
    Add-Resultado $nome $false "(${segundos}s) log: $log"
    Get-Content $log -Tail 15 | ForEach-Object { Write-Host "    $_" }
    return $null
}

function Get-PortaLivre {
    $ouvinte = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, 0)
    $ouvinte.Start()
    $porta = $ouvinte.LocalEndpoint.Port
    $ouvinte.Stop()
    return $porta
}

# Sobe o jar no perfil demo e devolve tempos e respostas. Sempre encerra o processo.
function Test-Jar($jar, $extra) {
    $porta = Get-PortaLivre
    $log = Join-Path $trabalho "app-$porta.log"
    $bytes = New-Object byte[] 48
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $env:JWT_SECRET = [Convert]::ToBase64String($bytes)   # so em memoria
    $env:SPRING_PROFILES_ACTIVE = "demo"
    $env:APP_DEMO_SEED_ENABLED = "false"                  # imita o preenchimento do SnapDeploy
    $env:PORT = "$porta"
    $env:DB_PASSWORD = $null

    $argumentos = @("-Xmx256m", "-XX:+UseSerialGC", "-XX:ActiveProcessorCount=1", "-jar", "`"$jar`"") + $extra
    $relogio = [Diagnostics.Stopwatch]::StartNew()
    $processo = Start-Process java -ArgumentList $argumentos -WorkingDirectory $trabalho -PassThru `
        -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    $r = @{ Up = $false; Login = $false; Hsts = $false; Subida = 0.0; PrimeiroLogin = 0; Log = $log }
    try {
        $base = "http://localhost:$porta"
        while ($relogio.Elapsed.TotalSeconds -lt 180 -and -not $processo.HasExited) {
            try {
                $saude = Invoke-RestMethod "$base/actuator/health" -TimeoutSec 2
                if ($saude.status -eq "UP") { $r.Up = $true; break }
            } catch { Start-Sleep -Milliseconds 200 }
        }
        $r.Subida = [Math]::Round($relogio.Elapsed.TotalSeconds, 1)
        if ($r.Up) {
            $corpo = '{"email":"demo@example.com","senha":"Orbis123"}'
            $login = [Diagnostics.Stopwatch]::StartNew()
            try {
                $resposta = Invoke-RestMethod "$base/api/auth/login" -Method Post -ContentType "application/json" -Body $corpo -TimeoutSec 60
                $r.Login = [bool]$resposta.token
            } catch { }
            $r.PrimeiroLogin = [int]$login.Elapsed.TotalMilliseconds
            $pagina = Invoke-WebRequest "$base/" -UseBasicParsing -Headers @{ "X-Forwarded-Proto" = "https" } -TimeoutSec 60
            $r.Hsts = [bool]$pagina.Headers["Strict-Transport-Security"]
        }
    } finally {
        if (-not $processo.HasExited) { Stop-Process -Id $processo.Id -Force; $processo.WaitForExit() }
    }
    return $r
}

function Get-Mediana($valores) {
    $ordenados = @($valores | Sort-Object)
    return $ordenados[[int][Math]::Floor($ordenados.Count / 2)]
}

# Guarda o ambiente para devolver como estava.
$nomes = "JWT_SECRET", "SPRING_PROFILES_ACTIVE", "APP_DEMO_SEED_ENABLED", "PORT", "DB_PASSWORD", "NODE_OPTIONS", "MAVEN_OPTS", "VITE_API_BASE_URL"
$antes = @{}
foreach ($n in $nomes) { $antes[$n] = [Environment]::GetEnvironmentVariable($n) }

try {
    New-Item -ItemType Directory -Force $copia | Out-Null
    Push-Location $raiz
    $commit = git log -1 --format="%h %s"
    $ramo = git branch --show-current
    if (git status --porcelain) { [void]$avisos.Add("Ha mudancas sem commit: elas NAO entram nesta verificacao nem no deploy.") }
    if ((git log "@{u}.." --oneline 2>$null)) { [void]$avisos.Add("Ha commits sem push: o SnapDeploy ainda nao os ve.") }
    if ($ramo -ne "main") { [void]$avisos.Add("Branch atual: $ramo. O deploy sai da main.") }
    git archive --format=tar -o (Join-Path $trabalho "head.tar") HEAD
    Pop-Location
    tar -xf (Join-Path $trabalho "head.tar") -C $copia
    Write-Host "Verificando $commit ($ramo)"

    # 1. Limites do Dockerfile
    $dockerfile = Join-Path $copia "Dockerfile"
    $froms = @(Get-Content $dockerfile | Where-Object { $_ -match '^\s*FROM\s' }).Count
    $tamanho = (Get-Item $dockerfile).Length
    Add-Resultado "Dockerfile: estagios" ($froms -le 2) "($froms de 2)"
    Add-Resultado "Dockerfile: tamanho" ($tamanho -le 3000) "($tamanho de 3000 bytes)"

    # 2. Testes e tipos
    $env:VITE_API_BASE_URL = $null
    $env:NODE_OPTIONS = $null
    $env:MAVEN_OPTS = $null
    [void](Invoke-Etapa "Testes do backend" $copia ".\mvnw.cmd -B -q test")

    # 3. Build com pouca memoria, como no container gratuito
    $env:NODE_OPTIONS = "--max-old-space-size=384"
    $env:MAVEN_OPTS = "-Xmx384m"
    $frontend = Join-Path $copia "frontend"
    $repo = Join-Path $trabalho "m2"
    $tempos = @()
    $tempos += Invoke-Etapa "npm ci" $frontend "npm ci --no-audit --no-fund"
    [void](Invoke-Etapa "Checagem de tipos" $frontend "npx tsc --noEmit")
    $tempos += Invoke-Etapa "Build do frontend" $frontend "npm run build"
    $tempos += Invoke-Etapa "Dependencias Maven (cache vazio)" $copia ".\mvnw.cmd -B -q -Dmaven.repo.local=`"$repo`" dependency:go-offline"
    $tempos += Invoke-Etapa "Jar" $copia ".\mvnw.cmd -B -q -Dmaven.repo.local=`"$repo`" -DskipTests package"
    $build = ($tempos | Measure-Object -Sum).Sum
    $completo = @($tempos | Where-Object { $null -eq $_ }).Count -eq 0
    Add-Resultado "Tempo de build" ($completo -and $build -le 600) "(${build}s; o limite e 600s)"
    if ($build -gt 480) { [void]$avisos.Add("Build passou de 8 minutos: perto do limite de 10.") }

    # 4. Subida da demo, antes e depois dos ajustes de inicializacao
    $jar = Get-ChildItem (Join-Path $copia "target") -Filter "crm-simples-*.jar" -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $jar) {
        Add-Resultado "Subida da demo" $false "(sem jar)"
    } else {
        $semAjuste = @("--spring.main.lazy-initialization=false", "--spring.jpa.hibernate.ddl-auto=validate")
        $a = @(); $d = @()
        foreach ($i in 1..3) {
            $a += Test-Jar $jar.FullName $semAjuste
            $d += Test-Jar $jar.FullName @()
        }
        $falha = @($d | Where-Object { -not $_.Up }).Count
        Add-Resultado "/actuator/health = UP" ($falha -eq 0) ""
        Add-Resultado "Login da conta demo (com seed=false)" (@($d | Where-Object { -not $_.Login }).Count -eq 0) ""
        Add-Resultado "HSTS atras de proxy HTTPS" (@($d | Where-Object { -not $_.Hsts }).Count -eq 0) ""
        if ($falha -gt 0) { Write-Host "    log da aplicacao: $($d[0].Log)" }
        Write-Host ""
        Write-Host "Subida em 1 nucleo, mediana de 3 (o container de 0,25 vCPU e mais lento):"
        Write-Host ("  antes : {0}s ate UP, primeiro login {1}ms" -f (Get-Mediana ($a | ForEach-Object { $_.Subida })), (Get-Mediana ($a | ForEach-Object { $_.PrimeiroLogin })))
        Write-Host ("  depois: {0}s ate UP, primeiro login {1}ms" -f (Get-Mediana ($d | ForEach-Object { $_.Subida })), (Get-Mediana ($d | ForEach-Object { $_.PrimeiroLogin })))
    }
} catch {
    Add-Resultado "Script" $false $_.Exception.Message
} finally {
    foreach ($n in $nomes) { [Environment]::SetEnvironmentVariable($n, $antes[$n]) }
    Set-Location $raiz
}

$falhas = @($resultados | Where-Object { -not $_.Ok })
Write-Host ""
$avisos | ForEach-Object { Write-Host "Aviso: $_" }
Write-Host ("Tempo total: {0}s" -f [int]$total.Elapsed.TotalSeconds)
if ($falhas.Count -eq 0) {
    Remove-Item -Recurse -Force $trabalho -ErrorAction SilentlyContinue
    Write-Host "PRONTO PARA DEPLOY"
    exit 0
}
Write-Host ("NAO PRONTO. Falhou: " + (($falhas | ForEach-Object { $_.Nome }) -join "; "))
Write-Host "Logs em $trabalho"
exit 1
