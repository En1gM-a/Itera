import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
if (readdirSync('dist/assets').filter((file) => file.endsWith('.js')).length !== 1)
  throw Error('Standalone export needs one JavaScript bundle')
const get = (path) => readFileSync('dist/' + path, 'utf8')
const html = get('index.html')
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) => '<script type="module">' + get(file).replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, file) => '<style>' + get(file) + '</style>',
  )
if (!html.includes('<style>') || !html.includes('<script type="module">'))
  throw Error('Missing inline bundle')
const licenses = [
  'react',
  'react-dom',
  'scheduler',
  '@fontsource-variable/archivo',
  '@fontsource-variable/jetbrains-mono',
  'motion',
  'motion-dom',
  'motion-utils',
  'framer-motion',
]
  .map(
    (name) =>
      name +
      '\n' +
      readFileSync('node_modules/' + name + '/LICENSE' + (name.includes('motion') ? '.md' : ''), 'utf8'),
  )
  .join('\n\n')
  .replaceAll('--', '- -')
writeFileSync('dist/index.html', html + '\n<!--\n' + licenses + '\n-->')
