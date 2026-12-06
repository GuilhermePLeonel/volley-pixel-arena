import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`O comando ${command} falhou.`);
  return result.stdout?.trim();
}

try {
  if (run('git', ['branch', '--show-current'], true) !== 'main') {
    throw new Error('Entre na branch main antes de publicar.');
  }
  if (run('git', ['status', '--porcelain'], true)) {
    throw new Error('Revise as alterações e faça o commit antes de publicar. Consulte o README.');
  }
  run('git', ['fetch', 'origin']);
  if (run('git', ['rev-list', '--count', 'HEAD..origin/main'], true) !== '0') {
    throw new Error('Há alterações novas no GitHub. Execute npm run sync e revise antes de publicar.');
  }
  if (!process.env.npm_execpath) {
    throw new Error('Execute este script com npm run publicar.');
  }
  run(process.execPath, [process.env.npm_execpath, 'run', 'check']);
  run('git', ['push', 'origin', 'HEAD:main']);
  console.log('\nEnvio concluído. O GitHub Actions publica o site após validar esta versão.');
  console.log('Acompanhe: https://github.com/GuilhermePLeonel/volley-pixel-arena/actions');
  console.log('Site: https://guilhermepleonel.github.io/volley-pixel-arena/');
} catch (error) {
  console.error(`\nPublicação interrompida: ${error.message}`);
  process.exitCode = 1;
}
