import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { hashPassword } from '../worker/auth.ts';

function runWrangler(args: string[], input?: string): { status: number; stdout: string; stderr: string } {
  const localWrangler = path.join(process.cwd(), 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  if (fs.existsSync(localWrangler)) {
    const res = spawnSync(process.execPath, [localWrangler, ...args], {
      input,
      encoding: 'utf8',
      stdio: [input !== undefined ? 'pipe' : 'inherit', 'pipe', 'pipe'],
    });
    return { status: res.status ?? 1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
  }
  const res = spawnSync('npx', ['wrangler', ...args], {
    input,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: [input !== undefined ? 'pipe' : 'inherit', 'pipe', 'pipe'],
  });
  return { status: res.status ?? 1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
}

function askText(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function askPasswordMasked(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({ input: process.stdin, output: undefined });
      rl.once('line', (line) => {
        rl.close();
        resolve(line);
      });
      rl.once('close', () => resolve(''));
      return;
    }

    process.stdout.write(prompt);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          reject(new Error('Đã hủy nhập mật khẩu.'));
          return;
        }
        if (ch === '\u0008' || ch === '\u007f') {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }
        value += ch;
        process.stdout.write('*');
      }
    };
    stdin.on('data', onData);
  });
}

function escapeSql(value: string): string {
  return value.replace(/'/g, "''");
}

function ensureAuthSecret(remote: boolean): void {
  if (remote) {
    const list = runWrangler(['secret', 'list']);
    if (list.status !== 0) {
      throw new Error(`Không kiểm tra được Wrangler secrets: ${list.stderr.trim()}`);
    }
    if (list.stdout.includes('AUTH_SECRET')) {
      console.log('AUTH_SECRET đã tồn tại trên Cloudflare Worker.');
      return;
    }
    const secret = crypto.randomBytes(32).toString('hex');
    const put = runWrangler(['secret', 'put', 'AUTH_SECRET'], secret);
    if (put.status !== 0) {
      throw new Error(`Không thể cấu hình AUTH_SECRET trên Worker: ${put.stderr.trim()}`);
    }
    console.log('Đã tạo và cấu hình AUTH_SECRET bảo mật trên Cloudflare Worker.');
    return;
  }

  const devVarsPath = path.join(process.cwd(), '.dev.vars');
  const existing = fs.existsSync(devVarsPath) ? fs.readFileSync(devVarsPath, 'utf8') : '';
  if (/^AUTH_SECRET=.+/m.test(existing)) {
    console.log('AUTH_SECRET cục bộ đã có trong .dev.vars.');
    return;
  }
  const secret = crypto.randomBytes(32).toString('hex');
  const prefix = existing.length > 0 && !existing.endsWith('\n') ? '\n' : '';
  fs.writeFileSync(devVarsPath, `${existing}${prefix}AUTH_SECRET=${secret}\n`, { encoding: 'utf8', mode: 0o600 });
  console.log('Đã bổ sung AUTH_SECRET cục bộ vào .dev.vars (mode 0600).');
}

function checkUserExists(username: string, remote: boolean): boolean {
  const modeFlag = remote ? '--remote' : '--local';
  const sql = `SELECT id FROM users WHERE username = '${escapeSql(username)}' LIMIT 1;`;
  const res = runWrangler(['d1', 'execute', 'knowledgeverse-db', modeFlag, '--json', '--command', sql]);
  if (res.status !== 0) {
    throw new Error(`Không truy vấn được D1 (${modeFlag}): ${res.stderr.trim()}`);
  }
  const parsed = JSON.parse(res.stdout) as Array<{ results?: Array<{ id?: string }> }>;
  return Boolean(parsed[0]?.results?.length);
}

async function main() {
  const remote = !process.argv.includes('--local');
  const targetLabel = remote ? 'production (--remote)' : 'local (--local)';
  console.log(`KnowledgeVerse Account Setup (${targetLabel})`);

  const username = (await askText('Username (3-48 ký tự [a-zA-Z0-9_.-]): ')).trim();
  if (!/^[a-zA-Z0-9_.-]{3,48}$/.test(username)) {
    throw new Error('Username không hợp lệ (cần 3-48 ký tự chữ, số, _, ., -).');
  }

  const displayName = (await askText('Tên hiển thị: ')).trim() || username;
  const password = await askPasswordMasked('Mật khẩu (>= 8 ký tự): ');
  if (password.length < 8) {
    throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
  }
  const confirmPassword = await askPasswordMasked('Xác nhận mật khẩu: ');
  if (password !== confirmPassword) {
    throw new Error('Mật khẩu xác nhận không khớp.');
  }

  ensureAuthSecret(remote);

  if (checkUserExists(username, remote)) {
    throw new Error(`Tài khoản "${username}" đã tồn tại trên D1 (${targetLabel}). Từ chối ghi đè hoặc xóa dữ liệu.`);
  }

  const { hashHex, saltHex } = await hashPassword(password);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const sql = `INSERT INTO users (id, username, password_hash, password_salt, display_name, created_at, updated_at) VALUES ('${id}', '${escapeSql(username)}', '${hashHex}', '${saltHex}', '${escapeSql(displayName)}', '${now}', '${now}');\n`;

  const tmpFile = path.join(os.tmpdir(), `kv-setup-${process.pid}-${Date.now()}.sql`);
  fs.writeFileSync(tmpFile, sql, { encoding: 'utf8', mode: 0o600 });
  try {
    const modeFlag = remote ? '--remote' : '--local';
    const execRes = runWrangler(['d1', 'execute', 'knowledgeverse-db', modeFlag, '--file', tmpFile]);
    if (execRes.status !== 0) {
      throw new Error(`Lỗi tạo tài khoản trên D1 (${modeFlag}): ${execRes.stderr.trim()}`);
    }
    console.log(`Đã tạo tài khoản "${username}" (${displayName}) thành công trên ${targetLabel}.`);
  } finally {
    if (fs.existsSync(tmpFile)) {
      fs.unlinkSync(tmpFile);
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
