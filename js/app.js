/* =====================================================
   FinLit — Main App JavaScript
   Quiz engine, XP system, leaderboard, toast, nav
   ===================================================== */

// ── STORAGE HELPERS ──────────────────────────────────
function getXP() {
  return parseInt(localStorage.getItem('finlit_xp') || '0', 10);
}
function addXP(amount) {
  const xp = getXP() + amount;
  localStorage.setItem('finlit_xp', xp);
  updateNavXP();
  return xp;
}
function getStats() {
  try {
    return JSON.parse(localStorage.getItem('finlit_stats') || '{}');
  } catch { return {}; }
}
function saveStats(stats) {
  localStorage.setItem('finlit_stats', JSON.stringify(stats));
}
function updateNavXP() {
  const el = document.getElementById('navXP');
  if (el) el.textContent = `⚡ ${getXP()} XP`;
}

// ── LEVEL SYSTEM ─────────────────────────────────────
function getLevel(xp) {
  const tiers = [
    { level: 1, label: 'Beginner',    next: 500   },
    { level: 2, label: 'Learner',     next: 1000  },
    { level: 3, label: 'Practitioner',next: 1800  },
    { level: 4, label: 'Expert',      next: 3000  },
    { level: 5, label: 'Master',      next: 99999 },
  ];
  for (let i = tiers.length - 1; i >= 0; i--) {
    const prev = i > 0 ? tiers[i - 1].next : 0;
    if (xp >= prev) return { ...tiers[i], nextXP: tiers[i].next };
  }
  return { level: 1, label: 'Beginner', next: 500, nextXP: 500 };
}

// ── TOAST NOTIFICATIONS ───────────────────────────────
function showToast(icon, message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast xp';
  toast.innerHTML = `<span style="font-size:1.2rem">${icon}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ── NAV HAMBURGER ─────────────────────────────────────
function toggleNav() {
  const links = document.getElementById('navLinks');
  if (links) links.classList.toggle('open');
}

// ── VIDEO PLAYER ──────────────────────────────────────
function playVideo(wrapper, videoId) {
  // In a production site these would be real YouTube embeds.
  // We show a "Coming Soon" state with the video title.
  const thumb = wrapper.querySelector('.video-thumb');
  const playBtn = wrapper.querySelector('.video-play');
  if (!thumb) return;

  const titles = {
    'taxes-intro': 'Taxes 101: Your Complete Introduction',
    'income-tax':  'Income Tax Explained',
    'ni':          'National Insurance Explained',
    'payslip':     'Reading Your Payslip',
    'vat':         'What is VAT?',
    'self-assess': 'Self Assessment & Tax Returns',
    'why-taxes':   'Why Do We Pay Taxes?',
    'saving-intro':'Saving 101: Why and How to Start Today',
    'compound':    'The Magic of Compound Interest',
    '50-30-20':    'The 50/30/20 Budget Rule',
    'isa':         'ISAs Explained',
    'emergency':   'Emergency Fund: Your Safety Net',
    'goals':       'Setting SMART Savings Goals',
    'sense-intro': 'Financial Sensibility: How to Think About Money',
    'budgeting':   'Budgeting for Beginners',
    'credit':      'Credit Scores Explained',
    'debt':        'The Real Cost of Debt',
    'impulse':     'Impulse Buying Psychology',
    'needs-wants': 'Needs vs Wants',
    'payday-loans':'Payday Loans: Avoid at All Costs',
  };

  thumb.style.background = 'linear-gradient(135deg,#0d0d1a,#1c1c3a)';
  thumb.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:16px;padding:32px;text-align:center;">
      <div style="font-size:3rem">🎬</div>
      <div style="font-size:1.1rem;font-weight:700;max-width:400px">${titles[videoId] || 'Video Lesson'}</div>
      <div style="font-size:0.85rem;color:var(--text-muted);max-width:360px">
        📌 Add your YouTube embed URL here.<br>
        Replace this placeholder with:<br>
        <code style="background:rgba(255,255,255,0.1);padding:4px 8px;border-radius:4px;font-size:0.8rem;margin-top:8px;display:inline-block">
          &lt;iframe src="https://www.youtube.com/embed/VIDEO_ID"&gt;
        </code>
      </div>
      <div style="font-size:0.75rem;color:var(--primary-light)">✅ Video slot ready for upload</div>
    </div>
  `;
  if (playBtn) playBtn.style.display = 'none';

  // Give XP for starting a video (once per video)
  const stats = getStats();
  stats.watchedVideos = stats.watchedVideos || {};
  if (!stats.watchedVideos[videoId]) {
    stats.watchedVideos[videoId] = true;
    saveStats(stats);
    const earned = addXP(10);
    showToast('📹', `+10 XP for watching a video! Total: ${earned} XP`);
  }
}

