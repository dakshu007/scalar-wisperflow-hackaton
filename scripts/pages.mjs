import { copyFile, mkdir, writeFile } from 'node:fs/promises'

// Serve direct links to the demo screens with a successful HTTP status on Pages.
const routes = ['app', 'app/household', 'app/tasks', 'app/studio', 'app/helpers', 'app/hisaab', 'stage',
  ...['sunita', 'ramesh', 'raju', 'lakshmi', 'manoj'].map(id => 'h/' + id)]
for (const route of routes) {
  await mkdir('dist/' + route, { recursive: true })
  await copyFile('dist/index.html', 'dist/' + route + '/index.html')
}
await copyFile('dist/index.html', 'dist/404.html')
await writeFile('dist/.nojekyll', '')
