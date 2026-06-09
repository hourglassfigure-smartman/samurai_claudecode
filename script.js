const questions = [
  {
    text: '日本で最も高い山はどれですか？',
    choices: ['白山', '北岳', '富士山', '槍ヶ岳'],
    correct: 2,
  },
  {
    text: '水が沸騰する温度（標準大気圧下）は何度ですか？',
    choices: ['90°C', '95°C', '98°C', '100°C'],
    correct: 3,
  },
  {
    text: '太陽系の惑星のうち、地球から最も遠い惑星はどれですか？',
    choices: ['天王星', '海王星', '土星', '木星'],
    correct: 1,
  },
  {
    text: '「吾輩は猫である」の作者は誰ですか？',
    choices: ['芥川龍之介', '太宰治', '夏目漱石', '森鴎外'],
    correct: 2,
  },
  {
    text: '国際連合（UN）の本部が置かれている都市はどこですか？',
    choices: ['ジュネーブ', 'ワシントンD.C.', 'ロンドン', 'ニューヨーク'],
    correct: 3,
  },
];

const resultMessages = [
  { min: 0, max: 1, text: 'もう少し頑張りましょう！次回に期待です。' },
  { min: 2, max: 3, text: 'なかなか良いです！復習してさらに上を目指しましょう。' },
  { min: 4, max: 4, text: '素晴らしい！あと一歩で満点です！' },
  { min: 5, max: 5, text: '完璧です！全問正解おめでとうございます！🎉' },
];

let currentIndex = 0;
let score = 0;
let answered = false;

// --- Web Audio API による効果音 ---
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTone(freq, startDelay, duration, type = 'sine', gain = 0.45) {
  const ctx = getAudioCtx();
  const osc  = ctx.createOscillator();
  const amp  = ctx.createGain();
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + startDelay;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

function playNoise(startDelay, duration, gainValue = 0.12) {
  const ctx = getAudioCtx();
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.ceil(sampleRate * duration);
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data   = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) data[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1200;
  filter.Q.value = 0.6;

  const amp = ctx.createGain();
  const t   = ctx.currentTime + startDelay;
  amp.gain.setValueAtTime(gainValue, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + duration);

  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  source.start(t);
  source.stop(t + duration + 0.01);
}

function soundCorrect() {
  // ピンポン：2音上昇
  playTone(880,  0,    0.12, 'sine', 0.4);
  playTone(1320, 0.14, 0.14, 'sine', 0.4);
}

function soundIncorrect() {
  // ブザー：低い唸り音
  playTone(160, 0,    0.18, 'sawtooth', 0.35);
  playTone(140, 0.18, 0.18, 'sawtooth', 0.25);
  playTone(120, 0.36, 0.2,  'sawtooth', 0.15);
}

function soundPerfect() {
  // ファンファーレ + 歓声ノイズ
  const fanfare = [523, 659, 784, 1047, 1047];
  fanfare.forEach((freq, i) => {
    playTone(freq, i * 0.11, 0.18, 'sine', 0.4);
  });
  // 和音
  [523, 659, 784].forEach(f => playTone(f, 0.65, 0.9, 'sine', 0.25));
  // 歓声ノイズ
  playNoise(0.5,  1.2, 0.1);
  playNoise(0.7,  1.0, 0.14);
  playNoise(0.9,  0.8, 0.1);
}

const quizScreen   = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');
const progressBar  = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const questionText = document.getElementById('question-text');
const choicesEl    = document.getElementById('choices');
const feedbackEl   = document.getElementById('feedback');
const btnNext      = document.getElementById('btn-next');
const resultScore  = document.getElementById('result-score');
const resultMsg    = document.getElementById('result-message');
const btnRetry     = document.getElementById('btn-retry');

function loadQuestion() {
  answered = false;
  const q = questions[currentIndex];

  progressBar.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;
  progressText.textContent = `問題 ${currentIndex + 1} / ${questions.length}`;
  questionText.textContent = q.text;

  feedbackEl.textContent = '';
  feedbackEl.className = 'feedback';
  btnNext.hidden = true;

  choicesEl.innerHTML = '';
  q.choices.forEach((choice, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = choice;
    btn.addEventListener('click', () => handleAnswer(i));
    choicesEl.appendChild(btn);
  });
}

function handleAnswer(selectedIndex) {
  if (answered) return;
  answered = true;

  const q = questions[currentIndex];
  const buttons = choicesEl.querySelectorAll('.choice-btn');

  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correct) btn.classList.add('reveal');
  });

  if (selectedIndex === q.correct) {
    score++;
    buttons[selectedIndex].classList.remove('reveal');
    buttons[selectedIndex].classList.add('correct');
    feedbackEl.textContent = '⭕ 正解です！';
    feedbackEl.className = 'feedback show correct';
    soundCorrect();
  } else {
    buttons[selectedIndex].classList.add('incorrect');
    feedbackEl.textContent = `❌ 不正解。正解は「${q.choices[q.correct]}」です。`;
    feedbackEl.className = 'feedback show incorrect';
    soundIncorrect();
  }

  const isLast = currentIndex === questions.length - 1;
  btnNext.textContent = isLast ? '結果を見る' : '次の問題へ';
  btnNext.hidden = false;
}

function showResult() {
  quizScreen.hidden = true;
  resultScreen.hidden = false;

  resultScore.textContent = `${questions.length}問中 ${score}問正解`;

  const entry = resultMessages.find(r => score >= r.min && score <= r.max);
  resultMsg.textContent = entry ? entry.text : '';

  if (score === questions.length) soundPerfect();
}

btnNext.addEventListener('click', () => {
  currentIndex++;
  if (currentIndex < questions.length) {
    loadQuestion();
  } else {
    showResult();
  }
});

btnRetry.addEventListener('click', () => {
  currentIndex = 0;
  score = 0;
  resultScreen.hidden = true;
  quizScreen.hidden = false;
  loadQuestion();
});

loadQuestion();
