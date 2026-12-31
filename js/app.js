import { SkyEngine } from './fireworks.js';
import { sound } from './audio.js';
import {
  fetchRecentWishes,
  saveWish,
  fetchLeaderboard,
  submitLeaderboardScore,
  saveDreamsCapsule,
} from './supabase.js';

const TARGET_YEAR = 2027;
// Midnight New Year 2027 in Sri Lanka Time (UTC+05:30)
const TARGET_TIME = new Date(`${TARGET_YEAR}-01-01T00:00:00+05:30`).getTime();

const FORTUNES = [
  { text: 'Welcome to our little corner of the universe, Anushi — made with love, especially for my Princess.', color: 'Champagne Gold', number: 27 },
  { text: 'You deserve more than an ordinary New Year wish. This whole little world is here to remind you how much you mean to me.', color: 'Rose Quartz', number: 1 },
  { text: 'We might not always understand each other perfectly, Anushi — yet I still believe there is so much happiness waiting for us.', color: 'Lavender Mist', number: 14 },
  { text: 'Here’s to choosing understanding over misunderstanding, communication over silence, and love over pride.', color: 'Warm Amber', number: 3 },
  { text: 'Even after silly arguments and difficult days, I hope we keep coming back to laughter, warmth, and the same team.', color: 'Starlight Pink', number: 9 },
  { text: 'I wanted to give you something different this New Year — something you could explore, smile at, laugh about, and remember.', color: 'Aurora Cyan', number: 21 },
  { text: 'Little messages from my heart, memories worth keeping, silly surprises, and dreams for our 2027 — all yours, Princess.', color: 'Soft Gold', number: 7 },
  { text: 'I can’t promise every day of 2027 will be perfect, but I promise to keep trying to make it beautiful with you.', color: 'Moonlight Silver', number: 11 },
  { text: 'Whenever you need a reminder: you are deeply appreciated, cherished, and my favorite part of this little world.', color: 'Blush Rose', number: 33 },
  { text: 'Let’s make 2027 a year filled with beautiful memories. Made with love, Aken — for my Princess, Anushi, always. 👑', color: 'Midnight Gold', number: 2027 },
];

const STORAGE_BEST = 'ny2027_spark_best';
const STORAGE_CAPSULE = 'ny2027_time_capsule';

// Elements
const canvas = document.getElementById('skyCanvas');
const tabs = document.querySelectorAll('.tab');
const panels = {
  sky: document.getElementById('mode-sky'),
  game: document.getElementById('mode-game'),
  fortune: document.getElementById('mode-fortune'),
};
const soundBtn = document.getElementById('soundBtn');
const toastEl = document.getElementById('toast');
const wishPopover = document.getElementById('wishPopover');
const popoverText = document.getElementById('popoverText');
const popoverAuthor = document.getElementById('popoverAuthor');

// Countdown elements
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMins = document.getElementById('cd-mins');
const cdSecs = document.getElementById('cd-secs');
const greetingBanner = document.getElementById('greetingBanner');
const headline = document.getElementById('headline');
const countdownEl = document.getElementById('countdown');
const sharedWishCard = document.getElementById('sharedWishCard');
const wishForm = document.getElementById('wishForm');
const recipientInput = document.getElementById('recipientInput');
const wishInput = document.getElementById('wishInput');
const salvoBtn = document.getElementById('salvoBtn');
const openWishLetterBtn = document.getElementById('openWishLetterBtn');
const wishLetterModal = document.getElementById('wishLetterModal');
const closeWishLetterBtn = document.getElementById('closeWishLetterBtn');
const backendStatus = document.getElementById('backendStatus');

