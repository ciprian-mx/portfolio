import { ME } from '../data.js';

/* The laptop on the desk is still logged in. Click it and you get a (very small) shell. */
export function createTerminal({ audio, eggs, actions = {} }) {
  const el = document.createElement('div');
  el.className = 'term';
  el.hidden = true;
  el.innerHTML = `
    <div class="term__win" role="dialog" aria-modal="true" aria-label="Terminal on Ciprian’s laptop">
      <div class="term__bar"><span>ciprian@lab: ~/argpart</span><button class="term__x" type="button" aria-label="Close the terminal">✕</button></div>
      <div class="term__out" role="log" aria-live="polite"></div>
      <label class="term__in"><span class="term__ps">visitor@lab:~$</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type a command, for example help" /></label>
    </div>`;
  document.body.append(el);
  const out = el.querySelector('.term__out');
  const input = el.querySelector('input');
  const history = [];
  let hIdx = 0;
  let opened = false;
  let busy = false;
  let lastFocus = null;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function print(html, cls = '') {
    const line = document.createElement('div');
    line.className = 'term__line ' + cls;
    line.innerHTML = html;
    out.append(line);
    out.scrollTop = out.scrollHeight;
    return line;
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const files = {
    'about.txt':
      'Ciprian-Minodor Mitoceanu. CS student at the University of Bucharest (2025–2028).\nUndergraduate NLP researcher. Founder of a small web agency since sixteen.\nLikes: problems that fight back, risotto, fantasy films, Gus.\nDislikes: flaky tests, unread emails, segfaults at 2 a.m.',
    'todo.txt': '1. finish the experiment\n2. drink water\n3. answer mum ("da, am mâncat")\n4. sleep (optional, see 1)',
    'gus.jpg': `<pre class="term__art">     (\\_/)
    ( •.•)   gus.jpg
    / >o     chief compute officer</pre>`,
  };

  const commands = {
    help() {
      print(
        `<span class="dim">available commands:</span>
<b>whoami</b>        who is this
<b>ls</b>            look around          <b>cat</b> &lt;file&gt;    read a file
<b>projects</b>      what I've built      <b>research</b>      what I'm working on
<b>resume</b>        open my resume (PDF) <b>contact</b>       how to reach me
<b>github</b> / <b>linkedin</b>                open in a new tab
<b>train</b>         train a model (fast) <b>gus</b>           summon the CCO
<b>neofetch</b>      system info          <b>clear</b>         clear the screen
<b>hire ciprian</b>  the best command     <b>exit</b>          close the laptop`,
        'pre'
      );
    },
    whoami() {
      print('visitor. but this laptop belongs to <b>ciprian-minodor mitoceanu</b>: CS @ UniBuc, NLP researcher, agency founder, hamster owner.');
    },
    ls(args) {
      if (args[0] === 'secrets' || args[0] === 'secrets/') return print('ls: cannot open directory secrets/: Permission denied (nice try)', 'err');
      if (args[0] && args[0].startsWith('projects')) return commands.projects();
      print('<b class="dir">projects/</b>  <b class="dir">research/</b>  <b class="dir">secrets/</b>  about.txt  todo.txt  gus.jpg  <b class="pdf">resume.pdf</b>');
    },
    cd(args) {
      if (!args[0] || args[0] === '~') return;
      if (args[0].startsWith('secrets')) return print('cd: secrets: Permission denied. Gus guards this folder.', 'err');
      print(`cd: ${esc(args[0])}: it’s a website, there’s nowhere to go. But I appreciate the enthusiasm.`);
    },
    cat(args) {
      const f = (args[0] || '').replace(/^\.\//, '');
      if (!f) return print('cat: what should I read? try <b>cat about.txt</b>', 'err');
      if (f === 'resume.pdf') return commands.resume();
      if (files[f]) return print(files[f].startsWith('<pre') ? files[f] : esc(files[f]), files[f].startsWith('<pre') ? '' : 'pre');
      print(`cat: ${esc(f)}: No such file or directory`, 'err');
    },
    projects() {
      print(
        `<b>argpart/</b>          LLM extracts the graph, a solver decides. 5th/27 at ArgMining 2027 PART
<b>verbascore/</b>       AI that grades every sales call (live)
<b>synthetix-alpha/</b>  LLM research agents + a risk-gated trading engine
<b>bayes/</b>            Naive Bayes + TAN, from scratch
<b>sorting/</b>          9 algorithms vs 9 data families, up to 10M elements
<b>trip-planner/</b>     group trips, summarised by AI
<b>stellarlogix/</b>     interstellar logistics in C++, no public attributes
<b>fmi-os/</b>           <span class="dim">work in progress. don't look. (ok, look a bit)</span>`,
        'pre'
      );
    },
    research() {
      print(
        `<b>now:</b>   ArgPart: neuro-symbolic reasoning for the PART shared task (ArgMining 2027)
<b>also:</b>  Trustworthy RAG for Romanian technical &amp; regulatory documents (SCSS 2027)
<b>next:</b>  mechanistic interpretability on logic puzzles
<b>later:</b> a research master's in ML, ideally somewhere with mountains`,
        'pre'
      );
    },
    resume() {
      print('opening <b>resume.pdf</b> in a new tab…');
      window.open(ME.resume, '_blank', 'noopener');
    },
    contact() {
      print(`email: <a href="mailto:${ME.email}">${ME.email}</a>\nlinkedin: <a href="${ME.linkedin}" target="_blank" rel="noopener">/in/ciprian-mitoceanu</a>\ngithub: <a href="${ME.github}" target="_blank" rel="noopener">@ciprian-mx</a>`, 'pre');
    },
    github() {
      print('opening github.com/ciprian-mx…');
      window.open(ME.github, '_blank', 'noopener');
    },
    linkedin() {
      print('opening linkedin…');
      window.open(ME.linkedin, '_blank', 'noopener');
    },
    async train() {
      busy = true;
      print('$ python train.py --epochs 8 --lr 3e-4', 'dim');
      let loss = 2.31;
      for (let e = 1; e <= 8; e++) {
        await sleep(260);
        loss = loss * (0.55 + Math.random() * 0.12);
        const bar = '█'.repeat(e * 2).padEnd(16, '░');
        print(`epoch ${e}/8  ${bar}  loss ${loss.toFixed(3)}  ${e === 5 ? '<span class="dim">(coffee break)</span>' : ''}`, 'pre');
        audio.play('tick');
      }
      await sleep(300);
      print('val_loss 0.042 · early stopping: it was getting late. model saved to <b>model_final_v2_FINAL.pt</b>', 'ok');
      busy = false;
    },
    gus() {
      print(files['gus.jpg']);
      actions.gus?.();
    },
    neofetch() {
      print(
        `<pre class="term__art"><b>   ___  __  __ </b>   <b>visitor@lab</b>
<b>  / __||  \\/  |</b>   ---------------
<b> | (__ | |\\/| |</b>   OS: Brain OS 2028-beta (BSc edition)
<b>  \\___||_|  |_|</b>   Host: University of Bucharest, FMI
                  Kernel: C++ (olympiad-hardened)
                  Shell: zsh, heavily caffeinated
                  Uptime: since the first segfault
                  Languages: Python, C++, SQL, JS, Prolog
                  Memory: 87% fantasy film quotes
                  GPU: 1× A100 (borrowed, returned)</pre>`
      );
    },
    'sudo'(args) {
      if (args.join(' ') === 'make coffee') {
        print('[sudo] password for visitor: ********');
        setTimeout(() => print('visitor is not in the sudoers file. This incident will be reported to Gus.', 'err'), 600);
        audio.play('error');
        return;
      }
      if (args[0] === 'rm') return print('nice try. this laptop has backups. (it doesn’t. please don’t.)', 'err');
      print('with great power comes great responsibility. permission denied.', 'err');
    },
    make(args) {
      if (args[0] === 'coffee') return print("make: *** No rule to make target 'coffee'. Did you mean <b>sudo make coffee</b>?", 'err');
      print('make: *** No targets specified. Story of my weekends.', 'err');
    },
    rm(args) {
      if (args.includes('-rf')) return print('rm: refusing to delete the portfolio. it took a lot of coffee.', 'err');
      print('rm: permission denied', 'err');
    },
    vim() {
      print('you are now in vim. there is no way out. <span class="dim">(type :q)</span>');
    },
    ':q'() {
      print('you escaped vim. most people never do. that’s worth an internship, honestly.', 'ok');
    },
    ':wq'() {
      commands[':q']();
    },
    hire(args) {
      if (args.join(' ').toLowerCase().replace(/[^a-z]/g, '').startsWith('ciprian') || !args.length) {
        print('excellent decision. compiling enthusiasm… ██████████ 100%', 'ok');
        eggs.find('hire');
        setTimeout(() => {
          print(`opening your mail client → <a href="mailto:${ME.email}?subject=Let%E2%80%99s%20work%20together">${ME.email}</a>`);
          location.href = `mailto:${ME.email}?subject=${encodeURIComponent('Let’s work together')}`;
        }, 700);
        return;
      }
      print(`hire: ${esc(args.join(' '))}: not found. did you mean <b>hire ciprian</b>?`, 'err');
    },
    ping() {
      print('PONG (from Gus, 3 ms, he is fast when tomatoes are involved)');
    },
    date() {
      print(new Date().toString() + '<br><span class="dim">(time is relative. deadlines are not.)</span>');
    },
    echo(args) {
      print(esc(args.join(' ')));
    },
    pwd() {
      print('/home/ciprian/argpart');
    },
    history() {
      print(history.map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') || '(empty)', 'pre');
    },
    lights() {
      actions.lights?.();
      print('toggled the bulb.');
    },
    clear() {
      out.innerHTML = '';
    },
    exit() {
      close();
    },
  };
  commands.quit = commands.exit;
  commands.logout = commands.exit;
  commands.cv = commands.resume;
  commands['resume.pdf'] = commands.resume;
  commands.email = commands.contact;
  commands.ll = commands.ls;
  commands.dir = commands.ls;
  commands.fetch = commands.neofetch;
  commands.man = () => print('man: the manual is the notebook. it has tabs.');

  async function run(line) {
    const raw = line.trim();
    print(`<span class="term__ps">visitor@lab:~$</span> ${esc(raw)}`, 'cmd');
    if (!raw) return;
    history.push(raw);
    hIdx = history.length;
    const [name, ...args] = raw.split(/\s+/);
    const fn = commands[name.toLowerCase()];
    if (fn) await fn(args);
    else if (/^(hi|hello|salut|buna|hey)$/i.test(name)) print('hello! type <b>help</b> to see what this laptop can do.');
    else print(`command not found: ${esc(name)}. try <b>help</b>`, 'err');
  }

  input.addEventListener('keydown', async (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !busy) {
      const v = input.value;
      input.value = '';
      audio.play('click');
      await run(v);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (hIdx > 0) input.value = history[--hIdx] || '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      hIdx = Math.min(history.length, hIdx + 1);
      input.value = history[hIdx] || '';
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value.trim();
      const m = Object.keys(commands).filter((c) => c.startsWith(v) && !c.startsWith(':'));
      if (m.length === 1) input.value = m[0] + ' ';
      else if (m.length > 1) print(m.join('  '), 'dim');
    } else if (e.key === 'Escape') close();
    else if (e.key.length === 1) audio.play('type');
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.target === el) close();
  });
  el.querySelector('.term__x').addEventListener('click', close);
  el.querySelector('.term__win').addEventListener('click', (e) => {
    if (!e.target.closest('a, button') && !getSelection().toString()) input.focus();
  });
  el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

  function open() {
    if (opened) return;
    opened = true;
    lastFocus = document.activeElement;
    el.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add('is-open');
      input.focus();
    });
    if (!out.childElementCount) {
      const d = new Date();
      const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      print(`<span class="dim">Last login: ${day} 01:12 on ttys001 (it is always 1 a.m. on this laptop)</span>`);
      print('Welcome to <b>ciprian@lab</b>. The model is still training. Type <b>help</b>.');
    }
    setTimeout(() => input.focus(), 60);
  }
  function close() {
    if (!opened) return;
    opened = false;
    el.classList.remove('is-open');
    setTimeout(() => (el.hidden = true), 250);
    audio.play('click');
    lastFocus?.focus?.();
  }

  return { open, close, isOpen: () => opened };
}
