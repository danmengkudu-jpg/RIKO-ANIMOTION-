// RIKO AI STUDIO ULTIMATE — voice.js
// Nada suara berbeda per karakter (pitch & kecepatan)

(function () {
  function ensureVoices(project) {
    if (!project || !Array.isArray(project.characters)) return;
    project.characters.forEach(function (c, idx) {
      if (typeof c.voicePitch !== 'number') {
        // Karakter 1 (misal Budi) lebih berat, karakter 2 (Sari) lebih tinggi
        c.voicePitch = (idx % 2 === 0) ? 0.8 : 1.3;
      }
      if (typeof c.voiceRate !== 'number') {
        c.voiceRate = (idx % 2 === 0) ? 0.95 : 1.08;
      }
    });
  }

  function findSpeakerProfile() {
    try {
      var appObj = window.app;
      if (!appObj || !appObj.project) return { pitch: 1, rate: 1 };
      ensureVoices(appObj.project);

      var scenes = appObj.project.scenes || [];
      var sc = scenes[appObj.sceneIdx || 0];
      if (!sc) return { pitch: 1, rate: 1 };

      var speakerId = sc.dialogue && sc.dialogue.speakerId;
      if (!speakerId) return { pitch: 1, rate: 1 };

      var chars = appObj.project.characters || [];
      for (var i = 0; i < chars.length; i++) {
        if (chars[i].id === speakerId) {
          return {
            pitch: chars[i].voicePitch || 1,
            rate: chars[i].voiceRate || 1
          };
        }
      }
    } catch (e) {}
    return { pitch: 1, rate: 1 };
  }

  function speakWithProfile(text, profileOrLang) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();

      var p = findSpeakerProfile();

      if (typeof profileOrLang === 'object' && profileOrLang) {
        if (typeof profileOrLang.pitch === 'number') p.pitch = profileOrLang.pitch;
        if (typeof profileOrLang.rate === 'number') p.rate = profileOrLang.rate;
      }

      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'id-ID';
      u.pitch = Math.max(0.5, Math.min(2, p.pitch));
      u.rate = Math.max(0.5, Math.min(2, p.rate));
      u.volume = 1;

      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var chosen = null;
      for (var i = 0; i < voices.length; i++) {
        var lg = (voices[i].lang || '').toLowerCase();
        if (lg.indexOf('id') === 0 || lg.indexOf('ms') === 0) {
          chosen = voices[i];
          break;
        }
      }
      if (chosen) u.voice = chosen;

      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // Timpa fungsi speakText bawaan engine supaya otomatis pakai profil suara karakter
  function hookEngine() {
    if (window.RikoEngine && typeof window.RikoEngine.speakText === 'function') {
      window.RikoEngine.speakText = speakWithProfile;
      return true;
    }
    return false;
  }

  if (!hookEngine()) {
    window.addEventListener('DOMContentLoaded', hookEngine);
    setTimeout(hookEngine, 300);
    setTimeout(hookEngine, 1000);
  }

  // Pastikan profil suara ada saat proyek baru dibuat / dimuat
  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (window.app && window.app.project) {
        ensureVoices(window.app.project);
      }
    }, 500);
  });

  window.RikoVoice = {
    ensureVoices: ensureVoices,
    speakWithProfile: speakWithProfile
  };
})();
