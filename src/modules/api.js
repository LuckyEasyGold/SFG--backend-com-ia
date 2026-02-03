// src/modules/api.js

const BASE_URL = 'https://loteriascaixa-api.herokuapp.com/api';

// Configuração da API Principal (Heroku)
const HEROKU_ADAPTER = {
  name: 'Loterias API (Heroku)',
  baseUrl: BASE_URL,
  
  // Transforma o formato da API (dezenas como String) para nosso formato (Inteiros)
  transform: (data) => {
    if (!data) return null;
    
    // A API retorna: { concurso: 1234, dezenas: ["01", "02"...], data: "..." }
    const numeros = data.dezenas ? data.dezenas.map(d => parseInt(d)) : [];
    
    return {
      concurso: data.concurso,
      numeros: numeros.sort((a, b) => a - b), // Garante ordem crescente
      data: data.data
    };
  }
};

/**
 * Busca o ÚLTIMO concurso disponível.
 * @param {string} lotteryType - Ex: 'lotofacil', 'megasena', 'quina'
 */
export async function fetchLatestDraw(lotteryType = 'lotofacil') {
  try {
    const url = `${HEROKU_ADAPTER.baseUrl}/${lotteryType}/latest`;
    const response = await fetch(url);
    
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    
    const data = await response.json();
    return HEROKU_ADAPTER.transform(data);
    
  } catch (error) {
    console.error('Erro ao buscar último resultado:', error);
    throw error;
  }
}

/**
 * Busca TODOS os concursos disponíveis na API.
 * Útil para gerar um novo banco de dados do zero.
 * @param {string} lotteryType - Ex: 'lotofacil'
 */
export async function fetchAllDraws(lotteryType = 'lotofacil') {
  try {
    const url = `${HEROKU_ADAPTER.baseUrl}/${lotteryType}`;
    const response = await fetch(url);
    
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    
    const data = await response.json();
    
    // A API retorna um array de objetos.
    // Mapeamos cada objeto para nosso formato.
    // Nota: A API geralmente já retorna ordenado (recente primeiro ou antigo primeiro),
    // vamos garantir ordem cronológica (antigo -> recente) para o banco de dados.
    const draws = data.map(item => HEROKU_ADAPTER.transform(item)).filter(d => d !== null);
    
    // A API geralmente retorna do mais recente para o mais antigo, vamos inverter para banco
    // Se vier ordenado do mais antigo, não precisa inverter.
    // Para garantir, vamos ordenar pelo número do concurso.
    return draws.sort((a, b) => a.concurso - b.concurso);
    
  } catch (error) {
    console.error('Erro ao buscar todos os resultados:', error);
    throw error;
  }
}

/**
 * Busca um número X de resultados mais recentes.
 * @param {number} count 
 * @param {string} lotteryType 
 */
export async function fetchRecentDraws(count = 100, lotteryType = 'lotofacil') {
  // Como a API não tem um parâmetro "limit", buscamos todos e cortamos.
  // Para a Lotofácil (3200+ itens), pode ser um pouco pesado na primeira vez,
  // mas depois o navegador cacheia.
  const allDraws = await fetchAllDraws(lotteryType);
  return allDraws.slice(-count); // Retorna os últimos X concursos
}

// Função de compatibilidade com o nome antigo (usada pelo sync)
export async function fetchLatestConcursoNumber() {
  try {
    const latest = await fetchLatestDraw('lotofacil');
    return latest ? latest.concurso : 0;
  } catch (e) { return 0; }
}