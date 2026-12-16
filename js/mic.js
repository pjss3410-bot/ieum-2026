/* IEUM 이음 — 말로 들려주기: 마이크로 들은 말을 글로 받아 옴 (소리는 이 페이지에 남지 않음)
   claude.ai 아티팩트에서는 claude.ai의 받아쓰기를, 홈페이지를 직접 열었을 때는 브라우저의 음성 인식을 씀.
   둘 다 안 되는 화면이면 find()가 null을 돌려주고, 마이크 아이콘은 나타나지 않음 */
(function () {
  const I = window.IEUM;
  let src = null, cb = {}, on = false, mute = false;

  // 듣는 동안의 소식: state(듣는 중인지, 끝난 까닭) · partial(지금 말하는 중인 말, 바뀔 수 있음) · final(다 들은 말)
  const emit = {
    state(s, why) { const v = s !== 'idle'; if (v === on && s !== 'listening') return; on = v; if (cb.state) cb.state(s, why); },
    partial(t) { if (!mute && cb.partial) cb.partial(t); },
    final(t) { if (!mute && t && cb.final) cb.final(t); },
  };

  function fromBrowser() {
    let top = false; try { top = window.top === window; } catch (e) {}
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R || !top || !isSecureContext) return null;
    let rec = null;
    return {
      start() {
        const r = (rec = new R()); let why = 'stopped';
        r.lang = 'ko-KR'; r.interimResults = true; r.continuous = !/Android/i.test(navigator.userAgent); // 안드로이드는 이어 듣기에서 같은 말이 되풀이됨
        r.onstart = () => { if (rec === r) emit.state('listening'); };
        r.onresult = (e) => {
          if (rec !== r) return; let live = '';
          for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) { emit.final(' ' + t.trim()); } else live += t; }
          emit.partial(live);
        };
        r.onerror = (e) => { why = { 'not-allowed': 'not_granted', 'service-not-allowed': 'not_granted', 'audio-capture': 'no_mic', 'no-speech': 'silent', aborted: 'stopped' }[e.error] || 'upstream_error'; };
        r.onend = () => { if (rec === r) { rec = null; emit.state('idle', why); } };
        emit.state('starting'); try { r.start(); } catch (e) { rec = null; emit.state('idle', 'upstream_error'); }
      },
      stop() { if (rec) rec.stop(); },
    };
  }

  async function fromClaude() {
    const cl = window.claude; if (!cl || typeof cl.use !== 'function') return null;
    let d = null; try { d = await cl.use('dictation'); } catch (e) {} if (!d) return null;
    let language = 'ko';
    d.onPartial((e) => emit.partial(e.text)); d.onFinal((e) => emit.final(e.text)); d.onState((e) => { let why = e.reason; if (why === 'unavailable' && language) { language = ''; why = 'retry'; } emit.state(e.state, why); });
    return {
      start() { // 누른 그 순간에 바로 불러야 함. 한국어를 고를 수 없는 계정이면 다음에 누를 때 쓰는 사람의 기본 언어로
        emit.state('starting'); d.start(language ? { language } : undefined).catch((err) => { const c = err && err.code; if (c === 'unavailable' && language) { language = ''; emit.state('idle', 'retry'); } else emit.state('idle', c); });
      },
      stop() { d.stop().catch(() => {}); },
    };
  }

  I.mic = {
    async find(handlers) { cb = handlers; src = fromBrowser() || (await fromClaude()); return !!src; },
    on: () => on,
    start() { if (!src || on) return; mute = false; src.start(); },
    stop(drop) { if (!src || !on) return; if (drop) mute = true; src.stop(); }, // drop: 뒤늦게 도착하는 말은 버림 (이미 보낸 글에 붙지 않게)
  };
})();
