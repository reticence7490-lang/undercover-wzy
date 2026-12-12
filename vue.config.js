const { defineConfig } = require('@vue/cli-service')

// GitHub Pages 是子路径部署（/undercover-wzy/），用 PUBLIC_PATH 覆盖即可
module.exports = defineConfig({
  transpileDependencies: true,
  publicPath: process.env.PUBLIC_PATH || '/',
  outputDir: 'dist',
  pages: {
    index: {
      entry: 'src/main.js',
      title: '谁是卧底'
    }
  }
})
