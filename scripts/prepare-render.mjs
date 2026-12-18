import { execFileSync } from 'node:child_process';

// O serviço existente chama apenas npm run build, inclusive com cache antigo.
if (process.env.RENDER === 'true') {
  execFileSync('npm', ['ci', '--include=dev'], { stdio: 'inherit' });
}
