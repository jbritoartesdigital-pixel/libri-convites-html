import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {
  buildDeletedInviteRedirects, deletedSlugsFromGitLog,
  legacySlugsFromRedirects, generateForRepository
} from '../scripts/generate-deleted-invite-redirects.mjs';

test('inclui somente excluidos e preserva qualquer slug reativado',()=>{
  const gitLog='tasio/index.html\nnoah/index.html\ntheo-lucca-5-anos/index.html\ntests/index.html\nx/y/index.html\n';
  const legacy='/tasio / 302\n/tasio/ / 302\n/tasio/* / 302\n/fazendinha-do-noah / 302\n';
  assert.deepEqual([...deletedSlugsFromGitLog(gitLog)].sort(),['noah','tasio','theo-lucca-5-anos']);
  assert.deepEqual([...legacySlugsFromRedirects(legacy)].sort(),['fazendinha-do-noah','tasio']);

  const result=buildDeletedInviteRedirects({
    gitLog,legacyRedirects:legacy,isActive:s=>s==='theo-lucca-5-anos'
  });
  assert.deepEqual(result.slugs,['fazendinha-do-noah','noah','tasio']);
  for(const slug of result.slugs) {
    assert.ok(result.content.includes('/'+slug+' / 302'));
    assert.ok(result.content.includes('/'+slug+'/ / 302'));
    assert.ok(result.content.includes('/'+slug+'/index.html / 302'));
  }
  assert.equal(result.content.includes('/theo-lucca-5-anos / 302'),false);
  assert.equal(result.content.includes('/*'),false);
});

test('ciclo real Git: exclusao e reutilizacao sao reconhecidas automaticamente',()=>{
  const root=mkdtempSync(join(tmpdir(),'libri-redirects-'));
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:'pipe'});
  const commit=msg=>{
    git('add','-A');
    git('-c','user.name=Libri Test','-c','user.email=test@example.com','commit','-m',msg);
  };
  try {
    git('init','-q');
    mkdirSync(join(root,'tasio'));
    writeFileSync(join(root,'tasio','index.html'),'old');
    mkdirSync(join(root,'novo-convite'));
    writeFileSync(join(root,'novo-convite','index.html'),'future');
    commit('create two invites');

    rmSync(join(root,'tasio'),{recursive:true});
    commit('remove tasio');
    const first=generateForRepository(root);
    assert.deepEqual(first.slugs,['tasio']);
    assert.match(readFileSync(join(root,'_redirects'),'utf8'),/\/tasio\/ \/ 302/);
    assert.doesNotMatch(first.content,/\/novo-convite \/ 302/);

    rmSync(join(root,'novo-convite'),{recursive:true});
    commit('remove future invite');
    const second=generateForRepository(root);
    assert.deepEqual(second.slugs,['novo-convite','tasio']);

    mkdirSync(join(root,'tasio'));
    writeFileSync(join(root,'tasio','index.html'),'new');
    commit('reuse tasio');
    const third=generateForRepository(root);
    assert.deepEqual(third.slugs,['novo-convite']);
    assert.doesNotMatch(third.content,/\/tasio\/? \/ 302/);
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
