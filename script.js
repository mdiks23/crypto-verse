 
//  AUTH SYSTEM
 
const USERS_KEY = 'cv_users_db';
const SESSION_KEY = 'cv_session';

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
}

function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// Current logged-in user
let currentUser = getSession();

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form-section').forEach(s => s.classList.remove('active'));
  document.querySelector(`[onclick="switchAuthTab('${tab}')"]`).classList.add('active');
  document.getElementById(tab + '-section').classList.add('active');
  clearAuthMessages();
}

function clearAuthMessages() {
  ['login-error','register-error','register-success'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.display = 'none'; el.textContent = ''; }
  });
}

function showAuthMsg(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.style.display = 'block';
}

function doLogin() {
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    showAuthMsg('login-error', 'Please fill in all fields.');
    return;
  }

  const users = getUsers();
  const user = users.find(u => u.email === email);

  if (!user) {
    showAuthMsg('login-error', 'No account found with this email.');
    return;
  }

  if (user.password !== btoa(password)) {
    showAuthMsg('login-error', 'Incorrect password.');
    return;
  }

  setSession(user);
  currentUser = user;
  enterApp();
}

function doRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;

  if (!name || !email || !password) {
    showAuthMsg('register-error', 'Please fill in all fields.');
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAuthMsg('register-error', 'Please enter a valid email address.');
    return;
  }

  if (password.length < 6) {
    showAuthMsg('register-error', 'Password must be at least 6 characters.');
    return;
  }

  const users = getUsers();
  if (users.find(u => u.email === email)) {
    showAuthMsg('register-error', 'This email is already registered. Try signing in.');
    return;
  }

  const newUser = {
    id: 'u_' + Date.now(),
    name,
    email,
    password: btoa(password),
    provider: 'email',
    favs: [],
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  showAuthMsg('register-success', 'Account created! Signing you in…');

  setTimeout(() => {
    setSession(newUser);
    currentUser = newUser;
    enterApp();
  }, 900);
}

// ---- Google Sign-In Simulation ----
const GOOGLE_ACCOUNTS = [
  { name: 'Alex Johnson', email: 'alex.johnson@gmail.com', color: '#4285F4' },
  { name: 'Jordan Lee', email: 'jordan.lee@gmail.com', color: '#EA4335' },
  { name: 'Use another account', email: '', color: '#5f6368' }
];

function openGooglePopup() {
  const list = document.getElementById('gp-accounts-list');
  list.innerHTML = GOOGLE_ACCOUNTS.map((acc, i) => `
    <div class="gp-account" onclick="selectGoogleAccount(${i})">
      <div class="gp-av" style="background:${acc.color};">${acc.name.charAt(0)}</div>
      <div class="gp-info">
        <div class="gp-nm">${acc.name}</div>
        ${acc.email ? `<div class="gp-em">${acc.email}</div>` : ''}
      </div>
    </div>
  `).join('');
  document.getElementById('google-popup').classList.add('open');
}

function closeGooglePopup() {
  document.getElementById('google-popup').classList.remove('open');
}

function selectGoogleAccount(idx) {
  const acc = GOOGLE_ACCOUNTS[idx];
  if (!acc.email) {
    closeGooglePopup();
    const email = prompt('Enter your Google email:');
    if (!email) return;
    loginWithGoogle({ name: email.split('@')[0], email: email.toLowerCase(), color: '#4285F4' });
    return;
  }
  closeGooglePopup();
  loginWithGoogle(acc);
}

function loginWithGoogle(acc) {
  const users = getUsers();
  let user = users.find(u => u.email === acc.email.toLowerCase());

  if (!user) {
    user = {
      id: 'g_' + Date.now(),
      name: acc.name,
      email: acc.email.toLowerCase(),
      password: null,
      provider: 'google',
      favs: [],
      createdAt: new Date().toISOString()
    };
    users.push(user);
    saveUsers(users);
  }

  setSession(user);
  currentUser = user;
  showToast('Signed in with Google ✓');
  enterApp();
}

function doLogout() {
  clearSession();
  currentUser = null;
  closeProfile();
  document.getElementById('main-app').style.display = 'none';
  document.getElementById('auth-wall').style.display = 'grid';
  showToast('Signed out successfully');
}

