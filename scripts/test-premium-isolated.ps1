$ErrorActionPreference = 'Stop'
# Only local binaries and a newly generated database are used. No hosted URL is read.
$binaryDirectory = $env:FOCLI_PG_BIN
if (-not $binaryDirectory) { $binaryDirectory = Split-Path (Get-Command initdb.exe -ErrorAction Stop).Source }
$binaryDirectory = (Resolve-Path -LiteralPath $binaryDirectory).Path
$temporaryRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$testDirectory = Join-Path $temporaryRoot ('focli-premium-tests.' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $testDirectory | Out-Null
$dataDirectory = Join-Path $testDirectory 'data'
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
$listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
$previous = @{}
foreach ($key in @('FOCLI_ISOLATED_PG_SOCKET','FOCLI_ISOLATED_PG_DIR','FOCLI_ISOLATED_PG_PORT')) { $previous[$key] = [Environment]::GetEnvironmentVariable($key) }
function Run-Pg([string]$Name, [string[]]$Arguments) {
  $quoted = ($Arguments | ForEach-Object { '"' + $_.Replace('"','\"') + '"' }) -join ' '
  $process = Start-Process -FilePath (Join-Path $binaryDirectory ($Name + '.exe')) -ArgumentList $quoted -PassThru -WindowStyle Hidden
  $process.WaitForExit()
  if ($process.ExitCode -ne 0) { throw "$Name failed with exit code $($process.ExitCode)" }
}
$testExitCode = 1
try {
  Run-Pg 'initdb' @('-D',$dataDirectory,'--auth=trust','--no-locale','-E','UTF8','-U','postgres')
  Run-Pg 'pg_ctl' @('-D',$dataDirectory,'-l',(Join-Path $testDirectory 'postgres.log'),'-o',"-h 127.0.0.1 -p $port",'-w','start')
  $env:FOCLI_ISOLATED_PG_SOCKET = $null
  $env:FOCLI_ISOLATED_PG_DIR = $testDirectory
  $env:FOCLI_ISOLATED_PG_PORT = "$port"
  & node scripts/bootstrap-isolated-postgres.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Isolated database bootstrap failed' }
  & node node_modules/vitest/vitest.mjs run
  $testExitCode = $LASTEXITCODE
} finally {
  if (Test-Path -LiteralPath (Join-Path $dataDirectory 'postmaster.pid')) { Run-Pg 'pg_ctl' @('-D',$dataDirectory,'-m','immediate','-w','stop') }
  foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key,$previous[$key]) }
  # Resolve and verify the exact generated target before recursive cleanup.
  $resolved = [IO.Path]::GetFullPath($testDirectory)
  if ([IO.Path]::GetDirectoryName($resolved).TrimEnd('\') -ne $temporaryRoot.TrimEnd('\') -or [IO.Path]::GetFileName($resolved) -notmatch '^focli-premium-tests\.[a-f0-9-]+$') { throw 'Refusing cleanup outside the isolated test directory' }
  Remove-Item -LiteralPath $resolved -Recurse -Force
}
exit $testExitCode

