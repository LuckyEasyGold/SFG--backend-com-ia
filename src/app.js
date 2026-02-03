import * as Core from './modules/core.js';
import * as API from './modules/api.js';
import * as DOM from './modules/dom.js';

// --- Estado Global ---
let state = {
  draws: [],
  generatedGames: [],
  apiStatus: 'online'
};

// --- Textos de Ajuda (Tooltips) ---
const tooltips = {
  'estrategia': '<strong>⚖️ Equilibrada:</strong> 60% freq, 40% recência.<br><strong>🔥 Conservadora:</strong> Foco em quentes.<br><strong>⏰ Corretiva:</strong> Foco em atrasados.',
  'pool-size': 'Quantos números considerar no pool de seleção.',
  'num-jogos': 'Quantidade de combinações a serem geradas.'
};

// --- Inicialização ---
export async function init() {
  renderHTML(); 
  
  // Tenta carregar do arquivo database.json primeiro, depois sincroniza com API
  await loadFromServerOrStorage();
  
  setupEventListeners();
  setupTabs();
  setupTooltips();
  
  // Se ainda não tiver dados (primeira execução sem arquivo), busca da API
  if (state.draws.length < 50) {
    setTimeout(() => handleFetch(), 1000);
  }
}

// --- Renderização da Estrutura HTML ---
function renderHTML() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <header>
      <h1>SFG PRO — Gerador Inteligente</h1>
      <div class="flex small muted">
        <span>API Real (Heroku) • Database JSON • Backtest • Charts</span>
        <span id="apiStatus" class="api-status api-online">● API Online</span>
      </div>
    </header>

    <main>
      <!-- Coluna Esquerda: Configuração e Dados -->
      <section class="panel">
        <header class="flex" style="justify-content:space-between">
          <strong>Dados dos Concursos</strong>
          <span id="contestCount" class="small muted">0 concursos</span>
        </header>
        <div class="content grid">
          
          <!-- Tabs de Dados -->
          <div class="tabs">
            <button class="tab-btn active" data-tab="auto">Auto (API)</button>
            <button class="tab-btn" data-tab="manual">Manual/CSV</button>
            <button class="tab-btn" data-tab="backtest">Teste (Backtest)</button>
          </div>

          <!-- Tab Auto: API do Heroku -->
          <div id="tab-auto" class="tab-content active">
            <div class="status-message status-info">
              <strong>🔄 Conexão Automática (Heroku)</strong> Dados da Loterias API REST.
            </div>
            <div class="row">
              <div>
                <label>Concursos a buscar</label>
                <select id="apiCount">
                  <option value="50">50 últimos</option>
                  <option value="100" selected>100 últimos</option>
                  <option value="200">200 últimos</option>
                  <option value="500">500 (Lento)</option>
                </select>
              </div>
              <div>
                <label>Fonte de Dados</label>
                <input type="text" value="Loterias API (Heroku)" disabled style="opacity:0.7; background:#0b1020;" />
              </div>
            </div>
            <button class="btn btn-success" id="btnFetch">🔄 Carregar Dados da API</button>
            <div class="row">
              <button class="btn btn-secondary" id="btnUpdateLatest">⚡ Atualizar Último</button>
              <button class="btn btn-secondary" id="btnCheckGames">✅ Verificar Jogos</button>
            </div>
            <div class="small muted foot" id="lastUpdateInfo">Aguardando dados...</div>
          </div>

          <!-- Tab Manual: CSV e JSON -->
          <div id="tab-manual" class="tab-content">
            <div class="status-message status-warning">
              <strong>📁 Modo Manual / Importação</strong> Carregar CSV, JSON ou Banco de Dados.
            </div>
            
            <label>Resultados (15 números por linha)</label>
            <textarea id="drawsInput" placeholder="Ex: 1 2 3 ... 15\n2 4 6 ... 30"></textarea>
            
            <div class="row">
              <div>
                <label>Importar CSV</label>
                <input id="csvFile" type="file" accept=".csv,.txt" />
              </div>
              <div>
                <label>Importar JSON</label>
                <input id="jsonFile" type="file" accept=".json" />
              </div>
            </div>

            <div class="row">
               <button class="btn btn-secondary" id="btnLoadExample">Exemplo (100)</button>
               <button class="btn btn-secondary" id="btnExportJSON">📥 Exportar JSON (Backup)</button>
            </div>
            
            <div class="row">
               <button class="btn btn-secondary" id="btnSaveLocal">💾 Salvar Cache</button>
               <button class="btn btn-secondary" id="btnLoadLocal">📂 Restaurar Cache</button>
            </div>
          </div>

          <!-- Tab Backtest -->
          <div id="tab-backtest" class="tab-content">
            <div class="status-message status-info">
              <strong>🧪 Teste Retrospectivo</strong> Validar estratégia no histórico.
            </div>
            <div class="row">
              <div>
                <label>Concursos para teste</label>
                <input id="backtestSize" type="number" value="20" min="5" max="100" />
              </div>
              <div>
                <label>Estratégia</label>
                <select id="backtestStrategy">
                  <option value="balanced">Equilibrada</option>
                  <option value="conservative">Conservadora</option>
                  <option value="corrective">Corretiva</option>
                  <option value="random">Aleatória</option>
                </select>
              </div>
            </div>
            <div class="row">
              <div>
                <label>Jogos por teste</label>
                <input id="backtestGames" type="number" value="5" min="1" max="10" />
              </div>
              <div>
                <label>Execuções</label>
                <select id="backtestRuns">
                  <option value="1">1 vez</option>
                  <option value="5" selected>5 vezes</option>
                  <option value="10">10 vezes</option>
                </select>
              </div>
            </div>
            <button class="btn btn-warning" id="btnRunBacktest">🧪 Executar Teste</button>
          </div>

          <!-- Parâmetros da Geração -->
          <div class="panel">
            <header><strong>⚙️ Parâmetros</strong></header>
            <div class="content grid">
              <label>
                Estratégia 
                <span class="help-icon" data-help="estrategia">?</span>
              </label>
              <select id="strategy">
                <option value="balanced">⚖️ Equilibrada</option>
                <option value="conservative">🔥 Conservadora</option>
                <option value="corrective">⏰ Corretiva</option>
                <option value="random">🎲 Aleatória</option>
              </select>
              
              <div class="row3">
                <div>
                  <label>Jogos</label>
                  <input id="numJogos" type="number" value="5" min="1" max="20">
                </div>
                <div>
                  <label>Pool Size</label>
                  <input id="poolSize" type="number" value="18" min="15" max="25">
                </div>
                <div>
                  <label>Amostras</label>
                  <input id="numSamples" type="number" value="4000" min="500" max="10000">
                </div>
              </div>

              <div class="row3">
                 <div>
                   <label>Alpha Recência</label>
                   <input id="alpha" type="number" step="0.001" value="0.995" min="0.98" max="0.999">
                 </div>
                 <div>
                   <label>Limite Jaccard</label>
                   <input id="jacLimit" type="number" step="0.05" value="0.8" min="0.3" max="0.95">
                 </div>
                 <div>
                   <label>Seed (Opcional)</label>
                   <input id="seed" type="text" placeholder="Ex: 123">
                 </div>
              </div>

              <div class="row">
                 <div>
                   <label>Peso Freq</label>
                   <input id="weightFreq" type="range" min="0" max="100" value="60">
                 </div>
                 <div>
                   <label>Peso Rec</label>
                   <input id="weightRec" type="range" min="0" max="100" value="40">
                 </div>
              </div>
            </div>
          </div>

          <button class="btn" id="btnGenerate">🎯 Gerar Jogos Inteligentes</button>
          <div id="performance"></div>
        </div>
      </section>

      <!-- Coluna Direita: Resultados e Análise -->
      <section class="panel">
        <header class="flex" style="justify-content:space-between">
          <strong>📊 Resultados e Análise</strong>
          <div class="flex small">
            <button class="btn btn-secondary" id="btnDownloadCSV">📥 CSV</button>
            <button class="btn btn-secondary" id="btnShowCharts">📈 Gráficos</button>
            <button class="btn btn-secondary" id="btnClearResults">🗑️ Limpar</button>
          </div>
        </header>
        
        <div class="content grid" id="results">
          <div id="performance"></div>
          <div id="verificationResults" style="display:none"></div>
          <div id="games"></div>

          <!-- Abas de Análise -->
          <div class="tabs">
            <button class="tab-btn active" data-tab="stats">📊 Estatísticas</button>
            <button class="tab-btn" data-tab="charts">📈 Gráficos</button>
            <button class="tab-btn" data-tab="analysis">🔍 Análise</button>
            <button class="tab-btn" data-tab="history">📜 Histórico</button>
          </div>

          <!-- Conteúdo das Abas -->
          <div id="tab-stats" class="tab-content active">
            <div class="panel">
              <header><strong>Resumo Estatístico</strong></header>
              <div class="content" id="stats"></div>
            </div>
            <div class="panel">
              <header><strong>Frequência (1–25)</strong></header>
              <div class="content" id="freq"></div>
            </div>
          </div>

          <div id="tab-charts" class="tab-content">
            <div class="panel">
              <header><strong>Frequência</strong></header>
              <div class="content"><div class="chart-container"><canvas id="freqChart"></canvas></div></div>
            </div>
            <div class="panel">
              <header><strong>Tendência (Soma)</strong></header>
              <div class="content"><div class="chart-container"><canvas id="trendChart"></canvas></div></div>
            </div>
            <div class="panel">
              <header><strong>Distribuição Acertos</strong></header>
              <div class="content"><div class="chart-container"><canvas id="hitsChart"></canvas></div></div>
            </div>
          </div>

          <div id="tab-analysis" class="tab-content">
            <div class="panel">
              <header><strong>Padrões</strong></header>
              <div class="content" id="patternAnalysis"></div>
            </div>
            <div class="panel">
              <header><strong>Atrasados</strong></header>
              <div class="content" id="lateNumbers"></div>
            </div>
            <div class="panel">
              <header><strong>Quentes</strong></header>
              <div class="content" id="hotNumbers"></div>
            </div>
          </div>

          <div id="tab-history" class="tab-content">
            <div class="panel">
              <header class="flex" style="justify-content:space-between">
                <strong>Últimos Concursos</strong>
                <span class="small muted" id="historyCount">0</span>
              </header>
              <div class="content">
                <div style="max-height:300px; overflow-y:auto">
                  <table class="compact-table">
                    <thead>
                      <tr><th>Conc.</th><th>Números</th><th>Soma</th><th>Pares</th></tr>
                    </thead>
                    <tbody id="historyTable"></tbody>
                  </table>
                </div>
              </div>
            </div>
            <div class="panel">
              <header><strong>Meus Jogos Anteriores</strong></header>
              <div class="content" id="myPreviousGames"></div>
            </div>
          </div>

        </div>
      </section>
    </main>

    <div id="loadingOverlay" class="loading">
      <div class="spinner"></div>
      <div id="loadingText">Processando...</div>
    </div>
  `;
}

// --- Lógica de Carregamento (JSON do Servidor + Sincronização) ---

async function loadFromServerOrStorage() {
  // 1. Tenta carregar o arquivo database.json do servidor (Vite)
  try {
    const response = await fetch('/database.json?t=' + new Date().getTime()); // Cache buster
    
    if (response.ok) {
      const jsonData = await response.json();
      
      // 2. Processa o formato específico do seu JSON (Bola1...Bola15)
      const processedDraws = jsonData.map(item => {
        const nums = [];
        // Tenta pegar as 15 bolas
        for (let i = 1; i <= 15; i++) {
          // Tenta Bola1, Bola 1, dezenas[0] etc
          let val = item[`Bola${i}`];
          if (val === undefined) val = item[`Bola ${i}`];
          if (val !== undefined) {
            nums.push(parseInt(val, 10));
          }
        }
        // Se não achou formato Bola, tenta ver se tem dezenas (API Heroku)
        if (nums.length === 0 && item.dezenas) {
           return item.dezenas.map(n => parseInt(n));
        }
        return nums;
      }).filter(d => d.length >= 15); // Filtra linhas quebradas

      if (processedDraws.length > 0) {
        state.draws = processedDraws.sort((a,b) => a.join('') - b.join('')); // Ordena basicamente
        // Se precisar de ordenação cronológica real, precisaria ler o "Concurso" do JSON
        // O array do JSON parece estar em ordem, mas vamos garantir:
        if(jsonData[0] && jsonData[0].Concurso) {
           state.draws.sort((a,b) => {
              // Encontra o concurso correspondente
              // Isso é custoso O(N^2), mas ok no carregamento inicial
              // Assumindo que a ordem do array já está correta
              return 0; 
           });
        }

        console.log(`✅ Carregados ${state.draws.length} concursos do database.json.`);

        document.getElementById('drawsInput').value = state.draws
          .map(d => d.map(n => String(n).padStart(2, '0')).join(' '))
          .join('\n');
        
        updateCount();
        DOM.updateHistoryTable(state.draws);
        localStorage.setItem('sfg_draws', Core.formatDezenas(state.draws).join('\n'));
        document.getElementById('lastUpdateInfo').textContent = `Dados carregados do servidor.`;

        // 3. Sincroniza com API Heroku para ver se tem concurso novo
        await syncWithAPI();
        return;
      }
    }
  } catch (e) {
    console.warn('database.json não encontrado ou erro:', e);
    document.getElementById('lastUpdateInfo').textContent = 'Arquivo do servidor não encontrado.';
  }

  // Fallback se não tiver arquivo no servidor
  loadFromStorage();
}


// --- Sincronização com API Heroku (MELHORADA) ---
async function syncWithAPI() {
  console.log('📡 Iniciando tentativa de conexão com API Heroku...');
  DOM.showStatus('🔄 Conectando à API Heroku (verifique se carrega)...', 'info');
  
  try {
    // Tenta buscar o último
    const apiData = await API.fetchLatestDraw('lotofacil');
    
    console.log('✅ Dados recebidos da API:', apiData);
    
    if (!apiData || !apiData.concurso) {
       throw new Error("A API respondeu, mas veio vazia ou sem concurso.");
    }

    const latestApiNum = apiData.concurso;
    const latestApiDraw = apiData.numeros;

    // Verifica se já temos no estado atual
    const latestApiDrawString = latestApiDraw.join('-');
    const hasThisDraw = state.draws.some(d => d.join('-') === latestApiDrawString);

    console.log(`Último da API: ${latestApiNum}. Já temos na memória? ${hasThisDraw}`);

    if (!hasThisDraw) {
      console.log(`🎉 Novo concurso ${latestApiNum} encontrado! Adicionando...`);
      state.draws.push(latestApiDraw); // Adiciona no final
      
      // Atualiza UI
      document.getElementById('drawsInput').value = state.draws
        .map(d => d.map(n => String(n).padStart(2, '0')).join(' '))
        .join('\n');
      
      updateCount();
      DOM.updateHistoryTable(state.draws);
      
      // Salva cache
      localStorage.setItem('sfg_draws', Core.formatDezenas(state.draws).join('\n'));
      
      DOM.showStatus(`🎉 SUCESSO! Concurso ${latestApiNum} atualizado via API!`, 'success');
    } else {
      DOM.showStatus('✅ Banco de dados sincronizado (nada de novo).', 'success');
    }
  } catch (e) {
    // AQUI ESTÁ A MUDANÇA: O erro agora aparece na tela
    console.error('Erro Sync:', e);
    DOM.showStatus(`❌ ERRO NA API: ${e.message}`, 'error');
  }
}

function loadFromStorage() {
  const saved = localStorage.getItem('sfg_draws');
  if (saved) {
    state.draws = Core.parseDraws(saved);
    document.getElementById('drawsInput').value = saved;
    updateCount();
    const lastUp = localStorage.getItem('sfg_last_update');
    if(lastUp) document.getElementById('lastUpdateInfo').textContent = `Dados do Cache: ${new Date(lastUp).toLocaleDateString()}`;
    DOM.updateHistoryTable(state.draws);
  }
}

function saveToStorage() {
  localStorage.setItem('sfg_draws', Core.formatDezenas(state.draws).join('\n'));
  localStorage.setItem('sfg_last_update', new Date().toISOString());
}

function updateCount() {
  document.getElementById('contestCount').textContent = `${state.draws.length} concursos`;
}

// --- Handlers de Ação ---

async function handleFetch() {
  DOM.showLoading(true);
  try {
    const count = parseInt(document.getElementById('apiCount').value);
    const results = await API.fetchRecentDraws(count, 'lotofacil');
    
    if (results && results.length > 0) {
      state.draws = results.map(r => r.numeros);
      document.getElementById('drawsInput').value = state.draws.map(d => d.map(n => String(n).padStart(2,'0')).join(' ')).join('\n');
      saveToStorage();
      updateCount();
      DOM.updateHistoryTable(state.draws);
      DOM.showStatus(`✅ ${results.length} concursos carregados da API Heroku!`, 'success');
    } else {
      throw new Error("Nenhum resultado.");
    }
  } catch (err) {
    DOM.showStatus(`❌ Erro: ${err.message}`, 'error');
  } finally {
    DOM.showLoading(false);
  }
}

async function handleUpdateLatest() {
  DOM.showLoading(true, 'Atualizando...');
  try {
    const draw = await API.fetchLatestDraw('lotofacil');
    if (draw) {
      const currentText = document.getElementById('drawsInput').value;
      const newLine = Core.formatDezenas(draw.numeros);
      if (!currentText.includes(newLine)) {
         state.draws.push(draw.numeros);
         document.getElementById('drawsInput').value = state.draws.map(d => d.map(n => String(n).padStart(2,'0')).join(' ')).join('\n');
         saveToStorage();
         updateCount();
         DOM.updateHistoryTable(state.draws);
         DOM.showStatus(`✅ Concurso ${draw.concurso} adicionado!`, 'success');
      } else {
        DOM.showStatus('ℹ️ Atualizado.', 'info');
      }
    }
  } catch(e) {
    DOM.showStatus('Erro na atualização', 'error');
  } finally {
    DOM.showLoading(false);
  }
}

async function handleGenerate() {
  DOM.showLoading(true, 'Calculando...');
  setTimeout(async () => {
    try {
      state.draws = Core.parseDraws(document.getElementById('drawsInput').value);
      if (state.draws.length < 50) throw new Error("Mínimo 50 concursos.");
      updateCount();

      const params = {
        alpha: parseFloat(document.getElementById('alpha').value),
        poolSize: parseInt(document.getElementById('poolSize').value),
        numSamples: parseInt(document.getElementById('numSamples').value),
        numJogos: parseInt(document.getElementById('numJogos').value),
        jacLimit: parseFloat(document.getElementById('jacLimit').value),
        seed: document.getElementById('seed').value,
        strategy: document.getElementById('strategy').value,
        weightFreq: parseInt(document.getElementById('weightFreq').value),
        weightRec: parseInt(document.getElementById('weightRec').value)
      };

      const { sel, st, pool, score } = Core.generateGames(state.draws, params);
      state.generatedGames = sel;

      DOM.renderGames(sel, params.strategy, handleCheckGame);
      DOM.renderStats(state.draws, st, pool);
      DOM.renderPatternAnalysis(state.draws);
      DOM.renderLateNumbers(state.draws);
      DOM.renderHotNumbers(state.draws);
      DOM.updateHistoryTable(state.draws);
      DOM.showStatus('✅ Jogos gerados!', 'success');

      saveGeneratedGames(sel, params);

    } catch (err) {
      DOM.showStatus(`❌ Erro: ${err.message}`, 'error');
    } finally {
      DOM.showLoading(false);
    }
  }, 100);
}

async function handleBacktest() {
  DOM.showLoading(true, 'Backtesting...');
  setTimeout(() => {
    try {
      const size = parseInt(document.getElementById('backtestSize').value);
      const strat = document.getElementById('backtestStrategy').value;
      const games = parseInt(document.getElementById('backtestGames').value);
      const runs = parseInt(document.getElementById('backtestRuns').value);

      if (state.draws.length < 60) throw new Error("Precisa de 60+ concursos.");

      const results = Core.runBacktestSimulation(state.draws, size, strat, games, runs);
      DOM.displayBacktestResults(results);
    } catch (err) {
      DOM.showStatus(`Erro Backtest: ${err.message}`, 'error');
    } finally {
      DOM.showLoading(false);
    }
  }, 100);
}

function handleCheckGame(index) {
  const game = state.generatedGames[index];
  if(!game) return;
  const lastDraw = state.draws[0];
  if (lastDraw) {
    const hits = game.filter(n => lastDraw.includes(n)).length;
    DOM.showStatus(`Jogo ${index+1} vs Último: ${hits} acertos.`, hits >= 11 ? 'success' : 'info');
  }
}

async function handleCheckAllGames() {
  if (state.generatedGames.length === 0) {
    DOM.showStatus('Gere jogos primeiro.', 'info');
    return;
  }
  DOM.showLoading(true, 'Verificando...');
  try {
    const latestResults = await API.fetchRecentDraws(10, 'lotofacil');
    if(latestResults) {
       const verificationResults = [];
       latestResults.forEach(res => {
         state.generatedGames.forEach((game, idx) => {
           const hits = game.filter(n => res.numeros.includes(n)).length;
           if (hits >= 11) verificationResults.push({ idx, concurso: res.concurso, hits, game });
         });
       });
       DOM.displayVerificationResults(verificationResults);
    }
  } catch(e) {
    DOM.showStatus('Erro na verificação.', 'error');
  } finally {
    DOM.showLoading(false);
  }
}

function handleFileUpload(e) {
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    const text = evt.target.result;
    const draws = Core.parseDraws(text);
    if (draws.length > 0) {
      state.draws = draws;
      document.getElementById('drawsInput').value = text;
      updateCount();
      DOM.updateHistoryTable(draws);
      DOM.showStatus(`✅ ${draws.length} linhas importadas!`, 'success');
    } else {
      DOM.showStatus('❌ Nenhum jogo válido.', 'error');
    }
  };
  reader.readAsText(file);
}

function handleJsonImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const jsonContent = JSON.parse(evt.target.result);
      
      if (!jsonContent.data || !Array.isArray(jsonContent.data)) {
        throw new Error("Formato JSON inválido. Esperado: { data: [...] }");
      }
      const draws = jsonContent.data;
      const isValidFormat = draws.every(draw => Array.isArray(draw) || (draw.Concurso !== undefined));
      
      if (!isValidFormat) throw new Error("JSON não contém formato válido.");

      state.draws = draws.map(d => {
          if(Array.isArray(d)) return d;
          // Se for objeto estilo banco, tentar extrair Bola
          const nums = [];
          for(let i=1; i<=15; i++) {
              if(d[`Bola${i}`]) nums.push(parseInt(d[`Bola${i}`]));
          }
          return nums;
      }).filter(d => d.length >= 15);

      document.getElementById('drawsInput').value = state.draws.map(d => d.map(n => String(n).padStart(2,'0')).join(' ')).join('\n');
      saveToStorage();
      updateCount();
      DOM.updateHistoryTable(state.draws);
      DOM.showStatus(`✅ ${state.draws.length} concursos importados do banco!`, 'success');
    } catch (err) {
      console.error(err);
      DOM.showStatus(`❌ Erro JSON: ${err.message}`, 'error');
    }
    e.target.value = '';
  };
  reader.readAsText(file);
}

function handleJsonExport() {
  if (!state.draws.length) return DOM.showStatus('Sem dados para exportar.', 'warning');
  const dbExport = { appName: "SFG-Backend with IA", version: "1.0", exportDate: new Date().toISOString(), totalDraws: state.draws.length, data: state.draws };
  const dataStr = JSON.stringify(dbExport, null, 0);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sfg_database_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  DOM.showStatus('✅ JSON exportado!', 'success');
}

function handleDownloadCSV() {
  if (!state.generatedGames.length) return DOM.showStatus('Gere jogos primeiro.', 'info');
  let csv = 'Jogo;Dezenas;Estrategia;Pares;Soma\n';
  state.generatedGames.forEach((g, i) => {
    const even = g.filter(x=>x%2===0).length;
    csv += `${i+1};"${Core.formatDezenas(g)}";${document.getElementById('strategy').value};${even};${Core.sum(g)}\n`;
  });
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `jogos_sfg_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  DOM.showStatus('✅ CSV baixado.', 'success');
}

