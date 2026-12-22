// Builds every architecture template in both languages, runs it and places an order.
import { spawn, execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { architecture } from '../shared/builders/architecture.js';

const NAMES = ['Shop', 'BookStore'];
const PORTS = { orders: 5391, billing: 5392 };
const EXPECTED = { layered: 'Order 1: 100', 'clean-architecture': 'Order 1: 100', 'vertical-slice': 'Order 1: 100', 'modular-monolith': 'Invoice for order 1: 100' };

async function order() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`http://localhost:${PORTS.orders}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"total":100}' });
      if (response.ok) return await response.text();
    } catch { /* not listening yet */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('the services never answered');
}

async function placeOverNetwork(commands, expected) {
  const env = service => ({ ...process.env, PORT: String(PORTS[service]), ASPNETCORE_URLS: `http://localhost:${PORTS[service]}`, BILLING_URL: `http://localhost:${PORTS.billing}` });
  const processes = Object.entries(commands).map(([service, [command, args, cwd]]) => spawn(command, args, { cwd, env: env(service), stdio: 'ignore' }));
  try {
    const answer = await order();
    if (!answer.includes(expected)) throw new Error(`unexpected answer: ${answer}`);
  } finally {
    for (const p of processes) {
      p.kill();
      await new Promise(resolve => p.exitCode === null && p.signalCode === null ? p.once('exit', resolve) : resolve());
    }
  }
}

export async function verifyArchitecture({ work, run, write, javac }) {
  const output = (command, args, cwd) => execFileSync(command, args, { cwd, encoding: 'utf8' }).trim();
  for (const [id, builder] of Object.entries(architecture)) {
    for (const name of NAMES) {
      const pkg = name.toLowerCase();

      const cs = join(work, `cs-${id}-${name}`);
      const files = builder.generate('csharp', { name });
      for (const f of files) write(cs, f.file, f.code);
      // No packages are referenced, so no package source is needed.
      write(cs, 'nuget.config', '<configuration><packageSources><clear /></packageSources></configuration>');
      const projects = files.map(f => f.file).filter(f => f.endsWith('.csproj'));
      for (const project of projects) run('dotnet', ['build', project, '-warnaserror'], cs);

      const java = join(work, `java-${id}-${name}`), out = join(java, 'out');
      for (const f of builder.generate('java', { name })) write(java, f.file, f.code);
      javac(java, out);

      const dll = part => [`bin/Debug/net8.0/${name}.${part}.dll`];
      if (id === 'microservices') {
        await placeOverNetwork({
          billing: ['dotnet', dll('Billing'), join(cs, `src/${name}.Billing`)],
          orders: ['dotnet', dll('Orders'), join(cs, `src/${name}.Orders`)]
        }, 'Invoice: 100');
        await placeOverNetwork({
          billing: ['java', ['-cp', out, `${pkg}.billing.BillingService`], java],
          orders: ['java', ['-cp', out, `${pkg}.orders.OrderService`], java]
        }, 'Invoice: ');
      } else {
        const entry = projects.find(p => /(App|Presentation)\.csproj$/.test(p)) ?? projects[0];
        const csharp = output('dotnet', ['run', '--project', entry], cs);
        const main = id === 'vertical-slice' ? `${pkg}.Main` : id === 'layered' ? `${pkg}.presentation.Main` : `${pkg}.app.Main`;
        const javaOutput = output('java', ['-cp', out, main], java);
        for (const answer of [csharp, javaOutput]) {
          if (answer !== EXPECTED[id]) throw new Error(`${id} ${name} printed: ${answer}`);
        }
      }
    }
    console.log('ok', id);
  }
}
