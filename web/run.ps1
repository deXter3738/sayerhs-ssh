# Shreyas Bhosale's portfolio, in your terminal.
#
#   powershell -c "irm https://term.sayerhs.com/run.ps1 | iex"
#
# It downloads one small program into a temporary folder, checks it, runs it, and
# deletes it when you quit. Nothing is installed and nothing asks for admin rights.
# Source: https://github.com/deXter3738/sayerhs-ssh
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # the progress bar makes downloads many times slower in Windows PowerShell
  $base = 'https://github.com/deXter3738/sayerhs-ssh/releases/latest/download'
  if ($env:SAYERHS_BASE) { $base = $env:SAYERHS_BASE }
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}

  $cpu = $env:PROCESSOR_ARCHITECTURE
  if ($env:PROCESSOR_ARCHITEW6432) { $cpu = $env:PROCESSOR_ARCHITEW6432 }
  $arch = switch ($cpu) { 'ARM64' { 'arm64' } 'AMD64' { 'amd64' } default { '' } }
  if (-not $arch) {
    Write-Host "Sorry, there is no version for this processor ($cpu). You can see the same work at https://sayerhs.com"
    return
  }

  $file = "sayerhs_windows_$arch.exe"
  $dir = Join-Path ([IO.Path]::GetTempPath()) ('sayerhs-' + [Guid]::NewGuid().ToString('N'))
  try {
    New-Item -ItemType Directory -Path $dir | Out-Null
    $exe = Join-Path $dir $file
    $sums = Join-Path $dir 'checksums.txt'
    Write-Host "Opening Shreyas's portfolio..."
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$file" -OutFile $exe
    Invoke-WebRequest -UseBasicParsing -Uri "$base/checksums.txt" -OutFile $sums

    $want = ''
    foreach ($line in Get-Content $sums) { $p = $line -split '\s+'; if ($p[1] -eq $file) { $want = $p[0] } }
    $got = (Get-FileHash -Algorithm SHA256 -Path $exe).Hash
    if (-not $want -or $want -ne $got) { throw "the download doesn't match its checksum, so it was not run" }

    & $exe -local
  } catch {
    Write-Host "That didn't work: $($_.Exception.Message)"
    Write-Host 'You can see the same work at https://sayerhs.com'
  } finally {
    Remove-Item -Recurse -Force -Path $dir -ErrorAction SilentlyContinue
  }
}