// Game elements
const gameHud = document.getElementById('gameHud');
const gameStartCard = document.getElementById('gameStartCard');
const gameOverCard = document.getElementById('gameOverCard');
const startGameBtn = document.getElementById('startGameBtn');
const playAgainBtn = document.getElementById('playAgainBtn');
const copyScoreBtn = document.getElementById('copyScoreBtn');
const hudScore = document.getElementById('hudScore');
const hudCombo = document.getElementById('hudCombo');
const hudTime = document.getElementById('hudTime');
const hudBest = document.getElementById('hudBest');
const menuBest = document.getElementById('menuBest');
const finalScoreEl = document.getElementById('finalScore');
const gameTierTitle = document.getElementById('gameTierTitle');
const gameFortuneText = document.getElementById('gameFortuneText');
const statCaught = document.getElementById('statCaught');
const statMaxCombo = document.getElementById('statMaxCombo');
const statBest = document.getElementById('statBest');
const leaderboardList = document.getElementById('leaderboardList');
const submitScoreForm = document.getElementById('submitScoreForm');
const playerNameInput = document.getElementById('playerNameInput');
const submitScoreBtn = document.getElementById('submitScoreBtn');
const scoreSubmitStatus = document.getElementById('scoreSubmitStatus');

// Fortune & Capsule elements
const fortuneScene = document.getElementById('fortuneScene');
const fortuneCard = document.getElementById('fortuneCard');
const fortuneQuote = document.getElementById('fortuneQuote');
const fortuneColor = document.getElementById('fortuneColor');
const fortuneNumber = document.getElementById('fortuneNumber');
const newFortuneBtn = document.getElementById('newFortuneBtn');
const capsuleForm = document.getElementById('capsuleForm');
const goalInputs = [
  document.getElementById('goal1'),
  document.getElementById('goal2'),
  document.getElementById('goal3'),
];
const copyCapsuleBtn = document.getElementById('copyCapsuleBtn');
const capsuleStatus = document.getElementById('capsuleStatus');

let currentMode = 'sky';
let toastTimer = null;
let popoverTimer = null;
let celebrated = false;
let gameState = {
  score: 0,
  combo: 1,
  maxCombo: 1,
  caught: 0,
  timeLeft: 30,
  best: Number(localStorage.getItem(STORAGE_BEST) || 0),
  timerId: null,
};

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

const sky = new SkyEngine(canvas, {
  onLanternClick: (lantern, x, y) => {
    popoverText.textContent = `"${lantern.text}"`;
    popoverAuthor.textContent = `— ${lantern.author}`;
    wishPopover.style.left = `${Math.min(window.innerWidth - 280, Math.max(12, x + 12))}px`;
    wishPopover.style.top = `${Math.min(window.innerHeight - 130, Math.max(76, y - 40))}px`;
    wishPopover.classList.remove('hidden');
    clearTimeout(popoverTimer);
    popoverTimer = setTimeout(() => wishPopover.classList.add('hidden'), 3600);
  },
  onGameHit: (target) => {
    if (target.kind === 'dud') {
      gameState.combo = 1;
      updateHud();
      return;
    }

    if (target.kind === 'clock') {
      gameState.timeLeft = Math.min(45, gameState.timeLeft + 3);
    }

    const earned = (target.points + (target.bonusCleared || 0) * 10) * gameState.combo;
    gameState.score += earned;
    gameState.caught += 1 + (target.bonusCleared || 0);
    gameState.combo = Math.min(8, gameState.combo + 1);
    gameState.maxCombo = Math.max(gameState.maxCombo, gameState.combo);

    sky.spawnFloatingText(target.x, target.y - 16, `+${earned}`, '#fde68a', 20);
    updateHud();
  },
});

// Canvas interactions
canvas.addEventListener('pointerdown', (e) => {
  sky.handlePointer(e.clientX, e.clientY);
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT' && currentMode === 'sky') {
    e.preventDefault();
    sky.launchSalvo(4);
  }
  if (e.key === 'Escape') {
    wishPopover.classList.add('hidden');
    wishLetterModal.classList.add('hidden');
  }
});

