<#
.SYNOPSIS
    Bo kiem thu E2E tu dong cho he thong LTW3 (3 Spring Boot service - 22 bang MySQL).
.DESCRIPTION
    Kiem tra day du:
      - Xac thuc JWT (401 Unauthorized khi thieu/sai token)
      - Dang ky, dang nhap (username/email), refresh token, logout, /api/auth/me
      - Phan quyen RBAC (ADMIN / TEACHER / STUDENT -> 403 Forbidden khi trai quyen)
      - Kiem tra du lieu dau vao / Validation (400 Bad Request)
      - CRUD day du cho toan bo 22 bang va tu dong don sach du lieu test sau khi chay.
.EXAMPLE
    .\tests\test-api.ps1
    .\tests\test-api.ps1 -Service auth
    .\tests\test-api.ps1 -Service learning
    .\tests\test-api.ps1 -Service exam
#>
param(
    [ValidateSet("all", "auth", "learning", "exam")]
    [string]$Service = "all",
    [string]$AuthUrl = "http://localhost:8081",
    [string]$LearningUrl = "http://localhost:8082",
    [string]$ExamUrl = "http://localhost:8083"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$script:passed = 0
$script:failed = 0
$script:failedList = New-Object System.Collections.ArrayList

function Test-PortOpen {
    param([string]$Url)
    try {
        $uri = [System.Uri]$Url
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect($uri.Host, $uri.Port, $null, $null)
        $wait = $iar.AsyncWaitHandle.WaitOne(1500, $false)
        if ($wait -and $client.Connected) {
            $client.EndConnect($iar)
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Url,
        [string]$Token = $null,
        $Body = $null
    )
    $headers = @{}
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }
    $params = @{
        Method  = $Method
        Uri     = $Url
        Headers = $headers
    }
    if ($PSVersionTable.PSVersion.Major -lt 6) {
        $params["UseBasicParsing"] = $true
    }
    if ($null -ne $Body) {
        $json = if ($Body -is [string]) { $Body } else { ($Body | ConvertTo-Json -Depth 10 -Compress) }
        $params["Body"] = [System.Text.Encoding]::UTF8.GetBytes($json)
        $params["ContentType"] = "application/json; charset=utf-8"
    }
    try {
        $resp = Invoke-WebRequest @params
        $parsed = $null
        if ($resp.Content) {
            try { $parsed = $resp.Content | ConvertFrom-Json } catch { $parsed = $resp.Content }
        }
        return [PSCustomObject]@{ Status = [int]$resp.StatusCode; Body = $parsed; Raw = $resp.Content }
    } catch {
        $status = 0
        $raw = $_.Exception.Message
        if ($_.Exception.Response) {
            $webResp = $_.Exception.Response
            try { $status = [int]$webResp.StatusCode } catch { $status = 0 }
            if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
                $raw = $_.ErrorDetails.Message
            } else {
                try {
                    $stream = $webResp.GetResponseStream()
                    if ($stream) {
                        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
                        $raw = $reader.ReadToEnd()
                        $reader.Close()
                    }
                } catch {}
            }
        }
        $parsed = $null
        if ($raw) {
            try { $parsed = $raw | ConvertFrom-Json } catch { $parsed = $raw }
        }
        return [PSCustomObject]@{ Status = $status; Body = $parsed; Raw = $raw }
    }
}

function Assert-Test {
    param(
        [string]$Group,
        [string]$Name,
        [bool]$Condition,
        [string]$Detail = ""
    )
    if ($Condition) {
        $script:passed++
        Write-Host "[PASS] [$Group] $Name" -ForegroundColor Green
    } else {
        $script:failed++
        [void]$script:failedList.Add("[$Group] $Name :: $Detail")
        Write-Host "[FAIL] [$Group] $Name :: $Detail" -ForegroundColor Red
    }
}

# ============================================================
# 0. KIEM TRA CONG SERVICE DANG CHAY (PRE-FLIGHT CHECK)
# ============================================================
Write-Host "=== Kiem tra trang thai cac service ===" -ForegroundColor Cyan
$requiredServices = @(@{ Name = "auth-user-service"; Url = $AuthUrl })
if ($Service -in @("all", "learning")) {
    $requiredServices += @{ Name = "classroom-learning-service"; Url = $LearningUrl }
}
if ($Service -in @("all", "exam")) {
    $requiredServices += @{ Name = "exam-service"; Url = $ExamUrl }
}

$missing = @()
foreach ($svc in $requiredServices) {
    if (Test-PortOpen $svc.Url) {
        Write-Host "  [OK] $($svc.Name) ($($svc.Url))" -ForegroundColor Green
    } else {
        Write-Host "  [CHUA CHAY] $($svc.Name) ($($svc.Url))" -ForegroundColor Red
        $missing += $svc
    }
}
if ($missing.Count -gt 0) {
    Write-Host ""
    Write-Host "Vui long khoi dong cac service chua chay o tren roi chay lai script nay." -ForegroundColor Yellow
    Write-Host "Xem huong dan chi tiet tai: tests/README.md" -ForegroundColor Yellow
    exit 1
}

