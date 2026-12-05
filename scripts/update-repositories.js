const fs = require('fs');
const path = require('path');

const USERNAME = 'harsha895155';
const README_PATH = path.join(__dirname, '..', 'README.md');

// Fallback descriptions in case GitHub repo description is empty
const DESCRIPTIONS = {
  'Hollow': 'Production-Grade Financial Intelligence, Expense Tracker & PWA Mobile App',
  'VIDESTORE': 'Full-Stack Fashion E-Commerce Platform inspired by Zara/Nike with Razorpay & Cloudinary',
  'FineTech': 'FinTech Banking Dashboard with hardened JWT authentication & bcrypt security',
  'Digital-Notes-Management-System': 'Digital Notes Management System web application',
  'portfolio': 'Personal developer portfolio website showcasing projects and certifications',
  'blog_folut-main': 'Full-featured blogging platform built with Django 4.2, AJAX reactions, and AWS S3',
  'AirGuard': 'IoT Air Quality Monitoring System with ESP32, Node.js API, and React dashboard'
};

const TECH_BADGES = {
  'JavaScript': 'https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black',
  'TypeScript': 'https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white',
  'Python': 'https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white',
  'HTML': 'https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white',
  'CSS': 'https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white',
  'C++': 'https://img.shields.io/badge/C++-00599C?style=flat-square&logo=c%2B%2B&logoColor=white',
  'Java': 'https://img.shields.io/badge/Java-ED8B00?style=flat-square&logo=openjdk&logoColor=white'
};

async function fetchRepos() {
  const headers = {
    'User-Agent': 'Node.js-Auto-Sync-Script',
    'Accept': 'application/vnd.github.v3+json'
  };

  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`, { headers });
  if (!response.ok) {
    throw new Error(`Failed to fetch repos: ${response.status} ${response.statusText}`);
  }

  const repos = await response.json();
  return repos;
}

function formatDate(dateStr) {
  const d = new Date(dateStr || NaN);
  return Number.isFinite(d.valueOf()) ? d.toISOString().split('T')[0] : '—';
}

function normalizeHomepage(homepage) {
  const value = (homepage || '').trim();
  if (!value) return null;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    return ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password
      ? url.href.replace(/[()|]/g, char => '%' + char.charCodeAt(0).toString(16))
      : null;
  } catch {
    return null;
  }
}

function publicProjects(repos) {
  return repos.filter(r => r.private === false && r.owner?.login.toLowerCase() === USERNAME && r.name.toLowerCase() !== USERNAME);
}

function buildMarkdown(repos, syncedAt) {
  const filtered = publicProjects(repos);

  let table = `| Repository | Description | Language | Live Demo | Stars / Forks | Last push (UTC) |\n`;
  table += `|:---|:---|:---:|:---:|:---:|:---:|\n`;

  for (const repo of filtered) {
    const name = `[**${repo.name}**](${repo.html_url})`;
    const desc = repo.description || DESCRIPTIONS[repo.name] || 'Full-stack software development project';
    
    let lang = repo.language || '—';
    if (TECH_BADGES[repo.language]) {
      lang = `![${repo.language}](${TECH_BADGES[repo.language]})`;
    }

    const homepage = normalizeHomepage(repo.homepage);
    const demo = homepage ? `[Live demo](${homepage})` : '—';

    const starsForks = `⭐ ${repo.stargazers_count} · 🍴 ${repo.forks_count}`;
    const lastActive = formatDate(repo.pushed_at);

    // Escape pipe characters in description to prevent table breaking
    const cleanDesc = desc.replace(/\|/g, '-');

    table += `| ${name} | ${cleanDesc} | ${lang} | ${demo} | ${starsForks} | \`${lastActive}\` |\n`;
  }

  return `<!-- REPOSITORIES:START -->\n\n> 🤖 *GitHub API snapshot · Refreshed daily · Last checked: **${syncedAt}***\n\n${table}\n<!-- REPOSITORIES:END -->`;
}

function withMarkers(key, content) {
  return '<!-- ' + key + ':START -->\n\n' + content + '\n\n<!-- ' + key + ':END -->';
}

function badge(label, count) {
  return '![' + label + ': ' + count + '](https://img.shields.io/badge/' +
    encodeURIComponent(label) + '-' + count + '-164A43?style=flat-square)';
}