function enterApp() {
  document.getElementById('auth-wall').style.display = 'none';
  document.getElementById('main-app').style.display = 'block';
  updateNavUser();
  loadGlobalStats();
  loadTopCoins();
  setInterval(loadTopCoins, 60000);
}

function updateNavUser() {
  if (!currentUser) return;
  const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('navAvatar').textContent = initials;
  document.getElementById('navUserName').textContent = currentUser.name.split(' ')[0];
}

function checkPwStrength() {
  const pw = document.getElementById('reg-password').value;
  const fill = document.getElementById('strength-fill');
  const hint = document.getElementById('pw-hint');
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const pct = (score / 5) * 100;
  fill.style.width = pct + '%';
  fill.style.background = score <= 1 ? '#e74c3c' : score <= 2 ? '#e67e22' : score <= 3 ? '#f1c40f' : '#27ae60';
  hint.textContent = score <= 1 ? 'Weak' : score <= 2 ? 'Fair' : score <= 3 ? 'Good' : 'Strong';
}

 
//  APP LOGIC
 
const API = 'https://api.coingecko.com/api/v3';
let currentPage = 'home';
let previousPage = 'home';
let priceChart = null;
let searchTimer = null;

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  previousPage = currentPage;
  currentPage = page;
  window.scrollTo(0, 0);
}

function goBack() {
  showPage(previousPage === 'detail' ? 'home' : previousPage);
}

// Search
function doHeroSearch() {
  const q = document.getElementById('heroSearchIn').value.trim();
  if (!q) return;
  document.getElementById('searchPageIn').value = q;
  showPage('search');
  runSearch(q);
}

function doNavSearch() {
  const q = document.getElementById('navSearchIn').value.trim();
  if (!q) return;
  document.getElementById('searchPageIn').value = q;
  showPage('search');
  runSearch(q);
}

function onSearchType() {
  const q = document.getElementById('searchPageIn').value.trim();
  clearTimeout(searchTimer);
  if (q.length < 1) {
    document.getElementById('searchResultsGrid').innerHTML = '<div class="search-empty">Start typing to find coins</div>';
    return;
  }
  searchTimer = setTimeout(() => runSearch(q), 350);
}

async function runSearch(query) {
  const c = document.getElementById('searchResultsGrid');
  c.innerHTML = '<div class="loading"><div class="spin"></div> Searching…</div>';
  try {
    const res = await fetch(`${API}/search?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    const coins = (data.coins || []).slice(0, 20);
    if (!coins.length) {
      c.innerHTML = `<div class="search-empty">No coins found for "${query}"</div>`;
      return;
    }
    const ids = coins.map(c => c.id).join(',');
    let prices = {};
    try {
      const pr = await fetch(`${API}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
      prices = await pr.json();
    } catch(_) {}

    c.innerHTML = '';
    coins.forEach(coin => {
      const p = prices[coin.id];
      const price = p ? '$' + formatPrice(p.usd) : 'N/A';
      const change = p?.usd_24h_change;
      const changeHtml = change != null
        ? `<div class="rc-change ${change >= 0 ? 'up' : 'down'}">${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%</div>`
        : '';
      const card = document.createElement('div');
      card.className = 'result-card fu';
      card.innerHTML = `
        <img src="${coin.thumb}" alt="${coin.name}" onerror="this.src='https://via.placeholder.com/40'" />
        <div class="rc-info">
          <div class="rc-name">${coin.name}</div>
          <div class="rc-sym">${coin.symbol.toUpperCase()} ${coin.market_cap_rank ? '· #' + coin.market_cap_rank : ''}</div>
        </div>
        <div style="text-align:right;min-width:80px;">
          <div class="rc-price">${price}</div>
          ${changeHtml}
        </div>
        <button class="more-btn" onclick="loadDetail('${coin.id}')">Details →</button>
      `;
      c.appendChild(card);
    });
  } catch(e) {
    c.innerHTML = '<div class="search-empty">Search failed. CoinGecko rate limits may apply — try again shortly.</div>';
  }
}