$randSuffix = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() % 100000

# ============================================================
# DANG NHAP LAY TOKEN CHUNG (ADMIN / TEACHER / STUDENT)
# ============================================================
$g = "auth-user-service"
Write-Host "`n=== 1. Kiem thu auth-user-service ($AuthUrl) ===" -ForegroundColor Cyan

$adminLogin = Invoke-Api POST "$AuthUrl/api/auth/login" $null @{ usernameOrEmail = "admin"; password = "password" }
Assert-Test $g "POST /api/auth/login (admin) -> 200 ADMIN" ($adminLogin.Status -eq 200 -and $adminLogin.Body.user.roleName -eq "ADMIN" -and $adminLogin.Body.accessToken) "status=$($adminLogin.Status) raw=$($adminLogin.Raw)"
$adminToken = $adminLogin.Body.accessToken
$adminRefresh = $adminLogin.Body.refreshToken

$teacherLogin = Invoke-Api POST "$AuthUrl/api/auth/login" $null @{ usernameOrEmail = "gv_an"; password = "password" }
Assert-Test $g "POST /api/auth/login (gv_an) -> 200 TEACHER" ($teacherLogin.Status -eq 200 -and $teacherLogin.Body.user.roleName -eq "TEACHER") "status=$($teacherLogin.Status)"
$teacherToken = $teacherLogin.Body.accessToken
$teacherRefresh = $teacherLogin.Body.refreshToken

$studentLogin = Invoke-Api POST "$AuthUrl/api/auth/login" $null @{ usernameOrEmail = "sv_cuong"; password = "password" }
Assert-Test $g "POST /api/auth/login (sv_cuong) -> 200 STUDENT" ($studentLogin.Status -eq 200 -and $studentLogin.Body.user.roleName -eq "STUDENT") "status=$($studentLogin.Status)"
$studentToken = $studentLogin.Body.accessToken
$studentRefresh = $studentLogin.Body.refreshToken

if (-not $adminToken -or -not $teacherToken -or -not $studentToken) {
    Write-Host "Khong lay duoc JWT token tu auth-user-service. Kiem tra lai du lieu seed trong auth_db!" -ForegroundColor Red
    exit 1
}

