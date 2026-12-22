// Gera o projeto Android (TWA) do Pós-Crédito com @bubblewrap/core.
// Uso: node gerar.cjs <pasta-com-@bubblewrap/core-1.28.1> <pasta-destino> <url-local-do-dist>
// (o dist do site servido no computador, ex.: npx vite build && python3 -m http.server 8899 -d dist)
// Depois rode splash.cjs. Passo a passo em docs/ANDROID-PLAY.md.
const path = require('path'); const fs = require('fs');
const bw = require(path.join(process.argv[2], 'node_modules/@bubblewrap/core'));
const dest = process.argv[3]; const local = process.argv[4];
const PROD = 'https://poscredito.sublu.com.br';
const base = {
  packageId: 'br.com.sublu.poscredito',
  host: 'poscredito.sublu.com.br',
  name: 'Pós-Crédito',
  launcherName: 'Pós-Crédito',
  display: 'standalone',
  themeColor: '#0B0C10', themeColorDark: '#0B0C10',
  navigationColor: '#0B0C10', navigationColorDark: '#0B0C10',
  navigationDividerColor: '#0B0C10', navigationDividerColorDark: '#0B0C10',
  backgroundColor: '#0B0C10',
  enableNotifications: true,
  startUrl: '/',
  iconUrl: PROD + '/icon-512.png',
  maskableIconUrl: PROD + '/icon-maskable-512.png',
  monochromeIconUrl: PROD + '/badge-96.png',
  splashScreenFadeOutDuration: 300,
  signingKey: { path: './chave-de-envio.p12', alias: 'upload' },
  appVersionName: '1.0.0', appVersion: '1.0.0', appVersionCode: 1,
  shortcuts: [],
  generatorApp: 'bubblewrap-core-1.28.1',
  webManifestUrl: PROD + '/manifest.webmanifest',
  fallbackType: 'customtabs',
  features: {},
  alphaDependencies: { enabled: false },
  enableSiteSettingsShortcut: true,
  isChromeOSOnly: false, isMetaQuest: false,
  fullScopeUrl: PROD + '/',
  minSdkVersion: 24,
  orientation: 'default',
  fingerprints: [],
  additionalTrustedOrigins: [],
  retainedBundles: [],
  protocolHandlers: [], fileHandlers: [],
  launchHandlerClientMode: '',
  displayOverride: [],
  appVersionNameFull: undefined,
};
(async () => {
  // Para gerar, ícones e manifest vêm do build local (o mesmo que vai ao ar). O arquivo salvo aponta para o site.
  const gen = new bw.TwaManifest({ ...base, iconUrl: local + '/icon-512.png', maskableIconUrl: local + '/icon-maskable-512.png', monochromeIconUrl: local + '/badge-96.png', webManifestUrl: local + '/manifest.webmanifest' });
  const err = gen.validate(); if (err) throw new Error(err);
  fs.mkdirSync(dest, { recursive: true });
  await new bw.TwaGenerator().createTwaProject(dest, gen, new bw.ConsoleLog('gerar'));
  const keep = new bw.TwaManifest(base);
  await keep.saveToFile(path.join(dest, 'twa-manifest.json'));
  // O build.gradle guarda o endereço do manifest usado na geração: aponta para o site de verdade.
  const g = path.join(dest, 'app/build.gradle');
  fs.writeFileSync(g, fs.readFileSync(g, 'utf8').split(local + '/manifest.webmanifest').join(PROD + '/manifest.webmanifest'));
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
