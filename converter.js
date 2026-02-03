// converter.js
const fs = require('fs');

const inputFileName = 'lotofacil.csv';
const outputFileName = 'public/database.json';

console.log('Lendo CSV...');
const csvContent = fs.readFileSync(inputFileName, 'utf8');

const lines = csvContent.split(/\r?\n/);
const draws = [];

lines.forEach(line => {
  const trimmedLine = line.trim();
  if (!trimmedLine) return;

  // Tenta separar por espaço, vírgula ou ponto e vírgula
  const parts = trimmedLine.split(/[\s,;]+/);
  const numbers = [];
  
  parts.forEach(part => {
    const num = parseInt(part, 10);
    if (!isNaN(num) && num >= 1 && num <= 25) {
      numbers.push(num);
    }
  });

  if (numbers.length >= 15) {
    // Garante que tem 15 números e ordena
    draws.push(numbers.slice(0, 15).sort((a, b) => a - b));
  }
});

const jsonOutput = {
  meta: {
    generatedAt: new Date().toISOString(),
    totalDraws: draws.length
  },
  data: draws
};

fs.writeFileSync(outputFileName, JSON.stringify(jsonOutput, null, 0)); // Minificado para ficar leve

console.log(`✅ Sucesso! ${draws.length} concursos salvos em ${outputFileName}`);