# ============================================================
# 1. AUTH-USER-SERVICE (8081)
# ============================================================
if ($Service -in @("all", "auth")) {
    $r = Invoke-Api GET "$AuthUrl/api/users"
    Assert-Test $g "GET /api/users khong co token -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $r = Invoke-Api GET "$AuthUrl/api/auth/me" "invalid.jwt.token"
    Assert-Test $g "GET /api/auth/me token sai -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $r = Invoke-Api POST "$AuthUrl/api/auth/login" $null @{ usernameOrEmail = "admin"; password = "sai_mat_khau" }
    Assert-Test $g "POST /api/auth/login sai mat khau -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $emailLogin = Invoke-Api POST "$AuthUrl/api/auth/login" $null @{ usernameOrEmail = "levancuong@ltw3.edu.vn"; password = "password" }
    Assert-Test $g "POST /api/auth/login bang email -> 200" ($emailLogin.Status -eq 200 -and $emailLogin.Body.user.username -eq "sv_cuong") "status=$($emailLogin.Status)"

    $me = Invoke-Api GET "$AuthUrl/api/auth/me" $studentToken
    Assert-Test $g "GET /api/auth/me -> 200 (sv_cuong, id=4)" ($me.Status -eq 200 -and $me.Body.username -eq "sv_cuong" -and $me.Body.id -eq 4) "status=$($me.Status)"

    # Register validation + chong leo thang dac quyen
    $r = Invoke-Api POST "$AuthUrl/api/auth/register" $null @{ username = "ab"; email = "sai-email"; password = "123"; fullName = "" }
    Assert-Test $g "POST /api/auth/register du lieu loi -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $regUsername = "sv_test_$randSuffix"
    $reg = Invoke-Api POST "$AuthUrl/api/auth/register" $null @{
        username = $regUsername
        email    = "$regUsername@ltw3.edu.vn"
        password = "password123"
        fullName = "Sinh Vien Test"
        roleId   = 1
    }
    Assert-Test $g "POST /api/auth/register luon ep role STUDENT (chong leo thang) -> 201" ($reg.Status -eq 201 -and $reg.Body.user.roleName -eq "STUDENT") "status=$($reg.Status) role=$($reg.Body.user.roleName)"
    $regUserId = $reg.Body.user.id
    $regRefresh = $reg.Body.refreshToken

    # Refresh -> Logout -> Refresh sau khi logout
    $ref = Invoke-Api POST "$AuthUrl/api/auth/refresh" $null @{ refreshToken = $regRefresh }
    Assert-Test $g "POST /api/auth/refresh token hop le -> 200" ($ref.Status -eq 200 -and $ref.Body.accessToken) "got $($ref.Status)"

    $lo = Invoke-Api POST "$AuthUrl/api/auth/logout" $null @{ refreshToken = $regRefresh }
    Assert-Test $g "POST /api/auth/logout -> 200" ($lo.Status -eq 200) "got $($lo.Status)"

    $refAfter = Invoke-Api POST "$AuthUrl/api/auth/refresh" $null @{ refreshToken = $regRefresh }
    Assert-Test $g "POST /api/auth/refresh sau logout -> 401 (da thu hoi)" ($refAfter.Status -eq 401) "got $($refAfter.Status)"

    # RBAC cho /api/users & /api/roles
    $r = Invoke-Api GET "$AuthUrl/api/users" $studentToken
    Assert-Test $g "STUDENT GET /api/users -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api GET "$AuthUrl/api/users?roleId=3" $teacherToken
    Assert-Test $g "TEACHER GET /api/users?roleId=3 -> 200" ($r.Status -eq 200 -and $r.Body.Count -ge 3) "got $($r.Status)"

    $r = Invoke-Api GET "$AuthUrl/api/users/4" $studentToken
    Assert-Test $g "STUDENT GET /api/users/4 (chinh minh) -> 200" ($r.Status -eq 200 -and $r.Body.username -eq "sv_cuong") "got $($r.Status)"

    $r = Invoke-Api GET "$AuthUrl/api/users/5" $studentToken
    Assert-Test $g "STUDENT GET /api/users/5 (nguoi khac) -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api PUT "$AuthUrl/api/users/4" $studentToken @{ roleId = 1 }
    Assert-Test $g "STUDENT PUT /api/users/4 tu doi roleId=1 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api POST "$AuthUrl/api/roles" $teacherToken @{ name = "TEST_ROLE" }
    Assert-Test $g "TEACHER POST /api/roles -> 403 (chi ADMIN)" ($r.Status -eq 403) "got $($r.Status)"

    # ADMIN CRUD /api/roles
    $rRole = Invoke-Api POST "$AuthUrl/api/roles" $adminToken @{ name = "TEST_ROLE_$randSuffix" }
    Assert-Test $g "ADMIN POST /api/roles -> 201" ($rRole.Status -eq 201) "got $($rRole.Status) $($rRole.Raw)"
    $roleIdCreated = $rRole.Body.id
    $rRoleUpd = Invoke-Api PUT "$AuthUrl/api/roles/$roleIdCreated" $adminToken @{ name = "TEST_ROLE_UPD_$randSuffix" }
    Assert-Test $g "ADMIN PUT /api/roles/{id} -> 200" ($rRoleUpd.Status -eq 200 -and $rRoleUpd.Body.name -eq "TEST_ROLE_UPD_$randSuffix") "got $($rRoleUpd.Status)"
    $rRoleDel = Invoke-Api DELETE "$AuthUrl/api/roles/$roleIdCreated" $adminToken
    Assert-Test $g "ADMIN DELETE /api/roles/{id} -> 204" ($rRoleDel.Status -eq 204) "got $($rRoleDel.Status)"

    # ADMIN CRUD /api/users
    $rUserUpd = Invoke-Api PUT "$AuthUrl/api/users/$regUserId" $adminToken @{ fullName = "Sinh Vien Test Updated" }
    Assert-Test $g "ADMIN PUT /api/users/{id} -> 200" ($rUserUpd.Status -eq 200 -and $rUserUpd.Body.fullName -eq "Sinh Vien Test Updated") "got $($rUserUpd.Status)"
    $rUserDel = Invoke-Api DELETE "$AuthUrl/api/users/$regUserId" $adminToken
    Assert-Test $g "ADMIN DELETE /api/users/{id} -> 204" ($rUserDel.Status -eq 204) "got $($rUserDel.Status)"

    # Quan ly refresh_tokens
    $rTokens = Invoke-Api GET "$AuthUrl/api/refresh-tokens?userId=4" $adminToken
    Assert-Test $g "ADMIN GET /api/refresh-tokens?userId=4 -> 200" ($rTokens.Status -eq 200 -and $rTokens.Body.Count -ge 1) "got $($rTokens.Status)"
    $newTokObj = $rTokens.Body | Where-Object { $_.token -eq $emailLogin.Body.refreshToken } | Select-Object -First 1
    if ($newTokObj) {
        $rRev = Invoke-Api PATCH "$AuthUrl/api/refresh-tokens/$($newTokObj.id)/revoke" $adminToken
        Assert-Test $g "ADMIN PATCH /api/refresh-tokens/{id}/revoke -> 200" ($rRev.Status -eq 200 -and $rRev.Body.revoked -eq $true) "got $($rRev.Status)"
        $rDelTok = Invoke-Api DELETE "$AuthUrl/api/refresh-tokens/$($newTokObj.id)" $adminToken
        Assert-Test $g "ADMIN DELETE /api/refresh-tokens/{id} -> 204" ($rDelTok.Status -eq 204) "got $($rDelTok.Status)"
    } else {
        Assert-Test $g "Tim thay refresh token moi tao de test revoke/delete" $false "khong tim thay"
    }
}