// ── QUIZ ENGINE ───────────────────────────────────────
/**
 * @param {string} containerId   - ID of the element to render into
 * @param {Array}  questions     - Array of question objects
 * @param {string} topicKey      - 'taxes' | 'saving' | 'sense'
 * @param {number} xpReward      - Total XP for completing the quiz
 */
function initQuiz(containerId, questions, topicKey, xpReward) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let current = 0;
  let score = 0;
  let answered = false;

  function render() {
    if (current >= questions.length) {
      showResult();
      return;
    }
    const q = questions[current];
    const pct = Math.round((current / questions.length) * 100);
    container.innerHTML = `
      <div class="quiz-header">
        <span class="quiz-progress-text">Question ${current + 1} of ${questions.length}</span>
        <span class="quiz-xp">🏆 ${score} correct</span>
      </div>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="quiz-question">${q.q}</div>
      <div class="quiz-options" id="quizOptions">
        ${q.options.map((opt, i) => `
          <button class="quiz-option" onclick="selectAnswer(${i})">${opt}</button>
        `).join('')}
      </div>
      <div id="quizFeedback"></div>
      <div class="quiz-nav">
        <button class="btn btn-secondary" id="nextBtn" style="display:none" onclick="nextQuestion()">
          ${current + 1 < questions.length ? 'Next Question →' : 'See Results 🎉'}
        </button>
      </div>
    `;
    answered = false;
    window.selectAnswer = selectAnswer;
    window.nextQuestion = nextQuestion;
  }

  function selectAnswer(idx) {
    if (answered) return;
    answered = true;
    const q = questions[current];
    const options = document.querySelectorAll('.quiz-option');
    options.forEach(btn => { btn.disabled = true; });
    options[q.correct].classList.add('correct');

    const feedback = document.getElementById('quizFeedback');
    if (idx === q.correct) {
      score++;
      options[idx].classList.add('correct');
      feedback.className = 'quiz-feedback correct';
      feedback.innerHTML = `✅ <strong>Correct!</strong> ${q.explanation}`;
    } else {
      options[idx].classList.add('wrong');
      feedback.className = 'quiz-feedback wrong';
      feedback.innerHTML = `❌ <strong>Not quite.</strong> ${q.explanation}`;
    }
    document.getElementById('nextBtn').style.display = 'inline-flex';
  }

  function nextQuestion() {
    current++;
    render();
  }

  function showResult() {
    const pct = Math.round((score / questions.length) * 100);
    let emoji, msg;
    if (pct >= 90)      { emoji = '🎉'; msg = 'Outstanding! You really know your stuff!'; }
    else if (pct >= 70) { emoji = '🌟'; msg = 'Great work! A few more revision sessions and you\'ll be perfect.'; }
    else if (pct >= 50) { emoji = '💪'; msg = 'Good effort! Review the lessons and try again to improve.'; }
    else                { emoji = '📚'; msg = 'Keep studying! Read through the lessons above and come back.'; }

    // XP calculation: base reward scaled by score
    const xpEarned = Math.round(xpReward * (score / questions.length));

    // Award XP (once per topic — award difference if retrying)
    const stats = getStats();
    stats.completedQuizzes = stats.completedQuizzes || {};
    const prevBest = stats.completedQuizzes[topicKey] || 0;
    const xpDiff = Math.max(0, xpEarned - prevBest);
    stats.completedQuizzes[topicKey] = Math.max(prevBest, xpEarned);
    stats.quizzesDone = Object.keys(stats.completedQuizzes).length;
    saveStats(stats);

    if (xpDiff > 0) {
      addXP(xpDiff);
      // Add to leaderboard
      addToLeaderboard(stats.name || 'You', topicKey);
    }

    // Update progress percentage
    const progressPct = Math.round((score / questions.length) * 100);
    stats.progress = stats.progress || {};
    stats.progress[topicKey] = Math.max(stats.progress[topicKey] || 0, progressPct);
    saveStats(stats);

    container.innerHTML = `
      <div class="quiz-result">
        <div class="result-emoji">${emoji}</div>
        <div class="result-score" style="color:${pct >= 70 ? 'var(--secondary)' : pct >= 50 ? 'var(--primary-light)' : 'var(--taxes)'}">
          ${score} / ${questions.length}
        </div>
        <div class="result-msg">${msg}</div>
        ${xpDiff > 0 ? `<div class="xp-earned">⚡ +${xpDiff} XP Earned!</div>` : `<div style="color:var(--text-muted);font-size:0.9rem;margin-bottom:20px">Complete earlier attempts to earn more XP.</div>`}
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="retryQuiz()">🔄 Try Again</button>
          <a href="leaderboard.html" class="btn btn-secondary">🏆 Leaderboard</a>
        </div>
      </div>
    `;
    window.retryQuiz = retryQuiz;
    updateNavXP();
  }

  function retryQuiz() {
    current = 0;
    score = 0;
    answered = false;
    render();
  }

  // Expose retryQuiz globally
  window.retryQuiz = retryQuiz;

  render();
}

