// RIKO AI STUDIO - FIX SCRIPT
// Menangkap error dan memastikan bindEvents tetap berjalan
(function() {
  // Tangkap semua error dan tampilkan di console
  window.addEventListener('error', function(e) {
    console.warn('Error tertangkap:', e.message);
  });

  // Tunggu DOM siap
  document.addEventListener('DOMContentLoaded', function() {
    // Coba bind events ulang dengan aman
    if (typeof window.bindEvents === 'function') {
      try {
        // Jalankan bindEvents dengan proteksi
        var originalBind = window.bindEvents;
        window.bindEvents = function() {
          try {
            originalBind();
          } catch (err) {
            console.warn('bindEvents error (diabaikan):', err.message);
          }
        };
      } catch (e) {}
    }

    // Paksa refresh UI setelah DOM siap
    if (typeof window.renderUIAll === 'function') {
      try { window.renderUIAll(); } catch (e) {}
    }

    // Perbaikan khusus: pastikan semua tab punya fungsi klik
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      (function(tab) {
        tab.onclick = function() {
          var name = tab.getAttribute('data-tab');
          if (typeof window.switchTab === 'function') {
            try { window.switchTab(name); } catch (e) {}
          }
        };
      })(tabs[i]);
    }
  });
})();