// Top Coins
async function loadTopCoins() {
  try {
    const res = await fetch(`${API}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`);
    const coins = await res.json();
    renderTopCoins(coins.slice(0, 20));
    renderTicker(coins);
    updateHeroCards(coins);
  } catch(e) {
    document.getElementById('topCoinsContainer').innerHTML = '<div class="loading">Failed to load. Try again shortly.</div>';
  }
}

function renderTopCoins(coins) {
  const container = document.getElementById('topCoinsContainer');
  container.innerHTML = '';
  coins.forEach((coin, i) => {
    const change = coin.price_change_percentage_24h;
    const row = document.createElement('div');
    row.className = 'coin-row';
    row.style.animationDelay = (i * 0.03) + 's';
    row.innerHTML = `
      <div class="coin-rank">${coin.market_cap_rank}</div>
      <div class="coin-identity">
        <img src="${coin.image}" alt="${coin.name}" onerror="this.src='https://via.placeholder.com/34'" />
        <div>
          <div class="cn">${coin.name}</div>
          <div class="cs">${coin.symbol.toUpperCase()}</div>
        </div>
      </div>
      <div class="coin-mktcap">${formatCap(coin.market_cap)}</div>
      <div class="coin-price">$${formatPrice(coin.current_price)}</div>
      <div class="coin-change ${change >= 0 ? 'up' : 'down'}">${change >= 0 ? '▲' : '▼'} ${Math.abs(change || 0).toFixed(2)}%</div>
    `;
    row.onclick = () => loadDetail(coin.id);
    container.appendChild(row);
  });
}

function renderTicker(coins) {
  const inner = document.getElementById('tickerInner');
  const doubled = [...coins, ...coins];
  inner.innerHTML = doubled.map(coin => {
    const ch = coin.price_change_percentage_24h;
    return `<span class="ticker-sep">·</span>
    <div class="ticker-item" onclick="loadDetail('${coin.id}')">
      <img src="${coin.image}" alt="${coin.symbol}" onerror="this.src='https://via.placeholder.com/16'" />
      <span class="t-sym">${coin.symbol.toUpperCase()}</span>
      <span class="t-price">$${formatPrice(coin.current_price)}</span>
      <span class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'}${Math.abs(ch || 0).toFixed(2)}%</span>
    </div>`;
  }).join('');
}

function updateHeroCards(coins) {
  const map = {};
  coins.forEach(c => map[c.id] = c);
  const update = (id, priceId, changeId) => {
    const c = map[id];
    if (!c) return;
    const ch = c.price_change_percentage_24h;
    document.getElementById(priceId).textContent = '$' + formatPrice(c.current_price);
    const el = document.getElementById(changeId);
    el.textContent = (ch >= 0 ? '▲ +' : '▼ ') + Math.abs(ch || 0).toFixed(2) + '%';
    el.className = 'hpc-change ' + (ch >= 0 ? 'up' : 'down');
  };
  update('bitcoin', 'hpc-btc-price', 'hpc-btc-change');
  update('ethereum', 'hpc-eth-price', 'hpc-eth-change');
  update('solana', 'hpc-sol-price', 'hpc-sol-change');
}

// Global Stats
async function loadGlobalStats() {
  try {
    const res = await fetch(`${API}/global`);
    const data = await res.json();
    const d = data.data;
    document.getElementById('globalStatsBar').innerHTML = `
      <div class="stat-item"><div class="val">$${formatCap(d.total_market_cap.usd)}</div><div class="lbl">Market Cap</div></div>
      <div class="stat-item"><div class="val">$${formatCap(d.total_volume.usd)}</div><div class="lbl">24h Volume</div></div>
      <div class="stat-item"><div class="val">${d.market_cap_percentage.btc.toFixed(1)}%</div><div class="lbl">BTC Dominance</div></div>
      <div class="stat-item"><div class="val">${d.active_cryptocurrencies.toLocaleString()}</div><div class="lbl">Active Coins</div></div>
    `;
  } catch(e) {}
}

// Detail Page
async function loadDetail(coinId) {
  showPage('detail');
  document.getElementById('coinHeaderArea').innerHTML = '<div class="loading"><div class="spin"></div> Loading…</div>';
  document.getElementById('detailGridArea').innerHTML = '';
  try {
    const res = await fetch(`${API}/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`);
    const coin = await res.json();
    renderDetail(coin);
    loadChart(coinId, 30);
  } catch(e) {
    document.getElementById('coinHeaderArea').innerHTML = '<div class="loading">Failed to load. Please try again.</div>';
  }
}