// ── LEADERBOARD DATA ──────────────────────────────────
const DEMO_PLAYERS = [
  { name: 'Alex M.',    xp: 420, topics: { taxes: 130, saving: 150, sense: 140 } },
  { name: 'Jamie T.',   xp: 380, topics: { taxes: 150, saving: 110, sense: 120 } },
  { name: 'Priya S.',   xp: 350, topics: { taxes: 120, saving: 140, sense: 90  } },
  { name: 'Jordan K.',  xp: 310, topics: { taxes: 100, saving: 100, sense: 110 } },
  { name: 'Sam R.',     xp: 290, topics: { taxes: 90,  saving: 130, sense: 70  } },
  { name: 'Riley H.',   xp: 260, topics: { taxes: 80,  saving: 90,  sense: 90  } },
  { name: 'Morgan B.',  xp: 220, topics: { taxes: 70,  saving: 80,  sense: 70  } },
  { name: 'Casey W.',   xp: 190, topics: { taxes: 60,  saving: 70,  sense: 60  } },
];

function getLeaderboard(tab) {
  const stats = getStats();
  const myXP = getXP();
  const myName = stats.name || 'You';

  // Build list from demo + real user
  let board = DEMO_PLAYERS.map(p => ({
    name: p.name,
    xp: tab === 'overall' ? p.xp : (p.topics[tab] || 0),
  }));

  // Add/update current user
  const completedXP = stats.completedQuizzes || {};
  const myTopicXP = tab === 'overall'
    ? Object.values(completedXP).reduce((a, b) => a + b, 0)
    : (completedXP[tab] || 0);

  const existing = board.findIndex(p => p.name === myName);
  if (myTopicXP > 0 || myXP > 0) {
    const entry = { name: myName, xp: tab === 'overall' ? Math.max(myXP, myTopicXP) : myTopicXP };
    if (existing >= 0) board[existing] = entry;
    else board.push(entry);
  }

  return board.sort((a, b) => b.xp - a.xp).filter(p => p.xp > 0);
}

function addToLeaderboard(name, topicKey) {
  // Data is computed live from stats, no persistent store needed for demo
}

// ── MINI LEADERBOARD (section pages) ─────────────────
function renderMiniLeaderboard(containerId, topic) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const board = getLeaderboard(topic).slice(0, 5);
  const stats = getStats();
  const myName = stats.name || 'You';

  if (board.length === 0) {
    container.innerHTML = '<div style="padding:32px;text-align:center;color:var(--text-muted)">No scores yet — be the first! Complete the quiz above.</div>';
    return;
  }

  const colours = ['#6c3fff','#00c897','#ff6b35','#3f8fff','#ff3fa8'];
  const medals = ['🥇','🥈','🥉'];

  container.innerHTML = `
    <div class="lb-header">
      <div>Rank</div>
      <div>Player</div>
      <div></div>
      <div style="text-align:right">XP</div>
    </div>
    ${board.map((entry, i) => {
      const rank = i + 1;
      const isMe = entry.name === myName;
      const icon = rank <= 3 ? `<span class="rank-trophy">${medals[i]}</span>` : `#${rank}`;
      const col = colours[i % colours.length];
      return `
        <div class="lb-row${isMe ? ' me' : ''}">
          <div class="lb-rank rank-${rank}">${icon}</div>
          <div class="lb-user">
            <div class="lb-avatar" style="background:${col}">${entry.name.charAt(0).toUpperCase()}</div>
            <div>
              <div class="lb-name">${entry.name}${isMe ? ' <span style="color:var(--primary-light);font-size:0.75rem">(You)</span>' : ''}</div>
              <div class="lb-level">${getLevel(entry.xp).label}</div>
            </div>
          </div>
          <div></div>
          <div>
            <div class="lb-xp">${entry.xp}</div>
            <div class="lb-xp-label">XP</div>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

// ── INIT ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNavXP();
});
