// Fluxo do questionário: escolher o momento, responder e registrar.
(function () {
  const $ = (id) => document.getElementById(id);
  const stepMoment = $('step-moment');
  const stepQuiz = $('step-quiz');
  const stepDone = $('step-done');
  const form = $('quiz-form');
  let moment = null;
  let participant = null;

  function show(step) {
    [stepMoment, stepQuiz, stepDone].forEach((el) => el.classList.toggle('hidden', el !== step));
    window.scrollTo(0, 0);
  }

  function renderQuestions() {
    const holder = $('questions');
    holder.innerHTML = '';
    QUESTIONS.forEach((q, i) => {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      const count = document.createElement('span');
      count.className = 'question-count';
      count.textContent = `Pergunta ${i + 1} de ${QUESTIONS.length}`;
      legend.append(count, document.createTextNode(q.text));
      fieldset.append(legend);
      q.options.forEach((option, j) => {
        const label = document.createElement('label');
        label.className = 'option';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `q${i}`;
        input.value = String(j);
        input.required = true;
        label.append(input, document.createTextNode(option));
        fieldset.append(label);
      });
      holder.append(fieldset);
    });
    $('progress-marks').replaceChildren(...QUESTIONS.map(() => document.createElement('span')));
    updateProgress();
  }

  function updateProgress() {
    const data = new FormData(form);
    const marks = $('progress-marks').children;
    let done = 0;
    QUESTIONS.forEach((_, i) => {
      const answered = data.has(`q${i}`);
      if (answered) done++;
      marks[i].classList.toggle('done', answered);
    });
    $('progress-text').textContent = `${done} de ${QUESTIONS.length} respondidas`;
  }

  function start(chosenMoment, chosenParticipant) {
    moment = chosenMoment;
    participant = chosenParticipant;
    $('quiz-title').textContent =
      moment === 'before' ? 'Questionário antes da oficina' : 'Questionário depois da oficina';
    $('participant-label').textContent = `Você é o Participante ${participant}.`;
    renderQuestions();
    show(stepQuiz);
  }

  function renderDone(record) {
    const message = $('done-message');
    const review = $('review');
    review.innerHTML = '';
    $('ticket').classList.toggle('hidden', record.moment !== 'before');
    $('share-box').classList.toggle('hidden', record.moment !== 'after');
    if (record.moment === 'before') {
      $('ticket-number').textContent = record.participant;
      message.textContent =
        `Você é o Participante ${record.participant}. ` +
        'Guarde este número: ele será usado no questionário depois da oficina.';
      return;
    }
    message.textContent =
      `Participante ${record.participant}: você acertou ${record.score} de ${QUESTIONS.length} perguntas.`;
    const own = loadRecords(localStorage).filter((r) => r.participant === record.participant);
    $('share').href = whatsappLink(buildShareText(own, QUESTIONS));
    QUESTIONS.forEach((q, i) => {
      const item = document.createElement('div');
      item.className = 'review-item';
      const title = document.createElement('h3');
      title.textContent = `${i + 1}. ${q.text}`;
      item.append(title);
      if (record.answers[i] !== q.answer) {
        const yours = document.createElement('p');
        yours.className = 'yours';
        yours.textContent = `Você marcou: ${q.options[record.answers[i]]}`;
        item.append(yours);
      }
      const right = document.createElement('p');
      right.className = 'correct';
      right.textContent = `Resposta correta: ${q.options[q.answer]}`;
      const why = document.createElement('p');
      why.className = 'feedback';
      why.textContent = q.explanation;
      item.append(right, why);
      review.append(item);
    });
  }

  function refreshAfterOptions() {
    const pending = pendingAfter(loadRecords(localStorage));
    const select = $('participant-select');
    select.innerHTML = '';
    pending.forEach((n) => {
      const option = document.createElement('option');
      option.value = String(n);
      option.textContent = `Participante ${n}`;
      select.append(option);
    });
    $('after-box').classList.toggle('hidden', pending.length === 0);
    $('after-empty').classList.toggle('hidden', pending.length > 0);
  }

  $('start-before').addEventListener('click', () => {
    start('before', nextParticipant(loadRecords(localStorage)));
  });

  $('start-after').addEventListener('click', () => {
    start('after', Number($('participant-select').value));
  });

  form.addEventListener('change', updateProgress);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const answers = QUESTIONS.map((_, i) => Number(data.get(`q${i}`)));
    const record = { participant, moment, answers, score: scoreAnswers(QUESTIONS, answers) };
    try {
      saveRecord(localStorage, record);
    } catch (e) {
      alert('Não foi possível registrar as respostas neste aparelho. Anote os acertos manualmente.');
    }
    renderDone(record);
    show(stepDone);
  });

  $('next-participant').addEventListener('click', () => {
    form.reset();
    refreshAfterOptions();
    show(stepMoment);
  });

  refreshAfterOptions();
})();
