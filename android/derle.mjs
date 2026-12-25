// Uygulamayı Gradle ve dış kütüphane olmadan derler: aapt2 → javac → d8 → zipalign → apksigner
//   node android/derle.mjs            gerekenler: ANDROID_HOME ve JAVA_HOME (JDK 17+)
//   MASADECK_ANAHTAR=<dosya.jks> ve MASADECK_ANAHTAR_SIFRE verilirse onunla, verilmezse geçici deneme anahtarıyla imzalar
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const K = import.meta.dirname, C = path.join(K, 'cikti'), win = process.platform === 'win32', exe = win ? '.exe' : '';
const sdk = process.env.ANDROID_HOME, jdk = process.env.JAVA_HOME; if (!sdk || !jdk) { console.error('ANDROID_HOME ve JAVA_HOME gerekli'); process.exit(1); }
const son = d => fs.readdirSync(path.join(sdk, d)).filter(x => /\d/.test(x)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
const arac = path.join(sdk, 'build-tools', son('build-tools')), jar = path.join(sdk, 'platforms', 'android-36', 'android.jar'), java = path.join(jdk, 'bin', 'java' + exe);
const kos = (p, ...a) => execFileSync(p, a, { stdio: ['ignore', 'inherit', 'inherit'] }), kit = (ad, ana, ...a) => kos(java, '-cp', path.join(arac, 'lib', ad), ana, ...a);
const ara = (d, u) => fs.readdirSync(d, { recursive: true }).filter(f => f.endsWith(u)).map(f => path.join(d, f));
const surum = JSON.parse(fs.readFileSync(path.join(K, '..', 'package.json'), 'utf8')).version, [a, b, c] = surum.split('.').map(Number);
fs.rmSync(C, { recursive: true, force: true }); for (const d of ['sinif', 'dex']) fs.mkdirSync(path.join(C, d), { recursive: true }); const f = n => path.join(C, n);
kos(path.join(arac, 'aapt2' + exe), 'compile', '--dir', path.join(K, 'res'), '-o', f('res.zip'));
kos(path.join(arac, 'aapt2' + exe), 'link', '-o', f('ham.apk'), '-I', jar, '--manifest', path.join(K, 'AndroidManifest.xml'), '--min-sdk-version', '29', '--target-sdk-version', '36', '--version-code', String(a * 10000 + b * 100 + c), '--version-name', surum, f('res.zip'));
kos(path.join(jdk, 'bin', 'javac' + exe), '-encoding', 'UTF-8', '-Xlint:all,-deprecation,-options,-serial', '--release', '17', '-cp', jar, '-d', f('sinif'), ...ara(path.join(K, 'src'), '.java'));
kit('d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '29', '--lib', jar, '--output', f('dex'), ...ara(f('sinif'), '.class'));
// classes.dex pakete eklenir (JDK'nın jar aracı)
kos(path.join(jdk, 'bin', 'jar' + exe), '-uf', f('ham.apk'), '-C', f('dex'), 'classes.dex'); kos(path.join(arac, 'zipalign' + exe), '-f', '-p', '4', f('ham.apk'), f('hizali.apk'));
let ks = process.env.MASADECK_ANAHTAR, env = 'MASADECK_ANAHTAR_SIFRE'; if (!ks) { ks = f('deneme.jks'); process.env[env] = 'deneme'; kos(path.join(jdk, 'bin', 'keytool' + exe), '-genkeypair', '-keystore', ks, '-storepass:env', env, '-alias', 'masadeck', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=MasaDeck deneme'); }
const apk = f(`MasaDeck-${surum}.apk`); kit('apksigner.jar', 'com.android.apksigner.ApkSignerTool', 'sign', '--ks', ks, '--ks-pass', 'env:' + env, '--ks-key-alias', 'masadeck', '--out', apk, f('hizali.apk')); kit('apksigner.jar', 'com.android.apksigner.ApkSignerTool', 'verify', '--print-certs', apk);
for (const x of fs.readdirSync(C)) if (f(x) !== apk) fs.rmSync(f(x), { recursive: true, force: true }); console.log(`${apk} (${(fs.statSync(apk).size / 1024).toFixed(0)} KB)`);
