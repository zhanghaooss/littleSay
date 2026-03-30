import { buildApp } from './app'
import { config } from './config/index'

async function main() {
  const app = await buildApp()

  try {
    const address = await app.listen({
      port: config.port,
      host: '0.0.0.0',
    })
    app.log.info(`LittleSay backend listening at ${address}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

main()
