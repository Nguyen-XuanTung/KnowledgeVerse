import crypto from 'node:crypto';
import readline from 'node:readline';
import { hashPassword } from '../worker/auth.ts';

function ask(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('KnowledgeVerse Account SQL Generator (local terminal only; passwords are never logged)');
    const username = (await ask(rl, 'Username (3-48 chars, alphanumeric/_.-): ')).trim();
    const displayName = (await ask(rl, 'Display name: ')).trim() || username;
    const password = await ask(rl, 'Password (>= 8 chars): ');
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    const { hashHex, saltHex } = await hashPassword(password);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const sql = `INSERT INTO users (id, username, password_hash, password_salt, display_name, created_at, updated_at) VALUES ('${id}', '${username.replace(/'/g, "''")}', '${hashHex}', '${saltHex}', '${displayName.replace(/'/g, "''")}', '${now}', '${now}');`;
    console.log('\nExecute the following statement via wrangler d1 execute (do not commit output):\n');
    console.log(sql);
  } finally {
    rl.close();
  }
}

main();
