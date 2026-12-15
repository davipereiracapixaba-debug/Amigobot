NICK_DONO="original2010"
NICK_BOT="AmigoBot"
SENHA="153462"

pkg update -y
pkg install nodejs -y
mkdir -p ~/amigo-bot && cd ~/amigo-bot
npm init -y > /dev/null
npm install mineflayer mineflayer-pathfinder

cat > config.json <<EOF
{
  "host": "redegamesmp.aternos.me",
  "port": 56914,
  "version": "1.21.11",
  "username": "amigobot",
  "auth": "online",
  "password": "153462",
  "owner": "original2010",
  "prefix": "!",
  "reconnectDelay": 10000
}
EOF

cat > bot.js <<'EOF'
const mineflayer = require('mineflayer')
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')
const CONFIG = require('./config.json')

let bot
let followTimer = null
let attackTimer = null

function startBot () {
  bot = mineflayer.createBot({
    host: CONFIG.redegamesmp.aternos.me,
    port: CONFIG.56914,
    username: CONFIG.amigobot,
    auth: CONFIG.153462,
    version: CONFIG.1.21.11 || undefined
  })

  bot.loadPlugin(pathfinder)

  bot.once('spawn', () => {
    const moves = new Movements(bot)
    moves.canDig = true
    bot.pathfinder.setMovements(moves)
    console.log('[BOT] Entrou como ' + bot.username)
    say('Cheguei! Digite !ajuda para ver os comandos.')
  })

  let registered = false
  bot.on('messagestr', (msg) => {
    const m = msg.toLowerCase()
    if (m.includes('/register') || m.includes('/registrar')) {
      if (!registered) {
        registered = true
        bot.chat('/register ' + CONFIG.password + ' ' + CONFIG.password)
        console.log('[BOT] /register enviado')
      }
    } else if (m.includes('/login') || m.includes('/logar')) {
      bot.chat('/login ' + CONFIG.password)
      console.log('[BOT] /login enviado')
    }
  })

  bot.on('chat', (u, m) => handle(u, m))
  bot.on('whisper', (u, m) => handle(u, m))

  bot.on('kicked', (r) => console.log('[BOT] Kickado:', r))
  bot.on('error', (e) => console.log('[BOT] Erro:', e.message))
  bot.on('end', () => {
    stopAll()
    console.log('[BOT] Desconectado. Reconectando...')
    setTimeout(startBot, CONFIG.reconnectDelay)
  })

  bot.on('health', async () => {
    if (bot.food < 14) {
      const food = bot.inventory.items().find(i => bot.registry.foods[i.type])
      if (food) {
        try { await bot.equip(food, 'hand'); await bot.consume() } catch (e) {}
      }
    }
  })
}

function say (t) { try { bot.chat(t) } catch (e) {} }

function stopAll () {
  if (followTimer) { clearInterval(followTimer); followTimer = null }
  if (attackTimer) { clearInterval(attackTimer); attackTimer = null }
  try { bot.pathfinder.setGoal(null) } catch (e) {}
  try { bot.clearControlStates() } catch (e) {}
}

function handle (username, message) {
  if (username === bot.username) return
  if (username !== CONFIG.owner) return
  if (!message.startsWith(CONFIG.prefix)) return

  const args = message.slice(CONFIG.prefix.length).trim().split(/\s+/)
  const cmd = args.shift().toLowerCase()
  const player = bot.players[username] && bot.players[username].entity

  switch (cmd) {
    case 'ajuda':
      say('Comandos: seguir, parar, vem, ir x y z, atacar [nick], pular, agachar, falar txt, cmd /comando, inv, largar item, equipar item, dormir, acordar, pos, sair')
      break

    case 'seguir':
      stopAll()
      if (!player) return say('Nao consigo te ver.')
      followTimer = setInterval(() => {
        const p = bot.players[username] && bot.players[username].entity
        if (p) bot.pathfinder.setGoal(new goals.GoalFollow(p, 2), true)
      }, 1000)
      say('Te seguindo!')
      break

    case 'parar':
      stopAll()
      say('Parei.')
      break

    case 'vem':
      stopAll()
      if (!player) return say('Nao consigo te ver.')
      bot.pathfinder.setGoal(new