function buildStats(repos) {
  const projects = publicProjects(repos);
  const sum = field => projects.reduce((n, repo) => n + repo[field], 0);
  const languages = new Map();
  for (const repo of projects) {
    if (repo.language) languages.set(repo.language, (languages.get(repo.language) || 0) + 1);
  }
  const breakdown = [...languages].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, n]) => '**' + name + '** ' + n).join(' · ') || 'No primary language reported';
  const recent = [...projects].filter(r => formatDate(r.pushed_at) !== '—')
    .sort((a,b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at)).slice(0, 3)
    .map(r => '- [' + r.name + '](' + r.html_url + '): ' + formatDate(r.pushed_at)).join('\n');
  return withMarkers('PROFILE-STATS', require('./profile-stats-grid').renderProfileStatsGrid(
    '### Public project milestones\n\n' +
    badge('Public projects', projects.length) + ' ' +
    badge('Stars received', sum('stargazers_count')) + ' ' +
    badge('Forks', sum('forks_count')) + '\n\n' +
    'These totals exclude this profile README repository and all private repositories.\n\n' +
    '### Primary languages by repository\n\n' + breakdown + '\n\n' +
    '### Recent repository pushes (UTC)\n\n' + (recent || 'No dated pushes available.') + '\n\n' +
    '[View the live contribution calendar on GitHub](https://github.com/' + USERNAME + '#js-contribution-activity)'));
}

function buildHollowStats(repos) {
  const hollow = publicProjects(repos).find(r => r.name.toLowerCase() === 'hollow');
  return withMarkers('HOLLOW-STATS', hollow
    ? '**GitHub snapshot:** ' + hollow.stargazers_count + (hollow.stargazers_count === 1 ? ' star · ' : ' stars · ') +
      hollow.forks_count + (hollow.forks_count === 1 ? ' fork' : ' forks') + ' · Last push (UTC): **' + formatDate(hollow.pushed_at) + '**'
    : '**GitHub snapshot:** Public repository data unavailable.');
}

async function main() {
  console.log(`Fetching repositories for ${USERNAME}...`);
  const repos = await fetchRepos();
  console.log(`Fetched ${repos.length} repositories.`);

  if (!Array.isArray(repos) || !publicProjects(repos).length) throw new Error('Missing public project data');
  const now = new Date();
  const syncedAt = now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const generatedMarkdown = buildMarkdown(repos, syncedAt);

  if (!fs.existsSync(README_PATH)) {
    console.error(`README not found at ${README_PATH}`);
    process.exit(1);
  }

  let readme = fs.readFileSync(README_PATH, 'utf8');

  const startMarker = '<!-- REPOSITORIES:START -->';
  const endMarker = '<!-- REPOSITORIES:END -->';

  if (readme.includes(startMarker) && readme.includes(endMarker)) {
    const startIndex = readme.indexOf(startMarker);
    const endIndex = readme.indexOf(endMarker) + endMarker.length;
    readme = readme.substring(0, startIndex) + generatedMarkdown + readme.substring(endIndex);
  } else {
    // Append section if markers don't exist yet
    readme += `\n\n---\n\n## 📂 All Public Repositories (Auto-Updated Daily)\n\n${generatedMarkdown}\n`;
  }

  for (const [key, block] of [['PROFILE-STATS', buildStats(repos)], ['HOLLOW-STATS', buildHollowStats(repos)]]) {
    const marker = new RegExp('<!-- ' + key + ':START -->[\\s\\S]*?<!-- ' + key + ':END -->');
    if (marker.test(readme)) readme = readme.replace(marker, () => block);
  }
  readme = await require('./update-coding-highlights').updateCodingHighlights(readme);
  require('./render-coding-cards').writeCodingCards(readme);
  fs.writeFileSync(README_PATH, readme, 'utf8');
  try {
    await require('./update-contributions').updateContributions(USERNAME);
  } catch (error) {
    console.warn('Contribution snapshot unchanged: ' + error.message);
  }
  console.log('Successfully updated README.md with latest repository information!');
}

main().catch(err => {
  console.error('Error updating repositories:', err);
  process.exit(1);
});
