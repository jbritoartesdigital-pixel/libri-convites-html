/**
 * LIBRI CONVITES | Redirecionamento automático de convites excluídos.
 * Executado no workspace do deploy manual, sem modificar o repositório.
 * A origem é a exclusão de index.html no histórico da branch publicada.
 */
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const VALID_SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$/;
const EXCLUDED = new Set([
  'painel-desempenho', 'imagens', 'editor', 'motor', 'teste-motor',
  'worker-desempenho', 'libri-desempenho', 'api', 'admin',
  'scripts', 'tests', 'central-comercial'
]);
const EXCLUDED_PREFIX = /^(?:modelo-|demo-|teste-)/i;
const MAX_STATIC_REDIRECTS = 2000;
const LEGACY_PATH = /^\/?([A-Za-z0-9][A-Za-z0-9_-]{0,119})(?:\/|\/index\.html|\/\*)?$/;

export function isInviteSlug(slug) {
  return VALID_SLUG.test(slug) && !EXCLUDED.has(slug.toLowerCase()) && !EXCLUDED_PREFIX.test(slug);
}

export function deletedSlugsFromGitLog(log) {
  const deleted = new Set();
  for (const line of log.split(/\r?\n/)) {
    const match = line.trim().match(/^([^/]+)\/index\.html$/);
    if (match && isInviteSlug(match[1])) deleted.add(match[1]);
  }
  return deleted;
}

export function legacySlugsFromRedirects(content) {
  const legacy = new Set();
  for (const line of content.split(/\r?\n/)) {
    const match = line.trim().match(/^(\S+)\s+\/\s+302$/);
    if (!match) continue;
    const slug = match[1].match(LEGACY_PATH)?.[1];
    if (slug && isInviteSlug(slug)) legacy.add(slug);
  }
  return legacy;
}

export function buildDeletedInviteRedirects({gitLog, legacyRedirects = '', isActive}) {
  const slugs = new Set([...deletedSlugsFromGitLog(gitLog), ...legacySlugsFromRedirects(legacyRedirects)]);
  const deleted = [...slugs].filter(slug => !isActive(slug)).sort((a,b)=>a.localeCompare(b,'en'));
  if (deleted.length === 0) {
    throw new Error('Nenhum convite excluido detectado. Verifique o historico Git antes de sobrescrever _redirects.');
  }
  if (deleted.length * 3 > MAX_STATIC_REDIRECTS) {
    throw new Error('Limite do Cloudflare Pages: ' + (deleted.length*3) +
      ' redirects, maximo ' + MAX_STATIC_REDIRECTS + '. Migrar para Bulk Redirects/Pages Function.');
  }
  const lines = [
    '# LIBRI CONVITES | Gerado automaticamente ao publicar',
    '# Fonte: exclusoes de index.html no historico do Git + redirects legados.',
    '# So pastas sem index.html no deploy atual recebem redirect.',
    '# Redirect 302 para a home. Nao editar ao excluir ou reativar convites.',
    '# Gerado por scripts/generate-deleted-invite-redirects.mjs',
    ''
  ];
  for (const slug of deleted) {
    lines.push('/' + slug + ' / 302');
    lines.push('/' + slug + '/ / 302');
    lines.push('/' + slug + '/index.html / 302');
  }
  return {content: lines.join('\n') + '\n', slugs: deleted};
}

export function generateForRepository(root = process.cwd()) {
  const workingDirectory = resolve(root);
  const shallow = execFileSync('git',['rev-parse','--is-shallow-repository'],
    {cwd:workingDirectory,encoding:'utf8'}).trim();
  if (shallow !== 'false') throw new Error('Historico Git incompleto. Usar checkout com fetch-depth: 0.');

  const log = execFileSync('git',[
    '-c','core.quotePath=false','log','HEAD','--diff-filter=D','--name-only','--format=',
    '--',':(glob)*/index.html'
  ],{cwd:workingDirectory,encoding:'utf8',maxBuffer:32*1024*1024});

  const output = join(workingDirectory,'_redirects');
  const legacyRedirects = existsSync(output)?readFileSync(output,'utf8'):'';
  const result = buildDeletedInviteRedirects({
    gitLog: log, legacyRedirects,
    isActive: slug => existsSync(join(workingDirectory,slug,'index.html'))
  });
  writeFileSync(output,result.content,'utf8');
  console.log('Libri: ' + result.slugs.length + ' convites excluidos; ' +
    (result.slugs.length*3) + ' redirects automaticos para a home.');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateForRepository();
}
