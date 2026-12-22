// Publica a versão web da EJC Print na Vercel.
//
// Uso (na pasta principal do projeto):  npm run deploy:web
//
// 1. Gera o site estático em dist/ com o endereço da API de produção (Render).
// 2. Cria dist/vercel.json para as rotas da app não darem 404 ao recarregar.
// 3. Publica só a pasta dist/ na Vercel (o backend continua na Render).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const API_PRODUCAO = 'https://ejcprint-1.onrender.com/api';

function executar(comando, argumentos, ambiente = {}) {
  const linha = [comando, ...argumentos].join(' ');
  console.log(`\n> ${linha}\n`);
  const resultado = spawnSync(linha, {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...ambiente },
  });
  if (resultado.status !== 0) {
    console.error(`\nO comando falhou: ${comando} ${argumentos.join(' ')}`);
    process.exit(resultado.status ?? 1);
  }
}

// Variáveis já definidas no processo têm prioridade sobre .env/.env.local,
// por isso o site publicado aponta sempre para a Render, mesmo que o .env.local
// esteja a apontar para o backend local.
const apiUrl = process.env.EXPO_PUBLIC_API_URL_PRODUCAO || API_PRODUCAO;
console.log(`A gerar o site web com a API: ${apiUrl}`);
executar('npx', ['expo', 'export', '-p', 'web', '--output-dir', 'dist'], {
  EXPO_PUBLIC_API_URL: apiUrl,
});

// Google Search Console: prova que o site é nosso. O Expo regenera dist/index.html a
// cada publicação, por isso reinserimos a meta tag aqui. Não remover: o Google exige
// que ela continue no site mesmo depois de verificado.
const metaGoogle =
  '<meta name="google-site-verification" content="90Vs7w5_qHny-_qOUvtR800MdicFVQbLNZyyAHzSPuk" />';

// Open Graph / Twitter: preview (logótipo, título e descrição) quando o link é
// partilhado no WhatsApp, Facebook, etc. O Expo regenera o index.html a cada
// publicação, por isso reinserimos aqui. A imagem /og-image.png vem da pasta public/.
const siteUrl = 'https://ejcprint-mz.vercel.app';
const ogTitle = 'EJCPrint | Impressão, Cópias, Encadernação e Digitalização';
const ogDescricao =
  'A EJCPrint oferece impressão, cópias, encadernação e digitalização. Faça o seu pedido online e acompanhe o estado do serviço.';
