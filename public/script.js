const byId = (id) => document.getElementById(id);
    const make = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };

    async function loadJson(file, fallback) {
      const response = await fetch(`./data/${file}`);
      if (!response.ok) {
        if (fallback !== undefined) return fallback;
        throw new Error(`Could not load ${file}`);
      }
      return response.json();
    }

    function renderAbout(raw) {
      const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const copy = lines.filter((line) => !/^`?(STATUS|BUILDS|GIT PUSH):/.test(line)).map((line) => line.replace(/^`|`$/g, '').replace(/^>\s*/, ''));
      byId('about-copy').replaceChildren(...copy.map((line) => make('p', '', line)));
      byId('intro').textContent = copy.find((line) => !/^INITIALIZING\b/i.test(line)) || copy[0] || '';
      const statuses = lines.map((line) => line.replace(/^`|`$/g, '')).filter((line) => /^(STATUS|BUILDS|GIT PUSH):/.test(line));
      byId('status-row').replaceChildren(...statuses.map((line) => {
        const [label, value] = line.split(/:\s*/, 2);
        const chip = make('span', 'status-chip');
        chip.append(make('strong', '', `${label}: `), document.createTextNode(value || ''));
        return chip;
      }));
    }

    function renderProjects(projects) {
      byId('project-count').textContent = `${String(projects.length).padStart(2, '0')} entries`;
      byId('project-grid').replaceChildren(...projects.map((project) => {
        const card = make('a', 'project-card');
        card.href = `https://github.com/lorik440/${encodeURIComponent(project.name)}`;
        card.target = '_blank';
        card.rel = 'noreferrer';
        const top = make('div', 'project-top');
        top.append(make('span', 'project-name', project.name), make('span', 'project-lang', project.lang));
        card.append(top, make('p', '', project.desc), make('span', 'project-arrow', 'open repository ↗'));
        return card;
      }));
    }

    function renderSkills(skills) {
      byId('skill-groups').replaceChildren(...Object.entries(skills).map(([category, values]) => {
        const group = make('div', 'skill-group');
        group.append(make('div', 'skill-label', category));
        const list = make('div', 'skill-list');
        values.forEach((value) => list.append(make('span', 'skill-chip', value)));
        group.append(list);
        return group;
      }));
    }

    function renderStats(stats) {
      byId('joined').textContent = stats.joined || '—';
      const values = [
        ['repos', stats.publicRepos ?? 0],
        ['stars', stats.stars ?? 0],
        ['followers', stats.followers ?? 0],
      ];
      byId('stats-grid').replaceChildren(...values.map(([label, value]) => {
        const item = make('div', 'stat');
        item.append(make('div', 'stat-value', String(value)), make('div', 'stat-label', label));
        return item;
      }));
      const languages = stats.languages || [];
      byId('languages').replaceChildren(make('div', 'skill-label', 'top languages'), ...languages.map((language) => {
        const row = make('div', 'language-row');
        const track = make('div', 'language-track');
        const fill = make('div', 'language-fill');
        fill.style.width = `${Math.max(0, Math.min(100, Number(language.pct) || 0))}%`;
        track.append(fill);
        row.append(make('span', 'language-name', language.name), track, make('span', 'language-pct', `${language.pct}%`));
        return row;
      }));
    }

    function renderActivity(commits) {
      if (!commits.length) {
        byId('activity-list').replaceChildren(make('li', 'loading', 'No recent commits to show.'));
        byId('latest-hash').textContent = '—';
        return;
      }
      byId('latest-hash').textContent = commits[0].hash;
      byId('activity-list').replaceChildren(...commits.slice(0, 5).map((commit) => {
        const item = make('li');
        const repo = make('a', 'commit-repo', `${commit.repo} · ${commit.hash}`);
        repo.href = `https://github.com/lorik440/${encodeURIComponent(commit.repo)}`;
        repo.target = '_blank';
        repo.rel = 'noreferrer';
        item.append(repo, make('span', 'commit-message', commit.message));
        return item;
      }));
    }

    async function init() {
      try {
        const [identity, projects, skills, stats, commits, aboutResponse] = await Promise.all([
          loadJson('identity.json'),
          loadJson('projects.json'),
          loadJson('skills.json'),
          loadJson('gh-stats.json', {}),
          loadJson('commits.json', []),
          fetch('./about.txt'),
        ]);
        if (!aboutResponse.ok) throw new Error('Could not load about.txt');
        byId('name').textContent = identity.name;
        byId('tagline').textContent = identity.tagline;
        document.title = `${identity.name} — developer portfolio`;
        renderAbout(await aboutResponse.text());
        renderProjects(projects);
        renderSkills(skills);
        renderStats(stats);
        renderActivity(commits);
      } catch (error) {
        const message = make('p', 'load-error', 'Profile data could not be loaded. Open this page through a local web server so its data files are available.');
        byId('about-copy').replaceChildren(message);
        console.error(error);
      }
    }

    function setupFlickerToggle() {
      const shell = document.querySelector('.shell');
      const button = byId('flicker-toggle');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let enabled = !reducedMotion;

      function update() {
        shell.classList.toggle('flicker-off', !enabled);
        byId('flicker-state').textContent = enabled ? 'ON' : 'OFF';
        button.setAttribute('aria-pressed', String(enabled));
      }

      button.disabled = reducedMotion;
      if (reducedMotion) button.title = 'Disabled by your reduced-motion setting';
      button.addEventListener('click', () => {
        if (reducedMotion) return;
        enabled = !enabled;
        update();
      });
      update();
    }

    function setupHardwareControls() {
      const shell = document.querySelector('.shell');
      const gain = byId('phosphor-gain');
      const gainValue = byId('phosphor-value');
      const knob = byId('phosphor-knob');
      const scanlines = byId('scanline-depth');
      const scanlineValue = byId('scanline-value');

      function updateGain() {
        gainValue.value = `${gain.value}%`;
        shell.style.setProperty('--phosphor-intensity', String(Number(gain.value) / 100));
        knob.style.transform = `rotate(${-135 + Number(gain.value) * 2.7}deg)`;
      }

      function updateScanlines() {
        scanlineValue.value = `${scanlines.value}%`;
        shell.style.setProperty('--scanline-depth', String(Number(scanlines.value) / 100));
      }

      gain.addEventListener('input', updateGain);
      scanlines.addEventListener('input', updateScanlines);
      updateGain();
      updateScanlines();

      const checkButton = byId('signal-check');
      const computer = byId('computer');
      const readout = byId('signal-readout');
      const status = byId('control-status');
      checkButton.addEventListener('click', () => {
        checkButton.disabled = true;
        computer.classList.add('signal-checking');
        readout.textContent = 'SWEEPING 440 nm';
        status.textContent = 'SCANNING DISPLAY';
        window.setTimeout(() => {
          computer.classList.remove('signal-checking');
          readout.textContent = 'SIGNAL LOCKED';
          status.textContent = 'ALL CIRCUITS NOMINAL';
          checkButton.disabled = false;
        }, 1400);
      });
    }

    setupFlickerToggle();
    setupHardwareControls();
    init();
