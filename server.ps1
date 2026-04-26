$listener = New-Object System.Net.HttpListener
$networkMode = $false

# Try network-accessible mode first (requires Run as Administrator)
try {
    $listener.Prefixes.Add("http://*:8080/")
    $listener.Start()
    $networkMode = $true
} catch {
    # Fall back to localhost-only
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add("http://localhost:8080/")
    $listener.Start()
    Write-Host "[INFO] Running in localhost-only mode."
    Write-Host "[TIP]  To allow other devices on your WiFi, right-click PowerShell > Run as Administrator"
}
Write-Host "======================================"
Write-Host "  365 Cars Server running on port 8080"
Write-Host "  Local:   http://localhost:8080/"
Write-Host "  Network: http://$((Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' -and $_.IPAddress -notmatch '^169' } | Select-Object -First 1).IPAddress):8080/"
Write-Host "======================================"
Write-Host "Press Ctrl+C to stop"

$root = "c:\Users\admin\OneDrive\Documents\365-cars-website"
$leadsFile = Join-Path $root "data\leads.json"
$statusFile = Join-Path $root "data\statuses.json"

# Ensure data directory exists
$dataDir = Join-Path $root "data"
if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir -Force | Out-Null }
if (-not (Test-Path $leadsFile)) { Set-Content -Path $leadsFile -Value "[]" -Encoding UTF8 }
if (-not (Test-Path $statusFile)) { Set-Content -Path $statusFile -Value "{}" -Encoding UTF8 }

function Send-Json($response, $jsonString, $statusCode = 200) {
    $response.StatusCode = $statusCode
    $response.ContentType = "application/json"
    $response.Headers.Add("Access-Control-Allow-Origin", "*")
    $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
    $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonString)
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
}

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $localPath = $request.Url.LocalPath
    $method = $request.HttpMethod

    # Handle CORS preflight
    if ($method -eq "OPTIONS") {
        Send-Json $response '{"ok":true}'
        $response.Close()
        continue
    }

    # ============ API ROUTES ============

    # POST /api/leads - Customer submits a new lead (from any device)
    if ($localPath -eq "/api/leads" -and $method -eq "POST") {
        try {
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()

            $newLead = $body | ConvertFrom-Json
            
            # Read existing leads
            $existingJson = Get-Content -Path $leadsFile -Raw -Encoding UTF8
            $leads = $existingJson | ConvertFrom-Json
            if (-not $leads) { $leads = @() }
            
            # Force to array for single-item edge case
            if ($leads -isnot [System.Array]) { $leads = @($leads) }

            $leads += $newLead

            # PowerShell's ConvertTo-Json unwraps single-item arrays into objects.
            # We must manually build a proper JSON array string.
            $jsonItems = @()
            foreach ($l in $leads) {
                $jsonItems += ($l | ConvertTo-Json -Depth 10 -Compress)
            }
            $arrayJson = "[" + ($jsonItems -join ",") + "]"
            Set-Content -Path $leadsFile -Value $arrayJson -Encoding UTF8

            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] NEW LEAD: $($newLead.name) - $($newLead.phone)"
            Send-Json $response '{"result":"success","message":"Lead saved to server."}'
        } catch {
            Write-Host "[ERROR] POST /api/leads: $_"
            Send-Json $response "{`"result`":`"error`",`"message`":`"$_`"}" 500
        }
        $response.Close()
        continue
    }

    # GET /api/leads - Admin fetches all leads
    if ($localPath -eq "/api/leads" -and $method -eq "GET") {
        try {
            $existingJson = Get-Content -Path $leadsFile -Raw -Encoding UTF8
            Send-Json $response $existingJson
        } catch {
            Send-Json $response "[]"
        }
        $response.Close()
        continue
    }

    # PUT /api/leads - Admin overwrites all leads (delete/clear)
    if ($localPath -eq "/api/leads" -and $method -eq "PUT") {
        try {
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()
            Set-Content -Path $leadsFile -Value $body -Encoding UTF8
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] LEADS UPDATED by admin"
            Send-Json $response '{"result":"success"}'
        } catch {
            Send-Json $response "{`"result`":`"error`",`"message`":`"$_`"}" 500
        }
        $response.Close()
        continue
    }

    # GET /api/statuses - Admin fetches statuses
    if ($localPath -eq "/api/statuses" -and $method -eq "GET") {
        try {
            $existingJson = Get-Content -Path $statusFile -Raw -Encoding UTF8
            Send-Json $response $existingJson
        } catch {
            Send-Json $response "{}"
        }
        $response.Close()
        continue
    }

    # PUT /api/statuses - Admin saves statuses
    if ($localPath -eq "/api/statuses" -and $method -eq "PUT") {
        try {
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()
            Set-Content -Path $statusFile -Value $body -Encoding UTF8
            Send-Json $response '{"result":"success"}'
        } catch {
            Send-Json $response "{`"result`":`"error`",`"message`":`"$_`"}" 500
        }
        $response.Close()
        continue
    }

    # ============ STATIC FILES ============
    if ($localPath -eq "/") { $localPath = "/index.html" }
    
    $filePath = Join-Path $root ($localPath.TrimStart("/"))
    
    if (Test-Path $filePath) {
        $content = [System.IO.File]::ReadAllBytes($filePath)
        $ext = [System.IO.Path]::GetExtension($filePath)
        
        switch ($ext) {
            ".html"  { $response.ContentType = "text/html" }
            ".css"   { $response.ContentType = "text/css" }
            ".js"    { $response.ContentType = "application/javascript" }
            ".json"  { $response.ContentType = "application/json" }
            ".png"   { $response.ContentType = "image/png" }
            ".jpg"   { $response.ContentType = "image/jpeg" }
            ".jpeg"  { $response.ContentType = "image/jpeg" }
            ".mp4"   { $response.ContentType = "video/mp4" }
            ".webp"  { $response.ContentType = "image/webp" }
            ".svg"   { $response.ContentType = "image/svg+xml" }
            ".ico"   { $response.ContentType = "image/x-icon" }
            default  { $response.ContentType = "application/octet-stream" }
        }
        
        $response.ContentLength64 = $content.Length
        $response.OutputStream.Write($content, 0, $content.Length)
    } else {
        $response.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes("Not Found: $localPath")
        $response.OutputStream.Write($msg, 0, $msg.Length)
    }
    
    $response.Close()
}