const metaOpenGraph = [
  `<meta property="og:type" content="website" />`,
  `<meta property="og:site_name" content="EJCPrint" />`,
  `<meta property="og:locale" content="pt_PT" />`,
  `<meta property="og:url" content="${siteUrl}/" />`,
  `<meta property="og:title" content="${ogTitle}" />`,
  `<meta property="og:description" content="${ogDescricao}" />`,
  `<meta property="og:image" content="${siteUrl}/og-image.png" />`,
  `<meta property="og:image:width" content="1200" />`,
  `<meta property="og:image:height" content="630" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  `<meta name="twitter:title" content="${ogTitle}" />`,
  `<meta name="twitter:description" content="${ogDescricao}" />`,
  `<meta name="twitter:image" content="${siteUrl}/og-image.png" />`,
  `<link rel="canonical" href="${siteUrl}/" />`,
].join('');

// Ícone do site (favicon) para os motores de pesquisa e o separador do navegador.
// Sem estas etiquetas, o Bing/Google mostram o ícone genérico do domínio (vercel.app)
// em vez do logótipo da EJCPrint. Os ficheiros vêm da pasta public/.
const metaIcones = [
  `<link rel="icon" href="/favicon.ico" sizes="48x48" />`,
  `<link rel="icon" type="image/png" href="/icon.png" sizes="512x512" />`,
  `<link rel="apple-touch-icon" href="/icon.png" />`,
].join('');
const caminhoIndex = join('dist', 'index.html');
if (existsSync(caminhoIndex)) {
  let html = readFileSync(caminhoIndex, 'utf8');
  let htmlAtualizado = false;
  if (!html.includes('google-site-verification')) {
    html = html.replace('</head>', `${metaGoogle}</head>`);
    htmlAtualizado = true;
  }
  if (!html.includes('property="og:title"')) {
    html = html.replace('</head>', `${metaOpenGraph}</head>`);
    htmlAtualizado = true;
  }
  if (!html.includes('rel="apple-touch-icon"')) {
    html = html.replace('</head>', `${metaIcones}</head>`);
    htmlAtualizado = true;
  }

  const rootVazio = '<div id="root"></div>';
  const fallbackSeo =
    '<div id="root"><main id="seo-fallback">' +
    '<h1>Serviços de impressão, cópias e digitalização</h1>' +
    '<p>A EJCPrint oferece impressão, cópias, encadernação e digitalização. Faça o seu pedido online e acompanhe o estado do serviço.</p>' +
    '</main></div>';
  if (!html.includes('id="seo-fallback"')) {
    if (!html.includes(rootVazio)) {
      throw new Error('Não foi possível encontrar o elemento raiz para adicionar o conteúdo SEO.');
    }
    html = html.replace(rootVazio, fallbackSeo);
    html = html.replace(
      '</style>',
      '#seo-fallback { box-sizing: border-box; width: 100%; min-height: 100%; display: flex; flex-direction: column; justify-content: center; padding: 24px; background: #F5F7FA; color: #102A43; font-family: system-ui, sans-serif; } #seo-fallback h1 { max-width: 48rem; margin: 0 0 12px; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.15; } #seo-fallback p { max-width: 42rem; margin: 0; color: #486581; font-size: 1.125rem; line-height: 1.6; }</style>',
    );
    htmlAtualizado = true;
  }

  if (htmlAtualizado) {
    writeFileSync(caminhoIndex, html);
    console.log('\nMetadados e conteúdo SEO inicial preparados em dist/index.html.');
  }
}

// A Vercel nunca envia pastas chamadas "node_modules", mas o Expo coloca ícones e o
// motor da base de dados (wa-sqlite.wasm) em dist/assets/node_modules/. Sem isto o
// site fica preso em "A preparar a base de dados...". Mudamos o nome da pasta e
// atualizamos os caminhos no código gerado.
function ficheirosDe(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? ficheirosDe(caminho) : [caminho];
  });
}
const pastaModulos = join('dist', 'assets', 'node_modules');
if (existsSync(pastaModulos)) {
  renameSync(pastaModulos, join('dist', 'assets', 'vendor'));
  for (const ficheiro of ficheirosDe('dist').filter((f) => /\.(js|html|json|css)$/.test(f))) {
    const conteudo = readFileSync(ficheiro, 'utf8');
    if (conteudo.includes('/assets/node_modules/')) {
      writeFileSync(ficheiro, conteudo.split('/assets/node_modules/').join('/assets/vendor/'));
    }
  }
  console.log('\nRecursos movidos para dist/assets/vendor (a Vercel ignora pastas node_modules).');
}

// Garante que o site gerado usa mesmo a API de produção (a cache do Metro podia
// ter guardado outro endereço, por exemplo o do backend local).
const pastaJs = join('dist', '_expo', 'static', 'js', 'web');
const usaApiProducao = readdirSync(pastaJs)
  .filter((nome) => nome.endsWith('.js'))
  .some((nome) => readFileSync(join(pastaJs, nome), 'utf8').includes(apiUrl));
if (!usaApiProducao) {
  console.error(
    `\nO site gerado não está a usar ${apiUrl}.\n` +
    'Feche o servidor do Expo (Ctrl + C no terminal do "npx expo start") e corra:\n' +
    '  npx expo export -p web --output-dir dist --clear\n' +
    'e depois de novo: npm run deploy:web',
  );
  process.exit(1);
}
console.log(`\nConfirmado: o site usa ${apiUrl}`);

writeFileSync(
  join('dist', 'vercel.json'),
  JSON.stringify({
    rewrites: [{ source: '/(.*)', destination: '/index.html' }],
    headers: [
      {
        source: '/(.*)',
        headers: [
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ],
  }, null, 2),
);
console.log('\nCriado dist/vercel.json');

// Ligação fixa ao projeto "dist" da Vercel (equipa chiba-service). O export do Expo
// apaga a pasta dist/, por isso recriamos a ligação a cada publicação: assim a Vercel
// não volta a fazer perguntas nem a criar projetos novos.
mkdirSync(join('dist', '.vercel'), { recursive: true });
writeFileSync(
  join('dist', '.vercel', 'project.json'),
  JSON.stringify({
    projectId: 'prj_0Lf8DET874ONkK0LJZzPTARfrBsO',
    orgId: 'team_V86fn3cBr4rAD4nDMamdauvx',
    projectName: 'dist',
  }),
);
// Nunca publicar ficheiros de ambiente (podem conter tokens).
for (const nome of readdirSync('dist')) {
  if (nome.startsWith('.env')) rmSync(join('dist', nome), { force: true });
}

executar('npx', ['vercel', 'deploy', 'dist', '--prod', '--yes']);
console.log('\nPublicação concluída.');
