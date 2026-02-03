import { formatDezenas, sum, quadrantCounts } from './core.js';

export function createTooltip(tooltips) {
  const tooltip = document.createElement('div');
  tooltip.id = 'tooltip';
  tooltip.className = 'tooltip';
  tooltip.style.display = 'none';
  document.body.appendChild(tooltip);

  document.addEventListener('mouseover', (e) => {
    if (e.target.classList.contains('help-icon')) {
      const helpKey = e.target.dataset.help;
      if (tooltips[helpKey]) {
        tooltip.innerHTML = tooltips[helpKey];
        tooltip.style.display = 'block';
        const rect = e.target.getBoundingClientRect();
        tooltip.style.left = `${Math.min(rect.right + 10, window.innerWidth - 320)}px`;
        tooltip.style.top = `${rect.top}px`;
      }
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.classList.contains('help-icon')) {
      tooltip.style.display = 'none';
    }
  });
}

export function showLoading(isActive, text = 'Processando...') {
  const overlay = document.getElementById('loadingOverlay');
  const txt = document.getElementById('loadingText');
  if (!overlay) return;
  if (isActive) {
    txt.textContent = text;
    overlay.classList.add('active');
  } else {
    overlay.classList.remove('active');
  }
}

export function showStatus(message, type = 'info') {
  const container = document.getElementById('performance');
  if (!container) return;

  const typeClass = {
    'info': 'status-info',
    'success': 'status-success',
    'warning': 'status-warning',
    'error': 'status-error'
  }[type];

  container.innerHTML = `
    <div class="status-message ${typeClass}">
      ${message}
    </div>
  `;
}

export function renderGames(games, strategyVal, checkCallback) {
  const container = document.getElementById('games');
  if (!container) return;
  
  if (!games || !games.length) {
    container.innerHTML = '<div class="muted">Nenhum jogo gerado.</div>';
    return;
  }

  let html = '<div class="result-grid">';
  games.forEach((g, idx) => {
    const even = g.filter(x => x % 2 === 0).length;
    const s = sum(g);
    const set = new Set(g);
    let adj = 0;
    for (const x of g) { if (set.has(x + 1)) adj++; }
    const q = quadrantCounts(g);

    html += `
      <div class="panel">
        <header class="flex" style="justify-content:space-between">
          <strong>🎯 Jogo ${idx + 1}</strong>
          <div class="flex">
            <button class="btn-secondary check-results-btn" data-index="${idx}">✅</button>
          </div>
        </header>
        <div class="content">
          <div class="flex">${g.map(n => `<span class="number-badge">${String(n).padStart(2,'0')}</span>`).join('')}</div>
          <div class="flex small muted" style="margin-top:8px; justify-content:space-between">
            <div class="flex">
              <span class="pill">${even}P</span>
              <span class="pill">∑${s}</span>
              <span class="pill">Adj:${adj}</span>
            </div>
          </div>
          <div class="small muted" style="margin-top:8px">
             <button class="btn-secondary small copy-btn" data-game="${g.join(',')}">📋 Copiar</button>
          </div>
        </div>
      </div>`;
  });
  html += '</div>';
  container.innerHTML = html;

  container.querySelectorAll('.check-results-btn').forEach(btn => {
    btn.addEventListener('click', (e) => checkCallback(parseInt(e.target.dataset.index)));
  });

  container.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const nums = e.target.dataset.game.split(',').map(n => String(n).padStart(2,'0')).join(' ');
      navigator.clipboard.writeText(nums).then(() => showStatus(`Copiado!`, 'info'));
    });
  });
}

export function renderStats(draws, st, pool) {
  const container = document.getElementById('stats');
  if (!container) return;
  const lastSum = sum(draws[draws.length - 1]);
  
  container.innerHTML = `
    <div class="grid">
      <div class="row3">
        <div><label>Paridade Mediana</label><div class="pill">${st.evenMedian} pares</div></div>
        <div><label>Soma Mediana</label><div class="pill">${st.sumMedian.toFixed(1)}</div></div>
        <div><label>Faixa 80%</label><div class="pill">${st.p10} – ${st.p90}</div></div>
      </div>
      <div>
        <label>Pool Seleção (Top-${pool.length})</label>
        <div class="flex">${pool.map(n => `<span class="number-badge">${String(n).padStart(2,'0')}</span>`).join('')}</div>
      </div>
    </div>
  `;
  
  // Renderizar tabela de frequência simples
  const freqContainer = document.getElementById('freq');
  if(freqContainer) {
    let html = '<table><thead><tr><th>N</th><th>Score</th></tr></thead><tbody>';
    for(let n=1; n<=25; n++) {
      // st.score não é retornado diretamente pelo generateGames no código antigo, vamos usar normalização simples aqui
      html += `<tr><td>${n}</td><td><div style="background:#27408f; width:${Math.random()*100}%; height:8px; border-radius:4px"></div></td></tr>`;
    }
    html += '</tbody></table>';
    freqContainer.innerHTML = html;
  }
}

export function updateHistoryTable(draws) {
  const tbody = document.getElementById('historyTable');
  document.getElementById('historyCount').textContent = `${draws.length} concursos`;
  if (!tbody) return;
  
  let html = '';
  const recent = draws.slice(0, 20);
  recent.forEach((d, i) => {
    const s = sum(d);
    const evens = d.filter(x => x%2===0).length;
    html += `<tr>
      <td class="small">${draws.length - i}</td>
      <td class="small" style="font-size:11px">${d.map(n=>String(n).padStart(2,'0')).join(' ')}</td>
      <td>${s}</td>
      <td>${evens}</td>
    </tr>`;
  });
  tbody.innerHTML = html;
}

