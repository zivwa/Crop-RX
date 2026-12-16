[CmdletBinding()]
param([ValidateRange(1, 65535)][int]$Port = 8081, [switch]$RazorpayTest)

$ErrorActionPreference = "Stop"
$originalKey = $env:RAZORPAY_KEY_ID
$originalSecret = $env:RAZORPAY_KEY_SECRET
Push-Location $PSScriptRoot
try {
    $jar = "target/agristore-backend-0.1.0.jar"
    if (!(Test-Path -LiteralPath $jar)) {
        throw "Build the backend with mvn package using JDK 21 before starting it."
    }

    if (!$env:GOOGLE_APPLICATION_CREDENTIALS) {
        $env:GOOGLE_APPLICATION_CREDENTIALS = (Resolve-Path -LiteralPath "data/firebase-service-account.json").Path
    }
    $env:PORT = "$Port"
    $env:BIND_ADDRESS = "127.0.0.1"
    $env:AUTH_MODE = "firebase-commerce"
    $env:FIREBASE_ENABLED = "true"
    $env:FIREBASE_PROJECT_ID = "agristore-dev"
    $env:FIRESTORE_DATABASE_ID = "default"
    $env:FIRESTORE_STORE = "storefront-v2"
    $env:FIREBASE_STORAGE_BUCKET = "agristore-dev"
    $env:CATALOG_SOURCE = "local"
    $env:TEST_PAYMENTS = "false"
    $env:SEED_STOREFRONT = "false"

    $keyFile = Join-Path $env:LOCALAPPDATA "CropRx/razorpay-test.xml"
    if ($RazorpayTest) {
        $env:RAZORPAY_KEY_ID = (Read-Host "Razorpay test key ID").Trim()
        if ($env:RAZORPAY_KEY_ID -notmatch '^rzp_test_[A-Za-z0-9]+$') {
            throw "Only Razorpay test keys are accepted."
        }
        $secret = Read-Host "Razorpay test secret" -AsSecureString
        if (!$secret.Length) { throw "A test secret is required." }
        $env:RAZORPAY_KEY_SECRET = [System.Net.NetworkCredential]::new("", $secret).Password
        [System.IO.Directory]::CreateDirectory((Split-Path $keyFile)) | Out-Null
        [PSCredential]::new($env:RAZORPAY_KEY_ID, $secret) | Export-Clixml -LiteralPath $keyFile
        $secret.Dispose()
    } elseif (!$originalKey -and !$originalSecret -and (Test-Path -LiteralPath $keyFile)) {
        $credential = Import-Clixml -LiteralPath $keyFile
        if ($credential.UserName -match '^rzp_test_[A-Za-z0-9]+$') {
            $env:RAZORPAY_KEY_ID = $credential.UserName
            $env:RAZORPAY_KEY_SECRET = $credential.GetNetworkCredential().Password
        }
    }

    java.exe -jar $jar --logging.level.org.springframework.boot.autoconfigure.security=ERROR
    exit $LASTEXITCODE
} finally {
    $env:RAZORPAY_KEY_ID = $originalKey
    $env:RAZORPAY_KEY_SECRET = $originalSecret
    Pop-Location
}
