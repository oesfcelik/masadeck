# MasaDeck köprüsünü derleyip çalıştırır. Yönetici yetkisi istemez, kurulum yapmaz.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$cs = [IO.File]::ReadAllText((Join-Path $here 'bridge.cs'), [Text.Encoding]::UTF8)
Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Core, System.Management, System.Web.Extensions, System.Drawing, System.Windows.Forms, System.Security
try {
    # Add-Type .winmd kabul etmiyor; derleyiciyi doğrudan çağırıyoruz
    $md = Join-Path $env:WINDIR 'System32\WinMetadata'
    $fw = [Runtime.InteropServices.RuntimeEnvironment]::GetRuntimeDirectory()
    $p = New-Object CodeDom.Compiler.CompilerParameters
    $p.GenerateInMemory = $true
    foreach ($n in 'Windows.Media.winmd', 'Windows.Foundation.winmd', 'Windows.Storage.winmd') { [void]$p.ReferencedAssemblies.Add((Join-Path $md $n)) }
    foreach ($n in 'System.dll', 'System.Core.dll', 'System.Runtime.dll', 'System.Runtime.InteropServices.WindowsRuntime.dll', 'System.Threading.Tasks.dll', 'System.IO.dll') { [void]$p.ReferencedAssemblies.Add((Join-Path $fw $n)) }
    $m = [IO.File]::ReadAllText((Join-Path $here 'media.cs'), [Text.Encoding]::UTF8)
    $r = (New-Object Microsoft.CSharp.CSharpCodeProvider).CompileAssemblyFromSource($p, $m)
    if ($r.Errors.HasErrors) { throw (($r.Errors | Select-Object -First 6 | ForEach-Object { $_.ToString() }) -join "`n") }
    [Masa.Br]::Media = [Delegate]::CreateDelegate([Func[string, Collections.Generic.Dictionary[string, object], object]], $r.CompiledAssembly.GetType('Masa.Med').GetMethod('Do'))
} catch { [Console]::Error.WriteLine('MEDYA: ' + $_.Exception.Message) }
[Masa.Br]::Run()