function renderDetail(coin) {
  const md = coin.market_data;
  const ch = md.price_change_percentage_24h || 0;
  const isFav = currentUser?.favs?.includes(coin.id);

  document.getElementById('coinHeaderArea').innerHTML = `
    <div class="coin-hd-row">
      <img src="${coin.image.large}" alt="${coin.name}" onerror="this.src='https://via.placeholder.com/60'" />
      <div class="coin-hd-info">
        <h1>${coin.name} <span class="sym-pill">${coin.symbol.toUpperCase()}</span></h1>
        <div style="margin-top:0.3rem;display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
          ${coin.market_cap_rank ? `<span class="rank-pill">Rank #${coin.market_cap_rank}</span>` : ''}
          ${coin.categories?.[0] ? `<span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--muted);">${coin.categories[0]}</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;flex-wrap:wrap;margin-top:0.4rem;">
          <span class="coin-price-lg">$${formatPrice(md.current_price.usd)}</span>
          <span class="price-change-badge ${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}% (24h)</span>
          <button class="fav-btn ${isFav ? 'saved' : ''}" id="favBtn" onclick="toggleFav('${coin.id}','${coin.name}')">
            ${isFav ? '★ Saved' : '☆ Save'}
          </button>
        </div>
      </div>
    </div>
  `;

  const desc = (coin.description?.en || '').replace(/<[^>]+>/g, '') || 'No description available.';

  document.getElementById('detailGridArea').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1.5rem;">
      <div class="card">
        <div class="card-hd">Price Chart</div>
        <div class="chart-controls">
          ${[['1','1D'],['7','7D'],['30','1M'],['90','3M'],['365','1Y']].map(([d,l]) =>
            `<button class="cbt ${d==='30'?'active':''}" onclick="switchChart('${coin.id}',${d},this)">${l}</button>`
          ).join('')}
        </div>
        <div class="chart-wrap"><canvas id="priceChart"></canvas></div>
      </div>
      <div class="card">
        <div class="card-hd">About ${coin.name}</div>
        <div class="desc-body" id="descBody">${desc}</div>
        <span class="read-more-lnk" onclick="toggleDesc()">Read more ↓</span>
      </div>
      <div class="card">
        <div class="card-hd">Market News</div>
        <div class="news-list" id="newsList"><div class="loading" style="padding:0.5rem 0;"><div class="spin"></div></div></div>
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:1.5rem;">
      <div class="card">
        <div class="card-hd">Price In Other Currencies</div>
        <div class="currency-grid">
          <div class="cc-card"><div class="cc-flag">🇺🇸</div><div class="cc-label">USD</div><div class="cc-val">$${formatPrice(md.current_price.usd)}</div></div>
          <div class="cc-card"><div class="cc-flag">🇪🇺</div><div class="cc-label">EUR</div><div class="cc-val">€${formatPrice(md.current_price.eur)}</div></div>
          <div class="cc-card"><div class="cc-flag">🇧🇩</div><div class="cc-label">BDT</div><div class="cc-val">৳${formatPrice(md.current_price.bdt || md.current_price.usd * 110)}</div></div>
          <div class="cc-card"><div class="cc-flag">🇬🇧</div><div class="cc-label">GBP</div><div class="cc-val">£${formatPrice(md.current_price.gbp)}</div></div>
          <div class="cc-card"><div class="cc-flag">🇯🇵</div><div class="cc-label">JPY</div><div class="cc-val">¥${formatPrice(md.current_price.jpy)}</div></div>
          <div class="cc-card"><div class="cc-flag">🇨🇦</div><div class="cc-label">CAD</div><div class="cc-val">C$${formatPrice(md.current_price.cad)}</div></div>
          <div class="cc-card"><div class="cc-flag">🪙</div><div class="cc-label">BTC</div><div class="cc-val">₿${(md.current_price.btc||0).toFixed(8)}</div></div>
          <div class="cc-card"><div class="cc-flag">💎</div><div class="cc-label">ETH</div><div class="cc-val">Ξ${(md.current_price.eth||0).toFixed(6)}</div></div>
        </div>
      </div>
      <div class="card">
        <div class="card-hd">Market Statistics</div>
        <div class="stats-rows">
          <div class="sr"><span class="k">Market Cap</span><span class="v">$${formatCap(md.market_cap.usd)}</span></div>
          <div class="sr"><span class="k">24h Volume</span><span class="v">$${formatCap(md.total_volume.usd)}</span></div>
          <div class="sr"><span class="k">Circulating Supply</span><span class="v">${md.circulating_supply ? formatCap(md.circulating_supply) : 'N/A'}</span></div>
          <div class="sr"><span class="k">Max Supply</span><span class="v">${md.max_supply ? formatCap(md.max_supply) : '∞'}</span></div>
          <div class="sr"><span class="k">24h High</span><span class="v up">$${formatPrice(md.high_24h.usd)}</span></div>
          <div class="sr"><span class="k">24h Low</span><span class="v down">$${formatPrice(md.low_24h.usd)}</span></div>
          <div class="sr"><span class="k">All-Time High</span><span class="v">$${formatPrice(md.ath.usd)}</span></div>
          <div class="sr"><span class="k">ATH Date</span><span class="v">${new Date(md.ath_date.usd).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}</span></div>
        </div>
      </div>
      <div class="card">
        <div class="card-hd">Crypto Converter</div>
        <div class="conv-field">
          <input class="conv-input" type="number" id="convFrom" value="1" oninput="doConvert(${md.current_price.usd})" />
          <span class="conv-unit">${coin.symbol.toUpperCase()}</span>
        </div>
        <div style="text-align:center;font-family:var(--font-mono);font-size:0.85rem;color:var(--muted);margin:0.3rem 0;">⇅</div>
        <div class="conv-field">
          <div class="conv-result" id="convResult">$${formatPrice(md.current_price.usd)}</div>
          <span class="conv-unit">USD</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:0.65rem;color:var(--muted);margin-top:0.4rem;">1 ${coin.symbol.toUpperCase()} = $${formatPrice(md.current_price.usd)}</div>
      </div>
    </div>
  `;

  loadNews(coin.name);
}

function doConvert(price) {
  const amt = parseFloat(document.getElementById('convFrom').value) || 0;
  document.getElementById('convResult').textContent = '$' + formatPrice(amt * price);
}

function toggleDesc() {
  const el = document.getElementById('descBody');
  const lnk = document.querySelector('.read-more-lnk');
  if (el.classList.contains('expanded')) {
    el.classList.remove('expanded');
    lnk.textContent = 'Read more ↓';
  } else {
    el.classList.add('expanded');
    lnk.textContent = 'Read less ↑';
  }
}

// Chart
async function loadChart(coinId, days) {
  try {
    const res = await fetch(`${API}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`);
    const data = await res.json();
    const prices = data.prices;
    const labels = prices.map(p => {
      const d = new Date(p[0]);
      if (days <= 1) return d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      if (days <= 30) return d.toLocaleDateString([], {month:'short',day:'numeric'});
      return d.toLocaleDateString([], {month:'short',year:'2-digit'});
    });
    const vals = prices.map(p => p[1]);
    const isUp = vals[vals.length-1] >= vals[0];
    const color = isUp ? '#27ae60' : '#c0392b';
    const ctx = document.getElementById('priceChart');
    if (!ctx) return;
    if (priceChart) priceChart.destroy();
    priceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data: vals,
          borderColor: color,
          borderWidth: 2,
          fill: true,
          backgroundColor: (ctx) => {
            const g = ctx.chart.ctx.createLinearGradient(0,0,0,300);
            g.addColorStop(0, isUp ? 'rgba(39,174,96,0.15)' : 'rgba(192,57,43,0.15)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            return g;
          },
          pointRadius: 0,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#faf7f2',
            borderColor: color,
            borderWidth: 1,
            titleColor: '#7a6b52',
            bodyColor: '#1a1208',
            callbacks: { label: (ctx) => ' $' + formatPrice(ctx.raw) }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(26,18,8,0.05)' },
            ticks: { color: '#7a6b52', maxTicksLimit: 8, font: { family: 'IBM Plex Mono', size: 10 } }
          },
          y: {
            grid: { color: 'rgba(26,18,8,0.05)' },
            ticks: { color: '#7a6b52', font: { family: 'IBM Plex Mono', size: 10 }, callback: v => '$' + formatPrice(v) },
            position: 'right'
          }
        }
      }
    });
  } catch(e) {}
}

function switchChart(coinId, days, btn) {
  document.querySelectorAll('.cbt').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadChart(coinId, days);
}

// News
function loadNews(coinName) {
  const c = document.getElementById('newsList');
  if (!c) return;
  const items = [
    { icon: '📈', title: `${coinName} price action draws attention from retail and institutional investors`, time: '2 hrs ago' },
    { icon: '🔍', title: `Analysts weigh in on ${coinName} support levels ahead of key market data`, time: '5 hrs ago' },
    { icon: '💼', title: `${coinName} trading volume climbs as broader crypto market sees renewed interest`, time: '9 hrs ago' },
    { icon: '🌐', title: `Developer activity on ${coinName} network up 14% month-over-month`, time: '1 day ago' },
    { icon: '📰', title: `Market outlook: Where does ${coinName} stand heading into the next quarter?`, time: '1 day ago' },
  ];
  c.innerHTML = items.map(n => `
    <div class="news-item">
      <div class="ni-icon">${n.icon}</div>
      <div>
        <div class="ni-title">${n.title}</div>
        <div class="ni-meta">${n.time} · CryptoVerse</div>
      </div>
    </div>
  `).join('');
}

// Favorites
function toggleFav(id, name) {
  if (!currentUser) return;
  if (!currentUser.favs) currentUser.favs = [];
  const idx = currentUser.favs.indexOf(id);
  if (idx === -1) {
    currentUser.favs.push(id);
    showToast(`Added ${name} to watchlist`);
  } else {
    currentUser.favs.splice(idx, 1);
    showToast(`Removed ${name} from watchlist`);
  }
  persistCurrentUser();
  const btn = document.getElementById('favBtn');
  if (btn) {
    const isFav = currentUser.favs.includes(id);
    btn.textContent = isFav ? '★ Saved' : '☆ Save';
    btn.className = 'fav-btn ' + (isFav ? 'saved' : '');
  }
}

function persistCurrentUser() {
  setSession(currentUser);
  const users = getUsers();
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx !== -1) {
    users[idx] = currentUser;
    saveUsers(users);
  }
}

// Profile Modal
function openProfile() {
  document.getElementById('pf-name').value = currentUser?.name || '';
  document.getElementById('pf-email').value = currentUser?.email || '';
  renderFavChips();
  document.getElementById('profileModal').classList.add('open');
}

function closeProfile() {
  document.getElementById('profileModal').classList.remove('open');
}

function saveProfileData() {
  if (!currentUser) return;
  currentUser.name = document.getElementById('pf-name').value.trim() || currentUser.name;
  persistCurrentUser();
  updateNavUser();
  showToast('Profile updated');
  closeProfile();
}

function renderFavChips() {
  const el = document.getElementById('favChips');
  if (!currentUser?.favs?.length) {
    el.innerHTML = '<span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--muted);">No saved coins yet</span>';
    return;
  }
  el.innerHTML = currentUser.favs.map(id => `
    <div class="fav-chip">${id} <button onclick="removeFav('${id}')">✕</button></div>
  `).join('');
}

function removeFav(id) {
  if (!currentUser) return;
  currentUser.favs = currentUser.favs.filter(f => f !== id);
  persistCurrentUser();
  renderFavChips();
}

// Toast
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// Helpers
function formatPrice(n) {
  if (n == null) return 'N/A';
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (n >= 1) return n.toFixed(2);
  if (n >= 0.01) return n.toFixed(4);
  return n.toFixed(8);
}

function formatCap(n) {
  if (n == null) return 'N/A';
  if (n >= 1e12) return (n/1e12).toFixed(2) + 'T';
  if (n >= 1e9) return (n/1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n/1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n/1e3).toFixed(1) + 'K';
  return n.toFixed(0);
}


//  INIT
if (currentUser) {
  enterApp();
}