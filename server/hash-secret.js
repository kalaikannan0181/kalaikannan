import crypto from 'node:crypto'

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Run this command in an interactive terminal so the passphrase is not echoed.')
  process.exit(1)
}

let passphrase = ''
process.stdout.write('Enter a strong private passphrase: ')
process.stdin.setRawMode(true)
process.stdin.resume()

process.stdin.on('data', (input) => {
  for (const character of input.toString('utf8')) {
    if (character === '\u0003') {
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdout.write('\nCancelled.\n')
      process.exit(1)
    }

    if (character === '\r' || character === '\n') {
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdout.write('\n')

      if (passphrase.length < 16) {
        console.error('Use a passphrase with at least 16 characters.')
        process.exit(1)
      }

      const iterations = 310000
      const salt = crypto.randomBytes(16).toString('hex')
      const hash = crypto.pbkdf2Sync(passphrase, salt, iterations, 64, 'sha512').toString('hex')
      passphrase = ''
      console.log(`PORTFOLIO_EDIT_PASSWORD_HASH=pbkdf2-sha512$${iterations}$${salt}$${hash}`)
      process.exit(0)
    }

    if (character === '\u007f' || character === '\b') {
      passphrase = passphrase.slice(0, -1)
      continue
    }

    if (character >= ' ') {
      passphrase += character
    }
  }
})
