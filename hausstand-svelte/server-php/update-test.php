<?php
// Pure Q52 regression tests: never perform external downloads or overwrite a program.
require __DIR__ . '/backend.php';
function check($condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function fixture(string $tag, string $date, array $overrides = []): array {
    return array_replace(['tag_name'=>$tag,'published_at'=>$date,'draft'=>false,'prerelease'=>false,
        'body'=>"<script>unsafe markup</script>",'assets'=>[['name'=>'hausstand.php','state'=>'uploaded','id'=>1,'digest'=>'sha256:' . str_repeat('a',64)]]],$overrides);
}
$releases = [];
for ($i=1; $i<=7; $i++) $releases[] = fixture('php-'.$i, '2026-11-0'.$i.'T00:00:00Z');
$releases[] = fixture('draft','2026-11-28T00:00:00Z',['draft'=>true]);
$releases[] = fixture('pre','2026-11-28T00:00:00Z',['prerelease'=>true]);
$releases[] = fixture('no-php','2026-11-28T00:00:00Z',['assets'=>[]]);
$result = updateReleaseList(array_reverse($releases));
check(array_column($result,'tag')===['php-7','php-6','php-5','php-4','php-3'],'five newest eligible releases');
check($result[0]['notes']==='<script>unsafe markup</script>','full raw release notes; UI must escape them');
check(updateSelectRelease($result,'php-4')['tag']==='php-4','explicit older target');
check(updateSelectRelease($result,'php-2')===null,'older unlisted target refused');
$release = $result[0];
$code = "<?php\n// Hausstandsliste\n" . "define('HAUSSTAND_RELEASE_TAG', 'php-7');\n"
    . "define('HAUSSTAND_UPDATE_CONTRACT', '" . HAUSSTAND_UPDATE_CONTRACT . "');\n" . str_repeat(' ',10000);
$release['digest']='sha256:'.hash('sha256',$code);
check(updateArtifactProblem($code,$release)===null,'valid pinned artifact');
check(updateArtifactProblem($code.'x',$release)==='integrity','wrong digest');
$old=str_replace(HAUSSTAND_UPDATE_CONTRACT,'unsupported',$code);
$release['digest']='sha256:'.hash('sha256',$old);
check(updateArtifactProblem($old,$release)==='incompatible','incompatible old release blocked');
// Unified releases must remain compatible with existing PHP installations.
// The HTML asset may appear before the PHP asset and must never be selected.
$tag = 'v2026.12.11-example-1';
$unifiedCode = str_replace("define('HAUSSTAND_RELEASE_TAG', 'php-7');", "define('HAUSSTAND_RELEASE_TAG', '" . $tag . "');", $code);
$unified = fixture($tag, '2026-12-11T00:00:00Z', ['assets'=>[
    ['name'=>'hausstand-standalone.html','state'=>'uploaded','id'=>20,'digest'=>'sha256:' . str_repeat('b',64)],
    ['name'=>'hausstand.php','state'=>'uploaded','id'=>21,'digest'=>'sha256:' . hash('sha256',$unifiedCode)]
]]);
$eligible = updateReleaseList([$unified, ...$releases]);
check($eligible[0]['tag']===$tag && $eligible[0]['assetId']===21,'unified release selects only PHP asset');
check(updateArtifactProblem($unifiedCode,$eligible[0])===null,'unified PHP artifact passes existing compatibility contract');
check(updateSelectRelease($eligible,'php-7')!==null,'legacy PHP release remains selectable');
$htmlOnly = $unified;
$htmlOnly['assets'] = [$unified['assets'][0]];
check(updateReleaseList([$htmlOnly])===[],'HTML-only release is not a PHP update');
echo "Q52 release selection and artifact validation passed\n";

 // S05: deterministic time and isolated private directory, no external network.
$rateRoot = sys_get_temp_dir() . '/hausstand-admin-rate-' . bin2hex(random_bytes(8));
check(mkdir($rateRoot, 0700), 'private throttle test directory');
try {
    $attempt = static fn($peer,$provided,$time=600) => adminAttempt($rateRoot,$peer,'test-admin-secret',$provided,$time);
    check($attempt('192.0.2.1','')['status']===403,'missing credential is rejected without counting');
    for ($i=0;$i<5;$i++) check($attempt('192.0.2.1','wrong')['status']===403,'failed attempt recorded');
    check($attempt('192.0.2.1','test-admin-secret',601)===['status'=>429,'retryAfter'=>299],'valid key also waits after limit');
    check($attempt('192.0.2.2','test-admin-secret')['status']===200,'other peer unaffected by per-peer limit');
    check($attempt('192.0.2.1','test-admin-secret',900)['status']===200,'window expires');
    for ($i=0;$i<60;$i++) check($attempt('peer-'.$i,'wrong',900)['status']===403,'distributed attempt recorded');
    check($attempt('another-peer','test-admin-secret',901)['status']===429,'installation-wide cap');
    $raw = file_get_contents($rateRoot . '/.admin-attempts.json');
    check(!str_contains($raw,'test-admin-secret') && !str_contains($raw,'wrong') && !str_contains($raw,'peer-'),'no raw secret or peer in storage');
    check($attempt('another-peer','test-admin-secret',1200)['status']===200,'installation cap expires');
    file_put_contents($rateRoot . '/.admin-attempts.json','invalid');
    check($attempt('another-peer','test-admin-secret',1200)['status']===503,'corrupt protection fails closed');
} finally {
    foreach (glob($rateRoot . '/.*') ?: [] as $entry) if (is_file($entry)) unlink($entry);
    rmdir($rateRoot);
}
echo "S05 administration rate limit passed\n";
