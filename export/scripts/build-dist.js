const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'public'), { recursive: true });

for (const file of ['server.js', 'README.md', '.env.example']) {
  fs.copyFileSync(path.join(root, file), path.join(dist, file));
}

fs.copyFileSync(
  path.join(root, 'public', 'index.html'),
  path.join(dist, 'public', 'index.html')
);

const sourcePackage = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8')
);

const distPackage = {
  name: sourcePackage.name,
  version: sourcePackage.version,
  description: sourcePackage.description,
  main: 'server.js',
  scripts: {
    start: 'node server.js'
  },
  engines: sourcePackage.engines,
  dependencies: sourcePackage.dependencies
};

fs.writeFileSync(
  path.join(dist, 'package.json'),
  `${JSON.stringify(distPackage, null, 2)}\n`
);

console.log(`Built dist package at ${dist}`);
