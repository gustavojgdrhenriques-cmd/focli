param(
  [Parameter(Mandatory = $true)][string]$PostgresBin,
  [int]$Port = 55441,
  [switch]$FullSuite,
  [string]$PaymentMigrationRef
)

$ErrorActionPreference = 'Stop'
$clusterName = 'focli-premium-tests.' + [guid]::NewGuid().ToString('N')
$clusterRoot = Join-Path ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())) $clusterName
$data = Join-Path $clusterRoot 'data'
$pgCtl = Join-Path $PostgresBin 'pg_ctl.exe'
$initDb = Join-Path $PostgresBin 'initdb.exe'
if (-not (Test-Path -LiteralPath $pgCtl) -or -not (Test-Path -LiteralPath $initDb)) {
  throw 'PostgreSQL binaries unavailable'
}
New-Item -ItemType Directory -Path $clusterRoot | Out-Null
try {
  & $initDb -D $data -U postgres -A trust --no-locale
  if ($LASTEXITCODE -ne 0) { throw 'initdb failed' }
  & $pgCtl -D $data -l (Join-Path $clusterRoot 'postgres.log') -o "-h 127.0.0.1 -p $Port" -w start
  if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL start failed' }
  $env:FOCLI_ISOLATED_PG_DIR = $clusterRoot
  $env:FOCLI_ISOLATED_PG_PORT = "$Port"
  node scripts/bootstrap-isolated-postgres.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Isolated migration bootstrap failed' }
  node scripts/test-validated-focus-upgrade.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Legacy upgrade failed' }
  if ($PaymentMigrationRef) {
    $env:FOCLI_PAYMENT_MIGRATION_REF = $PaymentMigrationRef
    node scripts/test-focus-payment-compatibility.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Payment migration compatibility failed' }
  }
  node node_modules/vitest/vitest.mjs run src/test/validated-focus-database.test.ts
  if ($LASTEXITCODE -ne 0) { throw 'Validated focus database tests failed' }
  if ($FullSuite) {
    node node_modules/vitest/vitest.mjs run
    if ($LASTEXITCODE -ne 0) { throw 'Full test suite failed' }
  }
} finally {
  if (Test-Path -LiteralPath $data) { & $pgCtl -D $data -m immediate -w stop 2>$null | Out-Null }
  Remove-Item Env:FOCLI_ISOLATED_PG_DIR -ErrorAction SilentlyContinue
  Remove-Item Env:FOCLI_ISOLATED_PG_PORT -ErrorAction SilentlyContinue
  Remove-Item Env:FOCLI_PAYMENT_MIGRATION_REF -ErrorAction SilentlyContinue
  $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
  $resolved = [IO.Path]::GetFullPath($clusterRoot)
  if ([IO.Path]::GetDirectoryName($resolved).TrimEnd('\') -ne $tempRoot -or
      [IO.Path]::GetFileName($resolved) -notmatch '^focli-premium-tests\.[a-f0-9]{32}$') {
    throw 'Refusing cleanup outside isolated temporary directory'
  }
  Remove-Item -LiteralPath $resolved -Recurse -Force
}