function saveGeneratedGames(games, params) {
  const history = JSON.parse(localStorage.getItem('sfg_game_history') || '[]');
  history.unshift({ date: new Date(), games, params });
  if (history.length > 20) history.pop();
  localStorage.setItem('sfg_game_history', JSON.stringify(history));
  DOM.renderGameHistory(history);
}

// --- Setup de UI ---
function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.target;
      const tabId = target.dataset.tab;
      
      // Identifica o container pai para mudar só as tabs daquela coluna
      const parentContainer = target.closest('.panel'); 

      parentContainer.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      
      // Encontra o conteúdo associado. No meu HTML, as tabs estão numa div e os conteúdos irmãos
      // Para simplificar, vamos procurar pelo ID global `tab-X`
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      const targetContent = document.getElementById(`tab-${tabId}`);
      if(targetContent) targetContent.classList.add('active');
      
      target.classList.add('active');
    });
  });
}

function setupTooltips() {
  DOM.createTooltip(tooltips);
}

function setupEventListeners() {
  document.getElementById('btnFetch')?.addEventListener('click', handleFetch);
  document.getElementById('btnGenerate')?.addEventListener('click', handleGenerate);
  document.getElementById('btnRunBacktest')?.addEventListener('click', handleBacktest);
  document.getElementById('btnCheckGames')?.addEventListener('click', handleCheckAllGames);
  document.getElementById('btnUpdateLatest')?.addEventListener('click', handleUpdateLatest);
  document.getElementById('btnDownloadCSV')?.addEventListener('click', handleDownloadCSV);
  document.getElementById('btnSaveLocal')?.addEventListener('click', saveToStorage);
  document.getElementById('btnLoadLocal')?.addEventListener('click', loadFromStorage);
  document.getElementById('csvFile')?.addEventListener('change', handleFileUpload);
  
  // JSON Actions
  const jsonInput = document.getElementById('jsonFile');
  if(jsonInput) jsonInput.addEventListener('change', handleJsonImport);
  document.getElementById('btnExportJSON')?.addEventListener('click', handleJsonExport);

  document.getElementById('btnLoadExample')?.addEventListener('click', () => {
    const ex = [];
    for(let i=0; i<100; i++) {
      const s = new Set();
      while(s.size < 15) s.add(Math.floor(Math.random()*25)+1);
      ex.push(Array.from(s).sort((a,b)=>a-b));
    }
    state.draws = ex;
    document.getElementById('drawsInput').value = ex.map(d => d.map(n => String(n).padStart(2,'0')).join(' ')).join('\n');
    updateCount();
    DOM.updateHistoryTable(ex);
    DOM.showStatus('Exemplo carregado.', 'info');
  });

  document.getElementById('btnShowCharts')?.addEventListener('click', () => {
    document.querySelector('[data-tab="charts"]').click();
    DOM.renderCharts(state.draws); 
  });

  document.getElementById('btnClearResults')?.addEventListener('click', () => {
    document.getElementById('games').innerHTML = '';
    DOM.showStatus('Resultados limpos.', 'info');
  });

  // Sliders Sync
  const wf = document.getElementById('weightFreq');
  const wr = document.getElementById('weightRec');
  if(wf && wr) {
    wf.addEventListener('input', () => { wr.value = 100 - wf.value; });
    wr.addEventListener('input', () => { wf.value = 100 - wr.value; });
  }

  DOM.renderGameHistory(JSON.parse(localStorage.getItem('sfg_game_history') || '[]'));
}