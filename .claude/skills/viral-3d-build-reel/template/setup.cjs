// node setup.cjs   Installs what is missing and says what to fix. Safe to run again.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), win = process.platform === 'win32';
const run = (c, a, o = {}) => spawnSync(c, a, { cwd: __dirname, encoding: 'utf8', shell: win, ...o }), ok = (c, a) => run(c, a).status === 0;
const bad = [], say = (n, good, fix) => { console.log((good ? 'ok       ' : 'MISSING  ') + n); if (!good) bad.push(n + ': ' + fix); };
say('Node 18+', +process.versions.node.split('.')[0] >= 18, 'install Node.js from nodejs.org');
if (!fs.existsSync(path.join(__dirname, 'node_modules/three'))) run('npm', ['install', '--no-audit', '--no-fund'], { stdio: 'inherit' });
say('three.js', fs.existsSync(path.join(__dirname, 'node_modules/three')), 'run npm install here');
const has = () => { try { return fs.existsSync(process.env.CHROME_PATH || require('playwright').chromium.executablePath()); } catch { return false; } };
const lib = () => { try { require.resolve('playwright'); return true; } catch { return false; } };
if (!lib()) run('npm', ['install', '--no-save', '--no-audit', '--no-fund', 'playwright'], { stdio: 'inherit' });
if (lib() && !has()) run('npx', ['playwright', 'install', 'chromium'], { stdio: 'inherit' });
say('Playwright', lib(), 'run npm install --no-save playwright'); say('Chromium browser', has(), 'run npx playwright install chromium, or set CHROME_PATH to an installed Chrome');
say('ffmpeg', ok('ffmpeg', ['-version']), 'install ffmpeg (Linux: apt-get install -y ffmpeg, Mac: brew install ffmpeg, Windows: winget install ffmpeg)');
const py = ['python3', 'python'].find(p => ok(p, ['--version']));
say('Python 3', !!py, 'install Python from python.org');
if (py) for (const m of ['numpy', 'pocketsphinx']) {
  const there = () => ok(py, ['-c', win ? `"import ${m}"` : `import ${m}`]);
  if (!there() && !ok(py, ['-m', 'pip', 'install', '-q', m])) ok(py, ['-m', 'pip', 'install', '-q', '--break-system-packages', m]);
  say('Python ' + m, there(), `run ${py} -m pip install ${m}`);
}
console.log(bad.length ? '\nTo fix:\n- ' + bad.join('\n- ') : '\nReady. Test it: node render.cjs still 0,9.9 540 540'); process.exit(bad.length ? 1 : 0);
