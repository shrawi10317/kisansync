$base = "http://localhost:5000/api/auth"

function Get-Token($path, $identifier, $password) {
  $body = @{ identifier = $identifier; password = $password } | ConvertTo-Json
  $r = Invoke-RestMethod -Uri "$base/$path" -Method Post -ContentType "application/json" -Body $body
  return $r.token
}

function Get-Status($url, $token) {
  $headers = @{}
  if ($token) { $headers["Authorization"] = "Bearer $token" }
  try {
    $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing
    return [int]$r.StatusCode
  } catch {
    return [int]$_.Exception.Response.StatusCode
  }
}

$tokens = @{
  farmer  = Get-Token "login"          "9876543210"            "Farmer@123"
  officer = Get-Token "officer/login"  "officer@kisansync.demo" "Officer@12345"
  admin   = Get-Token "admin/login"    "admin@kisansync.demo"   "Admin@12345"
  none    = $null
}

$routes = @("farmer", "officer", "admin")
$failures = 0

foreach ($who in @("farmer", "officer", "admin", "none")) {
  foreach ($route in $routes) {
    if ($who -eq "none") { $expected = 401 }
    elseif ($who -eq $route) { $expected = 200 }
    else { $expected = 403 }

    $actual = Get-Status "$base/role-check/$route" $tokens[$who]
    $result = if ($actual -eq $expected) { "PASS" } else { $failures++; "FAIL" }
    "{0,-8} token on /role-check/{1,-8} expected {2}, got {3}  {4}" -f $who, $route, $expected, $actual, $result
  }
}

Write-Host ""
if ($failures -eq 0) { Write-Host "ALL 12 CHECKS PASSED" } else { Write-Host "$failures CHECK(S) FAILED" }