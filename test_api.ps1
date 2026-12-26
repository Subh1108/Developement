$url = "http://127.0.0.1:8003"

function call($name, $method, $path, $expect, $body, $token) {
    $p = @{ Uri = "$url$path"; Method = $method; SkipHttpErrorCheck = $true }
    if ($body)  { $p.Body = $body | ConvertTo-Json; $p.ContentType = "application/json" }
    if ($token) { $p.Headers = @{ Authorization = "Bearer $token" } }
    $r = Invoke-WebRequest @p
    if ($r.StatusCode -eq $expect) { Write-Host "PASS  $name ($($r.StatusCode))" -ForegroundColor Green }
    else { Write-Host "FAIL  $name (chahiye $expect, mila $($r.StatusCode))" -ForegroundColor Red }
    try { $r.Content | ConvertFrom-Json } catch {}
}

$n = Get-Random
$rahul = @{ email = "rahul$n@test.com"; password = "test12345" }
$priya = @{ email = "priya$n@test.com"; password = "test12345" }
$agent = @{ email = "agent$n@test.com"; password = "test12345" }

$null = call "Home" Get "/" 200
$null = call "Register Rahul" Post "/register" 201 $rahul
$null = call "Register dobara" Post "/register" 409 $rahul
$null = call "Register Priya" Post "/register" 201 $priya
$null = call "Register Agent" Post "/register" 201 $agent
docker compose exec -T db psql -U app -d helpdesk -c "UPDATE users SET role='agent' WHERE email='$($agent.email)';"

$null = call "Bina login" Get "/tickets" 401
$null = call "Galat password" Post "/login" 401 @{ email = $rahul.email; password = "galat12345" }
$r = (call "Login Rahul" Post "/login" 200 $rahul).access_token
$p = (call "Login Priya" Post "/login" 200 $priya).access_token
$a = (call "Login Agent" Post "/login" 200 $agent).access_token

$null = call "Me" Get "/me" 200 $null $r
$t = call "Ticket banao" Post "/tickets" 201 @{ title = "Wifi band"; description = "Room 12" } $r
$id = $t.id
$null = call "Apni list" Get "/tickets" 200 $null $r
$null = call "Ek ticket" Get "/tickets/$id" 200 $null $r
$null = call "User status nahi badal sakta" Patch "/tickets/$id" 403 @{ status = "resolved" } $r
$null = call "Priya ko Rahul ka nahi dikhe" Get "/tickets/$id" 404 $null $p
$null = call "Agent sab dekhe" Get "/tickets/$id" 200 $null $a
$null = call "Agent resolve kare" Patch "/tickets/$id" 200 @{ status = "resolved" } $a
$null = call "Galat status" Patch "/tickets/$id" 422 @{ status = "hello" } $a
$null = call "Delete" Delete "/tickets/$id" 200 $null $r
$null = call "Delete ke baad" Get "/tickets/$id" 404 $null $r