# ============================================================
# 2. CLASSROOM-LEARNING-SERVICE (8082)
# ============================================================
if ($Service -in @("all", "learning")) {
    $g = "classroom-learning-service"
    Write-Host "`n=== 2. Kiem thu classroom-learning-service ($LearningUrl) ===" -ForegroundColor Cyan

    $r = Invoke-Api GET "$LearningUrl/api/subjects"
    Assert-Test $g "GET /api/subjects khong co token -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $r = Invoke-Api GET "$LearningUrl/api/subjects" "bad.token.here"
    Assert-Test $g "GET /api/subjects token sai -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $r = Invoke-Api GET "$LearningUrl/api/subjects" $studentToken
    Assert-Test $g "STUDENT GET /api/subjects -> 200 (>=3 mon seed)" ($r.Status -eq 200 -and $r.Body.Count -ge 3) "got $($r.Status)"

    $r = Invoke-Api POST "$LearningUrl/api/subjects" $studentToken @{ code = "ST101"; name = "Blocked" }
    Assert-Test $g "STUDENT POST /api/subjects -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api POST "$LearningUrl/api/subjects" $teacherToken @{ code = "bad code!"; name = "Invalid Code" }
    Assert-Test $g "TEACHER POST /api/subjects ma mon sai dinh dang -> 400" ($r.Status -eq 400) "got $($r.Status)"

    # CRUD subjects
    $subCreate = Invoke-Api POST "$LearningUrl/api/subjects" $teacherToken @{ code = "TST$randSuffix"; name = "Test Subject"; description = "Mo ta" }
    Assert-Test $g "TEACHER POST /api/subjects -> 201" ($subCreate.Status -eq 201) "got $($subCreate.Status) $($subCreate.Raw)"
    $subId = $subCreate.Body.id
    $subUpd = Invoke-Api PUT "$LearningUrl/api/subjects/$subId" $teacherToken @{ name = "Test Subject Updated" }
    Assert-Test $g "TEACHER PUT /api/subjects/{id} -> 200" ($subUpd.Status -eq 200 -and $subUpd.Body.name -eq "Test Subject Updated") "got $($subUpd.Status)"

    # CRUD + Filter + Validation classrooms
    $r = Invoke-Api GET "$LearningUrl/api/classrooms?joinCode=LTW301" $studentToken
    Assert-Test $g "GET /api/classrooms?joinCode=LTW301 -> 200 (1 lop)" ($r.Status -eq 200 -and $r.Body.Count -eq 1) "got $($r.Status)"

    $r = Invoke-Api POST "$LearningUrl/api/classrooms" $teacherToken @{ subjectId = $subId; teacherId = 2; name = "Bad Join"; joinCode = "AB" }
    Assert-Test $g "TEACHER POST /api/classrooms joinCode qua ngan -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $joinCode = "T" + ($randSuffix % 100000).ToString("D5")
    $clsCreate = Invoke-Api POST "$LearningUrl/api/classrooms" $teacherToken @{ subjectId = $subId; teacherId = 2; name = "Test Classroom"; joinCode = $joinCode; isActive = $true }
    Assert-Test $g "TEACHER POST /api/classrooms -> 201" ($clsCreate.Status -eq 201) "got $($clsCreate.Status) $($clsCreate.Raw)"
    $clsId = $clsCreate.Body.id
    $clsUpd = Invoke-Api PUT "$LearningUrl/api/classrooms/$clsId" $teacherToken @{ name = "Test Classroom Updated" }
    Assert-Test $g "TEACHER PUT /api/classrooms/{id} -> 200" ($clsUpd.Status -eq 200 -and $clsUpd.Body.name -eq "Test Classroom Updated") "got $($clsUpd.Status)"

    # Classroom Members RBAC + workflow
    $r = Invoke-Api GET "$LearningUrl/api/classroom-members?studentId=5" $studentToken
    Assert-Test $g "STUDENT GET /api/classroom-members?studentId=5 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api GET "$LearningUrl/api/classroom-members" $studentToken
    $onlySelf = ($r.Body | Where-Object { $_.studentId -ne 4 }).Count -eq 0
    Assert-Test $g "STUDENT GET /api/classroom-members chi tra du lieu cua minh -> 200" ($r.Status -eq 200 -and $onlySelf) "got $($r.Status)"

    $memCreate = Invoke-Api POST "$LearningUrl/api/classroom-members" $studentToken @{ classroomId = $clsId; status = "APPROVED"; progressPercent = 100 }
    Assert-Test $g "STUDENT xin vao lop bi ep PENDING & progress=0 -> 201" ($memCreate.Status -eq 201 -and $memCreate.Body.status -eq "PENDING" -and [double]$memCreate.Body.progressPercent -eq 0) "status=$($memCreate.Status) raw=$($memCreate.Raw)"
    $memId = $memCreate.Body.id
    $memUpd = Invoke-Api PUT "$LearningUrl/api/classroom-members/$memId" $teacherToken @{ status = "APPROVED"; progressPercent = 50 }
    Assert-Test $g "TEACHER duyet thanh vien lop -> 200 APPROVED" ($memUpd.Status -eq 200 -and $memUpd.Body.status -eq "APPROVED") "got $($memUpd.Status)"
    $memDel = Invoke-Api DELETE "$LearningUrl/api/classroom-members/$memId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/classroom-members/{id} -> 204" ($memDel.Status -eq 204) "got $($memDel.Status)"

    # CRUD sections & lessons
    $secCreate = Invoke-Api POST "$LearningUrl/api/sections" $teacherToken @{ classroomId = $clsId; title = "Chuong Test"; orderIndex = 1 }
    Assert-Test $g "TEACHER POST /api/sections -> 201" ($secCreate.Status -eq 201) "got $($secCreate.Status)"
    $secId = $secCreate.Body.id

    $lesCreate = Invoke-Api POST "$LearningUrl/api/lessons" $teacherToken @{ sectionId = $secId; title = "Bai Hoc Test"; contentHtml = "<p>Noi dung</p>"; orderIndex = 1 }
    Assert-Test $g "TEACHER POST /api/lessons -> 201" ($lesCreate.Status -eq 201) "got $($lesCreate.Status)"
    $lesId = $lesCreate.Body.id

    # Lesson Progress RBAC + CRUD
    $r = Invoke-Api GET "$LearningUrl/api/lesson-progress?studentId=5" $studentToken
    Assert-Test $g "STUDENT GET /api/lesson-progress?studentId=5 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $progCreate = Invoke-Api POST "$LearningUrl/api/lesson-progress" $studentToken @{ lessonId = $lesId; isCompleted = $false }
    Assert-Test $g "STUDENT POST /api/lesson-progress -> 201" ($progCreate.Status -eq 201 -and $progCreate.Body.studentId -eq 4) "got $($progCreate.Status) $($progCreate.Raw)"
    $progId = $progCreate.Body.id
    $progUpd = Invoke-Api PUT "$LearningUrl/api/lesson-progress/$progId" $studentToken @{ isCompleted = $true }
    Assert-Test $g "STUDENT PUT /api/lesson-progress/{id} hoan thanh bai -> 200" ($progUpd.Status -eq 200 -and $progUpd.Body.isCompleted -eq $true) "got $($progUpd.Status)"
    $r = Invoke-Api DELETE "$LearningUrl/api/lesson-progress/$progId" $studentToken
    Assert-Test $g "STUDENT DELETE /api/lesson-progress/{id} -> 403" ($r.Status -eq 403) "got $($r.Status)"
    $progDel = Invoke-Api DELETE "$LearningUrl/api/lesson-progress/$progId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/lesson-progress/{id} -> 204" ($progDel.Status -eq 204) "got $($progDel.Status)"

    # Class Schedules validation + CRUD
    $r = Invoke-Api POST "$LearningUrl/api/class-schedules" $teacherToken @{
        classroomId = $clsId; sectionId = $secId; title = "Lich Sai Gio"
        scheduleDate = "2026-12-25"; startTime = "10:00:00"; endTime = "09:00:00"
    }
    Assert-Test $g "TEACHER POST /api/class-schedules startTime >= endTime -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $schCreate = Invoke-Api POST "$LearningUrl/api/class-schedules" $teacherToken @{
        classroomId = $clsId; sectionId = $secId; title = "Lich Hoc Test"
        scheduleDate = "2026-12-25"; startTime = "08:00:00"; endTime = "10:00:00"; status = "UPCOMING"
    }
    Assert-Test $g "TEACHER POST /api/class-schedules -> 201" ($schCreate.Status -eq 201) "got $($schCreate.Status) $($schCreate.Raw)"
    $schId = $schCreate.Body.id
    $schDel = Invoke-Api DELETE "$LearningUrl/api/class-schedules/$schId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/class-schedules/{id} -> 204" ($schDel.Status -eq 204) "got $($schDel.Status)"

    # Classroom Assignments validation + CRUD
    $r = Invoke-Api POST "$LearningUrl/api/classroom-assignments" $teacherToken @{
        classroomId = $clsId; sectionId = $secId; mockExamId = "10000000-0000-0000-0000-000000000001"
        title = "Bai Tap Loi"; maxAttempts = 0
    }
    Assert-Test $g "TEACHER POST /api/classroom-assignments maxAttempts=0 -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $asgCreate = Invoke-Api POST "$LearningUrl/api/classroom-assignments" $teacherToken @{
        classroomId = $clsId; sectionId = $secId; mockExamId = "10000000-0000-0000-0000-000000000001"
        title = "Bai Tap Test"; startTime = "2026-12-20T08:00:00"; deadline = "2026-12-25T23:59:00"; maxAttempts = 2
    }
    Assert-Test $g "TEACHER POST /api/classroom-assignments -> 201" ($asgCreate.Status -eq 201) "got $($asgCreate.Status) $($asgCreate.Raw)"
    $asgId = $asgCreate.Body.id
    $asgDel = Invoke-Api DELETE "$LearningUrl/api/classroom-assignments/$asgId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/classroom-assignments/{id} -> 204" ($asgDel.Status -eq 204) "got $($asgDel.Status)"

    # Don sach du lieu test learning_db
    $cleanLearn = (
        (Invoke-Api DELETE "$LearningUrl/api/lessons/$lesId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$LearningUrl/api/sections/$secId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$LearningUrl/api/classrooms/$clsId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$LearningUrl/api/subjects/$subId" $teacherToken).Status -eq 204
    )
    Assert-Test $g "Don sach du lieu test (lesson/section/classroom/subject) -> 204" $cleanLearn "cleanup failed"
}