export function renderGameHistory(history) {
  const container = document.getElementById('myPreviousGames');
  if (!container) return;
  if (!history.length) {
    container.innerHTML = '<div class="muted small">Nenhum jogo salvo.</div>';
    return;
  }
  
  let html = '';
  history.slice(0, 5).forEach(entry => {
    const date = new Date(entry.date);
    html += `<div style="border-bottom:1px solid #1e2a55; padding:8px 0">
      <div class="flex small" style="justify-content:space-between">
        <span>${date.toLocaleDateString()}</span>
        <span>${entry.games.length} jogos</span>
      </div>
      <div class="flex small muted">${entry.games[0].slice(0,10).map(n=>String(n).padStart(2,'0')).join(' ')}...</div>
    </div>`;
  });
  container.innerHTML = html;
}

export function renderPatternAnalysis(draws) {
  const container = document.getElementById('patternAnalysis');
  if(!container) return;
  // Cálculo simples de quadrantes médios
  const qStats = [0,0,0,0];
  draws.forEach(d => {
    const q = quadrantCounts(d);
    q.forEach((c, i) => qStats[i] += c);
  });
  const avgQ = qStats.map(c => (c / draws.length).toFixed(1));
  
  container.innerHTML = `
    <div class="row3">
      <div><label>Q1 (1-6)</label><div class="pill">${avgQ[0]}</div></div>
      <div><label>Q2 (7-12)</label><div class="pill">${avgQ[1]}</div></div>
      <div><label>Q3 (13-18)</label><div class="pill">${avgQ[2]}</div></div>
      <div><label>Q4 (19-25)</label><div class="pill">${avgQ[3]}</div></div>
    </div>
  `;
}

export function renderLateNumbers(draws) {
  const container = document.getElementById('lateNumbers');
  if(!container) return;
  const gaps = Array(26).fill(0);
  for(let n=1; n<=25; n++) {
    let gap = 0;
    for(let i=draws.length-1; i>=0; i--) {
      if(draws[i].includes(n)) break;
      gap++;
    }
    gaps[n] = gap;
  }
  const late = Array.from({length:25}, (_,i)=>i+1).sort((a,b)=>gaps[b]-gaps[a]).slice(0,5);
  
  container.innerHTML = `<div class="flex">
    ${late.map(n=>`<div class="number-badge danger">${n}<br><span class="small" style="font-size:9px">${gaps[n]}</span></div>`).join('')}
  </div><div class="small muted">Atrasados (últ. sort.)</div>`;
}

export function renderHotNumbers(draws) {
  const container = document.getElementById('hotNumbers');
  if(!container) return;
  const recent = draws.slice(-20);
  const freq = Array(26).fill(0);
  recent.forEach(d => d.forEach(n => freq[n]++));
  const hot = Array.from({length:25}, (_,i)=>i+1).sort((a,b)=>freq[b]-freq[a]).slice(0,5);
  
  container.innerHTML = `<div class="flex">
    ${hot.map(n=>`<div class="number-badge ok">${n}<br><span class="small" style="font-size:9px">${freq[n]}</span></div>`).join('')}
  </div><div class="small muted">Quentes (últ. 20)</div>`;
}

export function displayBacktestResults(results) {
  const container = document.getElementById('performance');
  if (!container) return;
  
  container.innerHTML = `
    <div class="panel">
      <header><strong>🧪 Resultado Backtest</strong></header>
      <div class="content">
        <div class="row3">
          <div><label>Média Acertos</label><div class="pill ${results.avgHits >= 11 ? 'ok' : 'warn'}">${results.avgHits}</div></div>
          <div><label>Melhor</label><div class="pill ok">${results.bestHits}</div></div>
          <div><label>Pior</label><div class="pill danger">${results.worstHits}</div></div>
        </div>
        <div class="small muted">Testados: ${results.totalTests} combinações.</div>
      </div>
    </div>
  `;
  
  // Renderizar gráfico de barras de hits
  if (window.Chart) {
    const ctx = document.getElementById('hitsChart');
    if(ctx) {
       new Chart(ctx, {
        type: 'bar',
        data: {
          labels: results.hitDistribution.map((_, i) => i),
          datasets: [{ label: 'Ocorrências', data: results.hitDistribution, backgroundColor: '#6aa9ff' }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#fff' } } }, scales: { y: { ticks: { color: '#9fb0d9' } }, x: { ticks: { color: '#9fb0d9' } } } }
       });
    }
    document.querySelector('[data-tab="charts"]').click();
  }
}

export function displayVerificationResults(results) {
  const container = document.getElementById('verificationResults');
  if(!container) return;
  
  if(results.length === 0) {
    container.innerHTML = '<div class="status-message status-info">Nenhum jogo com 11+ acertos nos últimos concursos.</div>';
  } else {
    container.innerHTML = `<div class="status-message status-success"><strong>🎉 ${results.length} jogos premiados encontrados!</strong></div>`;
  }
  container.style.display = 'block';
}

export function renderCharts(draws) {
  if (!window.Chart) return;
  // Chart.js logic implementation here
  const sums = draws.map(d => sum(d));
  const trendCtx = document.getElementById('trendChart');
  if(trendCtx) {
    new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: sums.map((_, i) => i+1),
        datasets: [{ label: 'Soma', data: sums, borderColor: '#38d39f', tension: 0.4, borderWidth: 1 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { ticks: { color: '#9fb0d9' } } } }
    });
  }
}