// Mode switching
function switchMode(mode) {
  currentMode = mode;
  tabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  Object.entries(panels).forEach(([key, panel]) => {
    panel.hidden = key !== mode;
    panel.classList.toggle('active', key === mode);
  });
  sky.setMode(mode);
  if (mode !== 'game') {
    stopGameTimer();
    gameHud.classList.add('hidden');
  }
  if (mode === 'fortune') {
    loadCapsule();
  }
  if (mode === 'game') {
    refreshLeaderboard();
  }
  wishPopover.classList.add('hidden');
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => switchMode(tab.dataset.mode));
});

// Sound toggle
soundBtn.addEventListener('click', () => {
  const on = sound.toggle();
  soundBtn.textContent = on ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(on));
  showToast(on ? 'Sound effects enabled' : 'Sound effects muted');
});

// Midnight celebration trigger
function openWishLetter() {
  wishLetterModal.classList.remove('hidden');
  sound.playChime(659.25, 0.3);
}

function closeWishLetter() {
  wishLetterModal.classList.add('hidden');
}

openWishLetterBtn.addEventListener('click', openWishLetter);
closeWishLetterBtn.addEventListener('click', closeWishLetter);
wishLetterModal.addEventListener('click', (e) => {
  if (e.target === wishLetterModal) closeWishLetter();
});

function triggerMidnightCelebration() {
  celebrated = true;
  greetingBanner.textContent = 'WELCOME TO OUR 2027 · WITH LOVE, AKEN';
  headline.innerHTML = 'Happy New Year 2027, <span class="gold-shimmer">Anushi</span>! 👑';
  countdownEl.classList.add('hidden');
  sky.launchSalvo(8);
  sound.playFanfare();
  setTimeout(openWishLetter, 1100);
}

// Countdown timer
const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
function updateCountdown() {
  const diff = TARGET_TIME - Date.now();
  if (diff <= 0) {
    if (!celebrated) triggerMidnightCelebration();
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  cdDays.textContent = pad(days);
  cdHours.textContent = pad(hours);
  cdMins.textContent = pad(mins);
  cdSecs.textContent = pad(secs);
}
updateCountdown();
setInterval(updateCountdown, 1000);

// URL-shared wish loader
function loadSharedWishFromURL() {
  const params = new URLSearchParams(window.location.search);
  const to = params.get('to')?.trim();
  const wish = params.get('wish')?.trim();
  if (to || wish) {
    const line = to && wish
      ? `For ${to}: “${wish}” — Happy New Year 2027! ✨`
      : to
      ? `Happy New Year 2027, ${to}! Wishing you joy & big wins. ✨`
      : `“${wish}” — Happy New Year 2027! ✨`;
    sharedWishCard.textContent = line;
    sharedWishCard.classList.remove('hidden');
    setTimeout(() => sky.releaseLantern(wish || line, to || 'A Friend'), 450);
  }
}
loadSharedWishFromURL();

// Launch wish lantern (saved to Supabase when available, with local fallback)
wishForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = recipientInput.value.trim() || 'Anushi';
  const wish = wishInput.value.trim() || 'More laughter, understanding, and beautiful memories together in 2027!';
  sky.releaseLantern(wish, name);
  sharedWishCard.textContent = `Lantern launched for ${name}: “${wish}”`;
  sharedWishCard.classList.remove('hidden');
  wishInput.value = '';
  sound.playChime(659.25, 0.3);

  try {
    const { source } = await saveWish({ recipient: name, message: wish });
    if (source === 'supabase') {
      showToast('Wish lantern saved to our 2027 sky! 🏮');
      backendStatus.textContent = 'Sky connected · Saved to Supabase';
    } else {
      showToast('Wish lantern launched (saved locally until DB schema is applied).');
      backendStatus.textContent = 'Local fallback · Run supabase/schema.sql in Supabase';
    }
  } catch {
    showToast('Your 2027 wish lantern is rising into the sky! 🏮');
  }
});

salvoBtn.addEventListener('click', () => {
  sky.launchSalvo(7);
});

