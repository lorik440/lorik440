const byId = (id) => document.getElementById(id);
    const make = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };

    async function loadJson(file, fallback) {
      const response = await fetch(`../data/${file}`);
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
          fetch('../about.txt'),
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

    init();
