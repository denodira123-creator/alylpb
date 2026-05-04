import { useState, useEffect, useRef } from "react";

const WORD = ['M','A','D','E','L','E','I','N','E'];
const KEY = 'madeleine_jeu_v2';

const blank = {
  riddles: Array(9).fill(''),
  lettersRevealed: Array(9).fill(false),
  riddlesUnlocked: 0,
};

/* ─── ROOT ─────────────────────────────────────────────── */
export default function App() {
  const [gs, setGs] = useState(blank);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editRiddles, setEditRiddles] = useState(Array(9).fill(''));
  const [taps, setTaps] = useState(0);
  const tapTimer = useRef(null);

  useEffect(() => {
    const lk = document.createElement('link');
    lk.rel = 'stylesheet';
    lk.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Cormorant+Garamond:wght@300;400;600&display=swap';
    document.head.appendChild(lk);
    loadState();
    return () => document.head.removeChild(lk);
  }, []);

  const loadState = async () => {
    try {
      const r = await window.storage.get(KEY, true);
      if (r) { const d = JSON.parse(r.value); setGs(d); setEditRiddles(d.riddles); }
    } catch (_) {}
    setLoading(false);
  };

  const saveState = async (next) => {
    try { await window.storage.set(KEY, JSON.stringify(next), true); } catch (_) {}
    setGs(next);
  };

  const unlockRiddle = () => {
    if (gs.riddlesUnlocked >= 9) return;
    saveState({ ...gs, riddlesUnlocked: gs.riddlesUnlocked + 1 });
  };

  const handleSecretTap = () => {
    clearTimeout(tapTimer.current);
    const n = taps + 1;
    setTaps(n);
    if (n >= 5) { setIsAdmin(true); setTaps(0); }
    else tapTimer.current = setTimeout(() => setTaps(0), 3000);
  };

  if (loading) return (
    <div style={S.loading}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>♡</div>
      <p style={{ fontFamily: 'Georgia,serif', fontStyle: 'italic', color: '#C9A9A6' }}>Chargement…</p>
    </div>
  );

  if (isAdmin) return (
    <AdminView gs={gs} editRiddles={editRiddles}
      setEditRiddles={setEditRiddles} saveState={saveState}
      loadState={loadState} onBack={() => setIsAdmin(false)} />
  );

  const revealed = gs.lettersRevealed.filter(Boolean).length;
  const allDone = revealed === 9;

  return (
    <div style={S.app}>
      <style>{CSS}</style>

      {/* Header */}
      <p style={S.sub}>une surprise pour toi</p>
      <h1 style={S.title}>Mon énigme du jour</h1>
      <div style={S.divRow}>
        <div style={S.line} />
        <span style={{ color: '#C9A050', fontSize: 14 }}>♡</span>
        <div style={{ ...S.line, background: 'linear-gradient(to left,transparent,#C9A9A6)' }} />
      </div>

      {/* Word */}
      <div style={S.word}>
        {WORD.map((l, i) => (
          <div key={i} className={gs.lettersRevealed[i] ? 'box lit' : 'box'}>
            {gs.lettersRevealed[i]
              ? <span style={S.lChar}>{l}</span>
              : <div style={S.dot} />}
          </div>
        ))}
      </div>

      <p style={S.prog}>
        {allDone ? '✨ Tu as tout trouvé !'
          : revealed === 0 ? 'Appuie pour révéler ta première énigme…'
          : `${revealed} lettre${revealed > 1 ? 's' : ''} révélée${revealed > 1 ? 's' : ''} sur 9`}
      </p>

      {/* Victory */}
      {allDone && (
        <div style={S.victory} className="victory-in">
          <p style={{ fontFamily: 'Cormorant Garamond,serif', fontWeight: 300, fontSize: '0.95rem', color: '#C9A050', letterSpacing: '0.3em', marginBottom: 12 }}>
            M · A · D · E · L · E · I · N · E
          </p>
          <p style={{ fontFamily: 'Playfair Display,serif', fontStyle: 'italic', fontSize: '1.2rem', color: '#6B3050', lineHeight: 1.7 }}>
            "Mon cœur a une adresse,<br />et c'est la tienne."
          </p>
        </div>
      )}

      {/* Riddle cards */}
      <div style={S.cards}>
        {Array.from({ length: gs.riddlesUnlocked }, (_, i) => (
          <div key={i} style={S.card} className="slide-in">
            <p style={S.riddleN}>Énigme n°{i + 1} — lettre {i + 1}</p>
            <p style={S.riddleT}>
              {gs.riddles[i]
                ? gs.riddles[i]
                : <em style={{ opacity: 0.4 }}>L'énigme arrive bientôt…</em>}
            </p>
            {gs.lettersRevealed[i] && (
              <p style={S.riddleHint}>
                → Lettre révélée : <strong style={{ color: '#C9A050' }}>{WORD[i]}</strong>
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Reveal button */}
      {gs.riddlesUnlocked < 9 && (
        <button style={S.btn} className="btn-main" onClick={unlockRiddle}>
          Révéler l'énigme suivante
        </button>
      )}

      {/* Secret admin tap zone (invisible) */}
      <button onClick={handleSecretTap} style={S.secret} aria-hidden="true" />
    </div>
  );
}

/* ─── ADMIN VIEW ────────────────────────────────────────── */
function AdminView({ gs, editRiddles, setEditRiddles, saveState, loadState, onBack }) {
  const [feedback, setFeedback] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const revealLetter = (i) => {
    const lr = [...gs.lettersRevealed];
    lr[i] = true;
    saveState({ ...gs, lettersRevealed: lr });
  };

  const unrevealLetter = (i) => {
    const lr = [...gs.lettersRevealed];
    lr[i] = false;
    saveState({ ...gs, lettersRevealed: lr });
  };

  const saveRiddles = () => {
    saveState({ ...gs, riddles: editRiddles });
    setFeedback('✓ Énigmes sauvegardées !');
    setTimeout(() => setFeedback(''), 2500);
  };

  const refresh = async () => {
    setRefreshing(true);
    await loadState();
    setRefreshing(false);
  };

  const reset = () => {
    if (!window.confirm('Remettre à zéro ? (les énigmes sont conservées)')) return;
    saveState({ ...gs, lettersRevealed: Array(9).fill(false), riddlesUnlocked: 0 });
  };

  return (
    <div style={SA.app}>
      <div style={SA.header}>
        <h1 style={SA.title}>✦ Mode administrateur</h1>
        <p style={SA.subtitle}>Gérez les énigmes · révélez les lettres</p>
      </div>

      <div style={SA.grid}>
        {WORD.map((letter, i) => {
          const revealed = gs.lettersRevealed[i];
          const visible = i < gs.riddlesUnlocked;
          return (
            <div key={i} style={SA.row(revealed)}>
              {/* Badge lettre */}
              <div style={SA.badge(revealed)}>{revealed ? '✓' : letter}</div>

              {/* Input énigme */}
              <div style={{ flex: 1 }}>
                <label style={SA.label}>
                  Énigme {i + 1} — lettre « {letter} »
                </label>
                <textarea
                  value={editRiddles[i]}
                  onChange={e => {
                    const arr = [...editRiddles];
                    arr[i] = e.target.value;
                    setEditRiddles(arr);
                  }}
                  placeholder="Tapez l'énigme ici…"
                  style={SA.input}
                  rows={2}
                />
              </div>

              {/* Status + bouton révéler */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center', minWidth: 80 }}>
                <span style={SA.status(revealed, visible)}>
                  {revealed ? '✓ Révélée' : visible ? 'Visible' : 'Verrouillée'}
                </span>
                {revealed
                  ? <button onClick={() => unrevealLetter(i)} style={SA.unrevealBtn}>Cacher</button>
                  : <button onClick={() => revealLetter(i)} style={SA.revealBtn}>Révéler ✦</button>
                }
              </div>
            </div>
          );
        })}
      </div>

      {feedback && <p style={{ textAlign: 'center', color: '#4CAF50', margin: '1rem', fontSize: '0.82rem', letterSpacing: '0.1em' }}>{feedback}</p>}

      {/* Actions */}
      <div style={SA.actions}>
        <button onClick={saveRiddles} style={SA.saveBtn}>Sauvegarder les énigmes</button>
        <button onClick={refresh} style={SA.secBtn}>{refreshing ? '…' : '↺ Actualiser'}</button>
        <button onClick={reset} style={{ ...SA.secBtn, borderColor: 'rgba(200,80,80,.4)', color: 'rgba(220,110,110,.8)' }}>Réinitialiser</button>
        <button onClick={onBack} style={SA.secBtn}>← Retour</button>
      </div>

      <p style={{ textAlign: 'center', margin: '1.5rem', fontSize: '0.7rem', color: 'rgba(255,255,255,.18)', letterSpacing: '0.1em' }}>
        Données partagées — {gs.riddlesUnlocked}/9 énigmes dévoilées · {gs.lettersRevealed.filter(Boolean).length}/9 lettres révélées
      </p>
    </div>
  );
}

/* ─── STYLES ─────────────────────────────────────────────── */
const CSS = `
  @keyframes flip {
    0%  { transform: rotateY(90deg) scale(.85); opacity: 0; }
    60% { transform: rotateY(-8deg) scale(1.04); }
    100%{ transform: rotateY(0deg)  scale(1);    opacity: 1; }
  }
  @keyframes slideIn {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes victoryIn {
    from { opacity: 0; transform: scale(.95); }
    to   { opacity: 1; transform: scale(1); }
  }
  .box {
    width: 46px; height: 58px;
    border: 2px solid #D4B5B0;
    display: flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,.55);
    transition: border-color .3s;
  }
  .box.lit { border-color: #C9A050; background: rgba(201,160,80,.08); animation: flip .7s cubic-bezier(.34,1.56,.64,1) forwards; }
  .slide-in { animation: slideIn .4s ease forwards; }
  .victory-in { animation: victoryIn .6s ease forwards; }
  .btn-main:hover { background: #7B3F5E !important; color: #FDF8F2 !important; }
  .btn-main:active { transform: scale(.97); }
`;

const S = {
  loading: { minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#FDF8F2' },
  app: { minHeight: '100vh', background: 'linear-gradient(160deg,#FDF8F2 0%,#F5EBE0 60%,#EDDDCC 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 1.5rem 6rem', position: 'relative' },
  sub: { fontFamily: 'Playfair Display,Georgia,serif', fontStyle: 'italic', color: '#C9A9A6', fontSize: '0.78rem', letterSpacing: '0.25em', textTransform: 'uppercase', marginBottom: '0.4rem' },
  title: { fontFamily: 'Playfair Display,Georgia,serif', fontSize: 'clamp(1.8rem,6vw,2.8rem)', color: '#6B3050', fontWeight: 700, lineHeight: 1.2 },
  divRow: { display: 'flex', alignItems: 'center', gap: '0.8rem', margin: '0.8rem auto 0', width: 220 },
  line: { flex: 1, height: 1, background: 'linear-gradient(to right,transparent,#C9A9A6)' },
  word: { display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', margin: '1.8rem 0 .5rem' },
  lChar: { fontFamily: 'Cormorant Garamond,Georgia,serif', fontSize: '1.75rem', fontWeight: 600, color: '#6B3050' },
  dot: { width: 5, height: 5, background: '#C9A9A6', borderRadius: '50%', opacity: .45 },
  prog: { fontFamily: 'Georgia,serif', fontStyle: 'italic', fontSize: '0.78rem', color: '#C9A9A6', margin: '0.4rem 0 1.8rem', textAlign: 'center' },
  victory: { textAlign: 'center', margin: '0.5rem 0 2rem', padding: '1.5rem 2rem', border: '1px solid rgba(201,160,80,.4)', background: 'rgba(201,160,80,.05)', maxWidth: 400, width: '100%' },
  cards: { maxWidth: 480, width: '100%', marginBottom: '1.5rem' },
  card: { background: 'rgba(255,255,255,.65)', backdropFilter: 'blur(8px)', border: '1px solid rgba(201,169,166,.35)', padding: '1.2rem 1.4rem', marginBottom: '0.7rem' },
  riddleN: { fontFamily: 'Georgia,serif', fontStyle: 'italic', color: '#C9A050', fontSize: '0.7rem', letterSpacing: '0.18em', textTransform: 'uppercase', marginBottom: '0.45rem' },
  riddleT: { fontFamily: 'Playfair Display,serif', fontStyle: 'italic', color: '#5A2E42', fontSize: '1.05rem', lineHeight: 1.75 },
  riddleHint: { marginTop: '0.7rem', fontSize: '0.76rem', color: '#C9A9A6', fontFamily: 'Georgia,serif' },
  btn: { fontFamily: 'Georgia,serif', fontSize: '0.76rem', letterSpacing: '0.22em', textTransform: 'uppercase', padding: '0.95rem 2.4rem', border: '1.5px solid #7B3F5E', background: 'transparent', color: '#7B3F5E', cursor: 'pointer', marginTop: '0.5rem', transition: 'all .25s' },
  secret: { position: 'fixed', bottom: 12, right: 12, width: 44, height: 44, background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0 },
};

const SA = {
  app: { minHeight: '100vh', background: '#16090E', color: '#E8D5C4', padding: '2rem 1rem 4rem', fontFamily: 'Georgia,serif' },
  header: { textAlign: 'center', marginBottom: '2rem', borderBottom: '1px solid rgba(201,160,80,.25)', paddingBottom: '1.25rem' },
  title: { fontFamily: 'Playfair Display,serif', fontSize: '1.5rem', color: '#C9A050', marginBottom: '0.25rem' },
  subtitle: { fontSize: '0.78rem', color: 'rgba(232,213,196,.4)', letterSpacing: '0.15em' },
  grid: { maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.7rem' },
  row: (rev) => ({ background: rev ? 'rgba(201,160,80,.06)' : 'rgba(255,255,255,.03)', border: `1px solid ${rev ? 'rgba(201,160,80,.3)' : 'rgba(255,255,255,.08)'}`, padding: '0.85rem 1rem', display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }),
  badge: (rev) => ({ width: 36, height: 36, flexShrink: 0, border: `1px solid ${rev ? '#4CAF50' : '#C9A050'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cormorant Garamond,serif', fontSize: '1.2rem', color: rev ? '#4CAF50' : '#C9A050' }),
  label: { fontSize: '0.68rem', color: 'rgba(232,213,196,.4)', letterSpacing: '0.12em', textTransform: 'uppercase', display: 'block', marginBottom: '0.35rem' },
  input: { width: '100%', background: 'rgba(255,255,255,.05)', border: '1px solid rgba(201,160,80,.25)', color: '#E8D5C4', padding: '0.4rem 0.65rem', fontFamily: 'Georgia,serif', fontSize: '0.85rem', outline: 'none', resize: 'vertical' },
  status: (rev, vis) => ({ fontSize: '0.62rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '2px 7px', background: rev ? 'rgba(76,175,80,.12)' : vis ? 'rgba(201,160,80,.1)' : 'rgba(255,255,255,.04)', color: rev ? '#4CAF50' : vis ? '#C9A050' : 'rgba(232,213,196,.3)', border: `1px solid ${rev ? 'rgba(76,175,80,.3)' : vis ? 'rgba(201,160,80,.25)' : 'rgba(255,255,255,.1)'}`, whiteSpace: 'nowrap' }),
  revealBtn: { background: 'rgba(201,160,80,.1)', border: '1px solid rgba(201,160,80,.5)', color: '#C9A050', padding: '5px 10px', fontSize: '0.68rem', letterSpacing: '0.08em', cursor: 'pointer', fontFamily: 'Georgia,serif', textTransform: 'uppercase', whiteSpace: 'nowrap' },
  unrevealBtn: { background: 'transparent', border: '1px solid rgba(255,255,255,.1)', color: 'rgba(232,213,196,.35)', padding: '5px 10px', fontSize: '0.65rem', letterSpacing: '0.08em', cursor: 'pointer', fontFamily: 'Georgia,serif', textTransform: 'uppercase', whiteSpace: 'nowrap' },
  actions: { display: 'flex', gap: '0.7rem', flexWrap: 'wrap', maxWidth: 640, margin: '1.5rem auto 0', justifyContent: 'center' },
  saveBtn: { background: '#C9A050', border: 'none', color: '#16090E', padding: '0.75rem 1.5rem', fontFamily: 'Georgia,serif', fontSize: '0.78rem', letterSpacing: '0.15em', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 700 },
  secBtn: { background: 'none', border: '1px solid rgba(232,213,196,.2)', color: 'rgba(232,213,196,.5)', padding: '0.75rem 1.1rem', fontFamily: 'Georgia,serif', fontSize: '0.78rem', letterSpacing: '0.12em', cursor: 'pointer', textTransform: 'uppercase' },
};
