// Registro das respostas no próprio aparelho (localStorage).
// Guarda apenas: número do participante, momento, respostas e acertos.
// Nenhum nome ou dado pessoal é coletado.
const STORAGE_KEY = 'oficina-seguranca-digital.records';

function loadRecords(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const records = raw ? JSON.parse(raw) : [];
    return Array.isArray(records) ? records : [];
  } catch (e) {
    return [];
  }
}

function saveRecord(storage, record) {
  const records = loadRecords(storage).filter(
    (r) => !(r.participant === record.participant && r.moment === record.moment)
  );
  records.push(record);
  storage.setItem(STORAGE_KEY, JSON.stringify(records));
  return records;
}

function clearRecords(storage) {
  storage.removeItem(STORAGE_KEY);
}

function nextParticipant(records) {
  const numbers = records.filter((r) => r.moment === 'before').map((r) => r.participant);
  return numbers.length ? Math.max(...numbers) + 1 : 1;
}

// Participantes que responderam "antes" e ainda não responderam "depois".
function pendingAfter(records) {
  const done = new Set(records.filter((r) => r.moment === 'after').map((r) => r.participant));
  return records
    .filter((r) => r.moment === 'before' && !done.has(r.participant))
    .map((r) => r.participant)
    .sort((a, b) => a - b);
}

function scoreAnswers(questions, answers) {
  return questions.reduce((total, q, i) => total + (answers[i] === q.answer ? 1 : 0), 0);
}

function buildSummary(records) {
  const byParticipant = new Map();
  records.forEach((r) => {
    const row = byParticipant.get(r.participant) || { participant: r.participant, before: null, after: null };
    row[r.moment] = r.score;
    byParticipant.set(r.participant, row);
  });
  return [...byParticipant.values()]
    .sort((a, b) => a.participant - b.participant)
    .map((row) => ({
      ...row,
      difference: row.before !== null && row.after !== null ? row.after - row.before : null
    }));
}

// Quantos participantes acertaram cada pergunta, antes e depois.
function buildQuestionStats(records, questions) {
  return questions.map((q, i) => {
    const count = (moment) =>
      records.filter((r) => r.moment === moment && r.answers[i] === q.answer).length;
    return { question: i + 1, before: count('before'), after: count('after') };
  });
}

function findRecord(records, participant, moment) {
  return records.find((r) => r.participant === participant && r.moment === moment);
}

// Uma linha por participante: totais e, em seguida, cada pergunta antes e depois.
function toCsv(records, questions) {
  const total = questions.length;
  const cell = (v) => (v === null ? '' : v);
  const mark = (record, i) => (!record ? '' : record.answers[i] === questions[i].answer ? 'Certo' : 'Errado');
  const header = ['Participante', `Acertos antes (de ${total})`, `Acertos depois (de ${total})`, 'Diferença'];
  questions.forEach((_, i) => header.push(`Pergunta ${i + 1} antes`, `Pergunta ${i + 1} depois`));
  const lines = [header.join(';')];
  buildSummary(records).forEach((row) => {
    const before = findRecord(records, row.participant, 'before');
    const after = findRecord(records, row.participant, 'after');
    const cells = [`Participante ${row.participant}`, cell(row.before), cell(row.after), cell(row.difference)];
    questions.forEach((_, i) => cells.push(mark(before, i), mark(after, i)));
    lines.push(cells.join(';'));
  });
  return lines.join('\r\n');
}

// Texto do resultado, sem nome nem dado pessoal, para a pessoa enviar se quiser.
function buildShareText(records, questions) {
  const total = questions.length;
  const lines = ['Resultado da oficina de segurança digital'];
  buildSummary(records).forEach((row) => {
    lines.push('', `Participante ${row.participant}`);
    [['before', 'Antes'], ['after', 'Depois']].forEach(([moment, label]) => {
      const record = findRecord(records, row.participant, moment);
      if (!record) {
        lines.push(`${label}: não respondeu`);
        return;
      }
      const right = questions.map((q, i) => (record.answers[i] === q.answer ? i + 1 : 0)).filter(Boolean);
      lines.push(`${label}: ${record.score} de ${total} (acertou: ${right.join(', ') || 'nenhuma'})`);
    });
  });
  return lines.join('\n');
}

// Abre o WhatsApp com o texto pronto. Nada é enviado até a pessoa escolher o contato e confirmar.
function whatsappLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

if (typeof module !== 'undefined') {
  module.exports = {
    STORAGE_KEY,
    loadRecords,
    saveRecord,
    clearRecords,
    nextParticipant,
    pendingAfter,
    scoreAnswers,
    buildSummary,
    buildQuestionStats,
    toCsv,
    buildShareText,
    whatsappLink
  };
}
