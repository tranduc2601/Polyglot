param([Parameter(Mandatory)][string]$Address, [Parameter(Mandatory)][string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$rootKey = [System.Security.Cryptography.RSA]::Create(3072)
$serverKey = [System.Security.Cryptography.RSA]::Create(2048)
try {
    $rootRequest = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new(
        'CN=Polyglot Local QA', $rootKey, [System.Security.Cryptography.HashAlgorithmName]::SHA256,
        [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $rootRequest.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true, $false, 0, $true))
    $rootRequest.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new(
        [System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::KeyCertSign, $true))
    $from = [DateTimeOffset]::UtcNow.AddMinutes(-5)
    $until = [DateTimeOffset]::UtcNow.AddDays(30)
    $rootCertificate = $rootRequest.CreateSelfSigned($from, $until.AddDays(1))
    $request = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new(
        "CN=$Address", $serverKey, [System.Security.Cryptography.HashAlgorithmName]::SHA256,
        [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $request.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false, $false, 0, $true))
    $san = [System.Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
    $san.AddIpAddress([System.Net.IPAddress]::Parse($Address))
    $san.AddDnsName('localhost')
    $request.CertificateExtensions.Add($san.Build())
    $usages = [System.Security.Cryptography.OidCollection]::new()
    [void]$usages.Add([System.Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
    $request.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($usages, $true))
    $serial = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
    $issued = $request.Create($rootCertificate, $from, $until, $serial)
    $serverCertificate = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::CopyWithPrivateKey($issued, $serverKey)
    $chain = [System.Security.Cryptography.X509Certificates.X509Certificate2Collection]::new()
    [void]$chain.Add($serverCertificate)
    [void]$chain.Add([System.Security.Cryptography.X509Certificates.X509Certificate2]::new($rootCertificate.RawData))
    $password = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    [System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory 'server.pfx'), $chain.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pkcs12, $password))
    [System.IO.File]::WriteAllText((Join-Path $OutputDirectory 'server.secret'), $password)
    [System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory 'polyglot-local-qa.cer'), $rootCertificate.RawData)
    [System.IO.File]::WriteAllText((Join-Path $OutputDirectory 'ca.pem'), $rootCertificate.ExportCertificatePem())
    @{ address = $Address; expires = $until.ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $OutputDirectory 'metadata.json')
    Write-Output 'Local QA certificate created. No system trust store was changed.'
} finally {
    $rootKey.Dispose()
    $serverKey.Dispose()
}