# ============================================================
# 3. EXAM-SERVICE (8083)
# ============================================================
if ($Service -in @("all", "exam")) {
    $g = "exam-service"
    Write-Host "`n=== 3. Kiem thu exam-service ($ExamUrl) ===" -ForegroundColor Cyan

    $r = Invoke-Api GET "$ExamUrl/api/questions"
    Assert-Test $g "GET /api/questions khong co token -> 401" ($r.Status -eq 401) "got $($r.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/questions?subjectId=1" $studentToken
    Assert-Test $g "STUDENT GET /api/questions?subjectId=1 -> 200 (>=4 cau seed)" ($r.Status -eq 200 -and $r.Body.Count -ge 4) "got $($r.Status)"

    $r = Invoke-Api POST "$ExamUrl/api/questions" $studentToken @{ subjectId = 1; type = "SINGLE_CHOICE"; contentHtml = "<p>Hack</p>" }
    Assert-Test $g "STUDENT POST /api/questions -> 403" ($r.Status -eq 403) "got $($r.Status)"

    # Questions CRUD
    $qCreate = Invoke-Api POST "$ExamUrl/api/questions" $teacherToken @{
        subjectId = 1; sectionTag = "Test Tag"; type = "SINGLE_CHOICE"; difficulty = "EASY"
        contentHtml = "<p>Cau hoi test?</p>"
        optionsJson = '[{"key":"A","text":"Dung","correct":true},{"key":"B","text":"Sai","correct":false}]'
    }
    Assert-Test $g "TEACHER POST /api/questions (tu sinh UUID) -> 201" ($qCreate.Status -eq 201 -and $qCreate.Body.id) "got $($qCreate.Status) $($qCreate.Raw)"
    $qId = $qCreate.Body.id
    $qUpd = Invoke-Api PUT "$ExamUrl/api/questions/$qId" $teacherToken @{ difficulty = "HARD" }
    Assert-Test $g "TEACHER PUT /api/questions/{id} -> 200" ($qUpd.Status -eq 200 -and $qUpd.Body.difficulty -eq "HARD") "got $($qUpd.Status)"

    # Mock Exams validation + CRUD
    $r = Invoke-Api POST "$ExamUrl/api/mock-exams" $teacherToken @{
        title = "De Loi"; subjectId = 1; durationMinutes = 15; totalQuestions = 1; passScore = 15
    }
    Assert-Test $g "TEACHER POST /api/mock-exams passScore=15 -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $meCreate = Invoke-Api POST "$ExamUrl/api/mock-exams" $teacherToken @{
        title = "De Thi Test"; subjectId = 1; examType = "PRACTICE"; durationMinutes = 10
        totalQuestions = 1; passScore = 5.0; isPublic = $true; questionIds = "[`"$qId`"]"
    }
    Assert-Test $g "TEACHER POST /api/mock-exams -> 201" ($meCreate.Status -eq 201 -and $meCreate.Body.id) "got $($meCreate.Status) $($meCreate.Raw)"
    $meId = $meCreate.Body.id

    # Exam Schedules validation + CRUD
    $r = Invoke-Api POST "$ExamUrl/api/exam-schedules" $teacherToken @{
        mockExamId = $meId; subjectId = 1; title = "Lich Thi Sai Gio"
        startAt = "2026-12-25T10:00:00"; endAt = "2026-12-25T09:00:00"
    }
    Assert-Test $g "TEACHER POST /api/exam-schedules startAt >= endAt -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $esCreate = Invoke-Api POST "$ExamUrl/api/exam-schedules" $teacherToken @{
        mockExamId = $meId; classroomId = 1; subjectId = 1; title = "Lich Thi Test"
        startAt = "2026-12-25T08:00:00"; endAt = "2026-12-25T10:00:00"; lateEntryMinutes = 10; maxAttempts = 1; status = "SCHEDULED"
    }
    Assert-Test $g "TEACHER POST /api/exam-schedules -> 201" ($esCreate.Status -eq 201) "got $($esCreate.Status) $($esCreate.Raw)"
    $esId = $esCreate.Body.id

    # Exam Attempts, Sessions, Answers RBAC + luong thi day du
    $r = Invoke-Api GET "$ExamUrl/api/exam-attempts?studentId=5" $studentToken
    Assert-Test $g "STUDENT GET /api/exam-attempts?studentId=5 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/attempt-answers" $studentToken
    Assert-Test $g "STUDENT GET /api/attempt-answers thieu attemptId -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/attempt-answers?attemptId=2" $studentToken
    Assert-Test $g "STUDENT GET /api/attempt-answers?attemptId=2 (cua nguoi khac) -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/attempt-answers?attemptId=1" $studentToken
    Assert-Test $g "STUDENT GET /api/attempt-answers?attemptId=1 (cua minh) -> 200" ($r.Status -eq 200 -and $r.Body.Count -ge 2) "got $($r.Status)"

    $r = Invoke-Api POST "$ExamUrl/api/exam-attempts" $studentToken @{
        mockExamId = $meId; subjectId = 1; mode = "PRACTICE"; totalQuestions = 1; score = 11
    }
    Assert-Test $g "STUDENT POST /api/exam-attempts score=11 -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $attCreate = Invoke-Api POST "$ExamUrl/api/exam-attempts" $studentToken @{
        mockExamId = $meId; scheduleId = $esId; subjectId = 1; mode = "PRACTICE"; totalQuestions = 1; status = "IN_PROGRESS"
    }
    Assert-Test $g "STUDENT POST /api/exam-attempts -> 201" ($attCreate.Status -eq 201 -and $attCreate.Body.studentId -eq 4) "got $($attCreate.Status) $($attCreate.Raw)"
    $attId = $attCreate.Body.id

    $sesCreate = Invoke-Api POST "$ExamUrl/api/exam-sessions" $studentToken @{
        attemptId = $attId; endTime = "2026-12-25T10:00:00"; expiresAt = "2026-12-25T10:05:00"; answersJson = "{}"
    }
    Assert-Test $g "STUDENT POST /api/exam-sessions -> 201" ($sesCreate.Status -eq 201) "got $($sesCreate.Status) $($sesCreate.Raw)"

    $sesUpd = Invoke-Api PUT "$ExamUrl/api/exam-sessions/$attId" $studentToken @{ answersJson = "{`"$qId`":`"A`"}" }
    Assert-Test $g "STUDENT PUT /api/exam-sessions/{attemptId} -> 200" ($sesUpd.Status -eq 200) "got $($sesUpd.Status)"

    $ansCreate = Invoke-Api POST "$ExamUrl/api/attempt-answers" $studentToken @{
        attemptId = $attId; questionId = $qId; sectionTag = "Test Tag"; selectedOption = "A"; isCorrect = $true; isFlagged = $false
    }
    Assert-Test $g "STUDENT POST /api/attempt-answers -> 201" ($ansCreate.Status -eq 201) "got $($ansCreate.Status) $($ansCreate.Raw)"
    $ansId = $ansCreate.Body.id

    $attUpd = Invoke-Api PUT "$ExamUrl/api/exam-attempts/$attId" $studentToken @{
        status = "SUBMITTED"; score = 10.0; totalCorrect = 1; durationSeconds = 45
    }
    Assert-Test $g "STUDENT PUT /api/exam-attempts/{id} nop bai -> 200" ($attUpd.Status -eq 200 -and $attUpd.Body.status -eq "SUBMITTED") "got $($attUpd.Status)"

    $sesDel = Invoke-Api DELETE "$ExamUrl/api/exam-sessions/$attId" $studentToken
    Assert-Test $g "STUDENT DELETE /api/exam-sessions/{attemptId} -> 204" ($sesDel.Status -eq 204) "got $($sesDel.Status)"

    # Wrong Questions & Bookmarks
    $wqCreate = Invoke-Api POST "$ExamUrl/api/wrong-questions" $studentToken @{ subjectId = 1; questionId = $qId; sectionTag = "Test Tag" }
    Assert-Test $g "STUDENT POST /api/wrong-questions -> 201" ($wqCreate.Status -eq 201) "got $($wqCreate.Status) $($wqCreate.Raw)"
    $wqId = $wqCreate.Body.id
    $wqUpd = Invoke-Api PUT "$ExamUrl/api/wrong-questions/$wqId" $studentToken @{ wrongCount = 2; consecutiveCorrect = 1 }
    Assert-Test $g "STUDENT PUT /api/wrong-questions/{id} -> 200" ($wqUpd.Status -eq 200 -and $wqUpd.Body.wrongCount -eq 2) "got $($wqUpd.Status)"
    $wqDel = Invoke-Api DELETE "$ExamUrl/api/wrong-questions/$wqId" $studentToken
    Assert-Test $g "STUDENT DELETE /api/wrong-questions/{id} -> 204" ($wqDel.Status -eq 204) "got $($wqDel.Status)"

    $bmCreate = Invoke-Api POST "$ExamUrl/api/bookmarks" $studentToken @{ subjectId = 1; questionId = $qId; personalNote = "Ghi chu 1" }
    Assert-Test $g "STUDENT POST /api/bookmarks -> 201" ($bmCreate.Status -eq 201) "got $($bmCreate.Status) $($bmCreate.Raw)"
    $bmId = $bmCreate.Body.id
    $bmUpd = Invoke-Api PUT "$ExamUrl/api/bookmarks/$bmId" $studentToken @{ personalNote = "Ghi chu cap nhat" }
    Assert-Test $g "STUDENT PUT /api/bookmarks/{id} -> 200" ($bmUpd.Status -eq 200 -and $bmUpd.Body.personalNote -eq "Ghi chu cap nhat") "got $($bmUpd.Status)"
    $bmDel = Invoke-Api DELETE "$ExamUrl/api/bookmarks/$bmId" $studentToken
    Assert-Test $g "STUDENT DELETE /api/bookmarks/{id} -> 204" ($bmDel.Status -eq 204) "got $($bmDel.Status)"

    # Leaderboard, Topic Stats, Notifications
    $r = Invoke-Api POST "$ExamUrl/api/leaderboard" $teacherToken @{ mockExamId = $meId; studentId = 4; bestScore = 12 }
    Assert-Test $g "TEACHER POST /api/leaderboard bestScore=12 -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $lbCreate = Invoke-Api POST "$ExamUrl/api/leaderboard" $teacherToken @{ mockExamId = $meId; studentId = 4; bestScore = 9.5 }
    Assert-Test $g "TEACHER POST /api/leaderboard -> 201" ($lbCreate.Status -eq 201) "got $($lbCreate.Status) $($lbCreate.Raw)"
    $lbId = $lbCreate.Body.id
    $lbDel = Invoke-Api DELETE "$ExamUrl/api/leaderboard/$lbId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/leaderboard/{id} -> 204" ($lbDel.Status -eq 204) "got $($lbDel.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/topic-stats?studentId=5" $studentToken
    Assert-Test $g "STUDENT GET /api/topic-stats?studentId=5 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api POST "$ExamUrl/api/topic-stats" $teacherToken @{ studentId = 4; subjectId = 3; sectionTag = "BadStat"; totalAttempted = 2; totalCorrect = 5 }
    Assert-Test $g "TEACHER POST /api/topic-stats totalCorrect > totalAttempted -> 400" ($r.Status -eq 400) "got $($r.Status)"

    $tsCreate = Invoke-Api POST "$ExamUrl/api/topic-stats" $teacherToken @{ studentId = 4; subjectId = 3; sectionTag = "TestStat_$randSuffix"; totalAttempted = 5; totalCorrect = 4; accuracyRate = 80 }
    Assert-Test $g "TEACHER POST /api/topic-stats -> 201" ($tsCreate.Status -eq 201) "got $($tsCreate.Status) $($tsCreate.Raw)"
    $tsId = $tsCreate.Body.id
    $tsDel = Invoke-Api DELETE "$ExamUrl/api/topic-stats/$tsId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/topic-stats/{id} -> 204" ($tsDel.Status -eq 204) "got $($tsDel.Status)"

    $r = Invoke-Api GET "$ExamUrl/api/notifications?userId=5" $studentToken
    Assert-Test $g "STUDENT GET /api/notifications?userId=5 -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $r = Invoke-Api POST "$ExamUrl/api/notifications" $studentToken @{ userId = 4; title = "Hack"; message = "Khong duoc phep" }
    Assert-Test $g "STUDENT POST /api/notifications -> 403" ($r.Status -eq 403) "got $($r.Status)"

    $ntCreate = Invoke-Api POST "$ExamUrl/api/notifications" $teacherToken @{ userId = 4; title = "Thong bao Test"; message = "Xin chao"; type = "SYSTEM" }
    Assert-Test $g "TEACHER POST /api/notifications -> 201" ($ntCreate.Status -eq 201) "got $($ntCreate.Status) $($ntCreate.Raw)"
    $ntId = $ntCreate.Body.id
    $ntRead = Invoke-Api PATCH "$ExamUrl/api/notifications/$ntId/read" $studentToken
    Assert-Test $g "STUDENT PATCH /api/notifications/{id}/read -> 200 (isRead=true)" ($ntRead.Status -eq 200 -and $ntRead.Body.isRead -eq $true) "got $($ntRead.Status)"
    $ntDel = Invoke-Api DELETE "$ExamUrl/api/notifications/$ntId" $teacherToken
    Assert-Test $g "TEACHER DELETE /api/notifications/{id} -> 204" ($ntDel.Status -eq 204) "got $($ntDel.Status)"

    # Don sach du lieu test exam_db
    $cleanExam = (
        (Invoke-Api DELETE "$ExamUrl/api/attempt-answers/$ansId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$ExamUrl/api/exam-attempts/$attId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$ExamUrl/api/exam-schedules/$esId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$ExamUrl/api/mock-exams/$meId" $teacherToken).Status -eq 204 -and
        (Invoke-Api DELETE "$ExamUrl/api/questions/$qId" $teacherToken).Status -eq 204
    )
    Assert-Test $g "Don sach du lieu test exam_db -> 204" $cleanExam "cleanup failed"
}

# Don sach 3 refresh token tao luc login dau script
$allToks = (Invoke-Api GET "$AuthUrl/api/refresh-tokens" $adminToken).Body
foreach ($tokVal in @($adminRefresh, $teacherRefresh, $studentRefresh)) {
    $m = $allToks | Where-Object { $_.token -eq $tokVal } | Select-Object -First 1
    if ($m) { [void](Invoke-Api DELETE "$AuthUrl/api/refresh-tokens/$($m.id)" $adminToken) }
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "KET QUA KIEM THU: PASS = $script:passed | FAIL = $script:failed" -ForegroundColor $(if ($script:failed -eq 0) { "Green" } else { "Red" })
Write-Host "==================================================" -ForegroundColor Cyan
if ($script:failed -gt 0) {
    Write-Host "Danh sach case loi:" -ForegroundColor Red
    $script:failedList | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}