// Spark Rush Mini-Game
function updateHud() {
  hudScore.textContent = gameState.score;
  hudCombo.textContent = `x${gameState.combo}`;
  hudTime.textContent = gameState.timeLeft;
  hudBest.textContent = gameState.best;
  menuBest.textContent = gameState.best;
}

function stopGameTimer() {
  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function startGame() {
  stopGameTimer();
  gameState.score = 0;
  gameState.combo = 1;
  gameState.maxCombo = 1;
  gameState.caught = 0;
  gameState.timeLeft = 30;

  gameStartCard.classList.add('hidden');
  gameOverCard.classList.add('hidden');
  gameHud.classList.remove('hidden');
  updateHud();
  sky.startGame();

  gameState.timerId = setInterval(() => {
    gameState.timeLeft -= 1;
    updateHud();
    if (gameState.timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function endGame() {
  stopGameTimer();
  sky.stopGame();
  gameHud.classList.add('hidden');

  if (gameState.score > gameState.best) {
    gameState.best = gameState.score;
    localStorage.setItem(STORAGE_BEST, String(gameState.best));
  }

  finalScoreEl.textContent = gameState.score;
  statCaught.textContent = gameState.caught;
  statMaxCombo.textContent = `x${gameState.maxCombo}`;
  statBest.textContent = gameState.best;
  menuBest.textContent = gameState.best;

  let tier = 'Spark Starter';
  let msg = 'Every bright year starts with a single spark. Try again to build a higher combo!';
  if (gameState.score >= 1200) {
    tier = 'Supernova Legend';
    msg = 'Unstoppable reflexes! 2027 is going to be electric for you.';
  } else if (gameState.score >= 600) {
    tier = 'Skyline Master';
    msg = 'Brilliant aim and focus — may your 2027 shine just as brightly!';
  } else if (gameState.score >= 250) {
    tier = 'Lantern Keeper';
    msg = 'A glowing start to the new year. Go for a Supernova next round!';
  }

  gameTierTitle.textContent = tier;
  gameFortuneText.textContent = msg;
  scoreSubmitStatus.textContent = '';
  submitScoreBtn.disabled = gameState.score <= 0;
  gameOverCard.classList.remove('hidden');
  sky.launchSalvo(6);
  sound.playFanfare();
}

async function refreshLeaderboard() {
  try {
    const { rows, source } = await fetchLeaderboard(5);
    if (!rows.length) {
      leaderboardList.innerHTML = '<li class="lb-empty">No scores yet — be the first!</li>';
      return;
    }
    leaderboardList.innerHTML = '';
    rows.forEach((row, idx) => {
      const li = document.createElement('li');
      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${idx + 1}. ${row.player_name}`;
      const scoreStrong = document.createElement('strong');
      scoreStrong.textContent = `${row.score}`;
      li.append(nameSpan, scoreStrong);
      leaderboardList.appendChild(li);
    });
    if (source === 'local') {
      backendStatus.textContent = 'Local fallback · Run supabase/schema.sql in Supabase';
    }
  } catch {
    leaderboardList.innerHTML = '<li class="lb-empty">Leaderboard unavailable</li>';
  }
}

async function loadCommunityWishes() {
  try {
    const { rows, source } = await fetchRecentWishes(8);
    if (source === 'supabase') {
      backendStatus.textContent = rows.length
        ? `Sky connected · ${rows.length} saved wishes floating`
        : 'Sky connected · Release the first wish!';
    } else {
      backendStatus.textContent = 'Local fallback · Run supabase/schema.sql in Supabase';
    }
    rows.slice(0, 5).forEach((w, idx) => {
      setTimeout(() => {
        sky.releaseLantern(w.message, w.recipient);
      }, 1600 + idx * 1800);
    });
  } catch {
    backendStatus.textContent = 'Offline mode · Wishes stay local';
  }
}

submitScoreForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const playerName = playerNameInput.value.trim();
  if (!playerName) {
    showToast('Enter your name to submit your score.');
    return;
  }
  submitScoreBtn.disabled = true;
  try {
    const { source } = await submitLeaderboardScore({
      player_name: playerName,
      score: gameState.score,
      caught: gameState.caught,
      max_combo: gameState.maxCombo,
      tier: gameTierTitle.textContent,
    });
    scoreSubmitStatus.textContent = source === 'supabase'
      ? 'Submitted to leaderboard! 🏆'
      : 'Saved locally (run supabase/schema.sql for cloud sync).';
    showToast(source === 'supabase' ? 'Score saved to Supabase!' : 'Score saved locally!');
    refreshLeaderboard();
  } catch {
    submitScoreBtn.disabled = false;
    scoreSubmitStatus.textContent = 'Could not submit score. Try again.';
  }
});

startGameBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', startGame);
copyScoreBtn.addEventListener('click', async () => {
  const txt = `I scored ${gameState.score} points (${gameTierTitle.textContent}, max combo x${gameState.maxCombo}) in Spark Rush 2027! 🎆`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast('Score copied to clipboard!');
  } catch {
    showToast(txt);
  }
});

// Fortune Card
let lastFortuneIdx = -1;
function pickFortune() {
  let idx = Math.floor(Math.random() * FORTUNES.length);
  if (idx === lastFortuneIdx) idx = (idx + 1) % FORTUNES.length;
  lastFortuneIdx = idx;
  const f = FORTUNES[idx];
  fortuneQuote.textContent = `“${f.text}”`;
  fortuneColor.textContent = f.color;
  fortuneNumber.textContent = f.number;
}
pickFortune();

fortuneScene.addEventListener('click', () => {
  fortuneCard.classList.toggle('flipped');
  sound.playChime(587.33, 0.2);
});
fortuneScene.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fortuneCard.classList.toggle('flipped');
    sound.playChime(587.33, 0.2);
  }
});
newFortuneBtn.addEventListener('click', () => {
  fortuneCard.classList.remove('flipped');
  setTimeout(() => {
    pickFortune();
    fortuneCard.classList.add('flipped');
    sound.playChime(783.99, 0.24);
  }, 240);
});

// Time Capsule
function loadCapsule() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CAPSULE) || 'null');
    if (saved) {
      goalInputs.forEach((el, i) => {
        el.value = saved.goals[i] || '';
      });
      capsuleStatus.textContent = `Sealed on ${saved.savedAt} ✨`;
    }
  } catch {
    // ignore invalid JSON
  }
}

capsuleForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const goals = goalInputs.map((el) => el.value.trim());
  if (!goals.some(Boolean)) {
    showToast('Write at least one 2027 dream first.');
    return;
  }
  const payload = {
    goals,
    savedAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
  };
  localStorage.setItem(STORAGE_CAPSULE, JSON.stringify(payload));
  const source = await saveDreamsCapsule(goals);
  capsuleStatus.textContent = source === 'supabase'
    ? `Sealed safely in our 2027 vault on ${payload.savedAt} ✨`
    : `Sealed on ${payload.savedAt} (saved locally) ✨`;
  showToast(source === 'supabase' ? 'Dreams saved safely for 2027! 🔒' : 'Time capsule sealed locally! 🔒');
  sound.playFanfare();
});

copyCapsuleBtn.addEventListener('click', async () => {
  const lines = goalInputs
    .map((el, i) => el.value.trim() ? `${i + 1}. ${el.value.trim()}` : '')
    .filter(Boolean);
  if (!lines.length) {
    showToast('Add an intention first before copying.');
    return;
  }
  const text = `My 2027 Time Capsule:\n${lines.join('\n')}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('2027 intentions copied!');
  } catch {
    showToast('Could not access clipboard.');
  }
});

// Initialize best score, welcome lantern & Supabase sync on load
updateHud();
loadCommunityWishes();
refreshLeaderboard();
setTimeout(() => {
  sky.releaseLantern('Happy New Year 2027, Anushi! For my Princess, always. 👑', 'Aken ❤️');
}, 900);
