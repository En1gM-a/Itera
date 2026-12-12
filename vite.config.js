export default {
  base: './',
  build: {
    assetsInlineLimit: 1000000,
    modulePreload: false,
    target: 'es2022',
    rolldownOptions: {
      output: { codeSplitting: false },
      onwarn(warning, warn) {
        if (
          warning.code === 'MODULE_LEVEL_DIRECTIVE' &&
          warning.message.includes('use client') &&
          warning.message.includes('motion/')
        )
          return
        warn(warning)
      },
    },
  },
  server: { host: '127.0.0.1' },
}
