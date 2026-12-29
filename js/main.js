function isLightTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light';
}

(function () {
      'use strict';

      // Header scroll
      const header = document.getElementById('site-header');
      function handleScroll() {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 10);
      }
      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();

      // Theme toggle
      const rootEl = document.documentElement;
      const themeToggle = document.getElementById('theme-toggle');
      function syncThemeToggle() {
        if (!themeToggle) return;
        const light = isLightTheme();
        themeToggle.setAttribute('aria-pressed', String(light));
        themeToggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      }
      syncThemeToggle();
      if (themeToggle) {
        themeToggle.addEventListener('click', function () {
          const next = isLightTheme() ? 'dark' : 'light';
          rootEl.setAttribute('data-theme', next);
          try { localStorage.setItem('nexapay-theme', next); } catch (e) {}
          syncThemeToggle();
          document.dispatchEvent(new CustomEvent('nexapay:themechange', { detail: { theme: next } }));
        });
      }

      // Smooth scroll for anchor links without slowing down wheel/trackpad scrolling
      document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (e) {
          const id = link.getAttribute('href');
          if (!id || id === '#') return;
          const target = document.querySelector(id);
          if (!target) return;
          e.preventDefault();
          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          if (history.replaceState) history.replaceState(null, '', id);
        });
      });

      // Mobile menu
      const menuToggle = document.getElementById('menu-toggle');
      const navLinks = document.getElementById('nav-links');
      if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function () {
          const isOpen = navLinks.classList.toggle('open');
          menuToggle.setAttribute('aria-expanded', String(isOpen));
          menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        });
        navLinks.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('click', function () {
            navLinks.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.setAttribute('aria-label', 'Open menu');
          });
        });
        document.addEventListener('click', function (e) {
          if (!navLinks.classList.contains('open')) return;
          if (header && !header.contains(e.target)) {
            navLinks.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.setAttribute('aria-label', 'Open menu');
          }
        });
      }

      // FAQ accordion
      document.querySelectorAll('.faq-item').forEach(function (item) {
        const btn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        if (!btn || !answer) return;
        btn.addEventListener('click', function () {
          const isOpen = item.classList.contains('open');
          // close others
          document.querySelectorAll('.faq-item').forEach(function (other) {
            if (other === item) return;
            other.classList.remove('open');
            const b = other.querySelector('.faq-question');
            if (b) b.setAttribute('aria-expanded', 'false');
          });
          item.classList.toggle('open', !isOpen);
          btn.setAttribute('aria-expanded', String(!isOpen));
        });
      });

      // 3D Phone interaction
      const scene = document.getElementById('phone-scene');
      const tilt = document.getElementById('phone-tilt');
      const dragHint = document.getElementById('drag-hint');

      if (scene && tilt) {
        let isPointerDown = false;
        let activePointerId = null;
        let lastX = 0;
        let lastY = 0;
        let rotY = -16;
        let rotX = 8;
        let targetRotY = -16;
        let targetRotX = 8;
        let rafId = null;
        let hasInteracted = false;
        const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
        function applyTransform() { tilt.style.transform = 'rotateY(' + rotY.toFixed(2) + 'deg) rotateX(' + rotX.toFixed(2) + 'deg)'; }
        function animateToTarget() {
          const dx = targetRotY - rotY;
          const dy = targetRotX - rotX;
          rotY += dx * 0.12;
          rotX += dy * 0.12;
          applyTransform();
          if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) { rafId = requestAnimationFrame(animateToTarget); }
          else { rotY = targetRotY; rotX = targetRotX; applyTransform(); rafId = null; }
        }
        function requestUpdate() { if (rafId === null) rafId = requestAnimationFrame(animateToTarget); }
        function setTarget(y, x) { targetRotY = clamp(y, -34, 34); targetRotX = clamp(x, -18, 18); requestUpdate(); }
        function markInteracted() { if (hasInteracted) return; hasInteracted = true; if (dragHint) dragHint.classList.add('hidden'); }

        scene.addEventListener('pointerdown', function (e) {
          if (e.target.closest('.amount-slider') || e.target.closest('.transfer-btn')) return;
          isPointerDown = true; activePointerId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
          scene.classList.add('is-interacting'); scene.setPointerCapture(e.pointerId); markInteracted();
        });
        scene.addEventListener('pointermove', function (e) {
          if (!isPointerDown || e.pointerId !== activePointerId) return;
          const dx = e.clientX - lastX; const dy = e.clientY - lastY;
          lastX = e.clientX; lastY = e.clientY;
          setTarget(targetRotY + dx * 0.45, targetRotX - dy * 0.35);
        });
        function endPointer(e) {
          if (!isPointerDown) return;
          if (activePointerId !== null && e.pointerId !== activePointerId) return;
          isPointerDown = false; activePointerId = null; scene.classList.remove('is-interacting'); setTarget(-14, 7);
        }
        scene.addEventListener('pointerup', endPointer);
        scene.addEventListener('pointercancel', endPointer);
        scene.addEventListener('pointerleave', function () { if (isPointerDown) return; setTarget(-16, 8); });
        scene.addEventListener('mousemove', function (e) {
          if (isPointerDown) return;
          if (window.matchMedia('(pointer: coarse)').matches) return;
          const rect = scene.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          const relY = (e.clientY - rect.top) / rect.height;
          setTarget((relX - 0.5) * 36, (0.5 - relY) * 20);
          markInteracted();
        });
        function handleOrientation(event) {
          if (isPointerDown) return;
          if (typeof event.gamma !== 'number' || typeof event.beta !== 'number') return;
          setTarget(clamp(event.gamma * 0.6, -28, 28), clamp((event.beta - 45) * -0.25, -14, 14));
        }
        if (window.matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window) {
          const DOE = window.DeviceOrientationEvent;
          if (DOE && typeof DOE.requestPermission !== 'function') {
            window.addEventListener('deviceorientation', handleOrientation, true);
          }
        }
      }

      // Amount / conversion calculator
      const slider = document.getElementById('amount-slider');
      const amountDisplay = document.getElementById('amount-display');
      const receiveDisplay = document.getElementById('receive-display');
      const feeDisplay = document.getElementById('fee-display');
      const screenCardAmount = document.getElementById('screen-card-amount');
      const screenCashAmount = document.getElementById('screen-cash-amount');
      const floatCashAmount = document.getElementById('float-cash-amount');
      const processCashAmount = document.getElementById('process-cash-amount');

      function formatINR(num) { return Number(num).toLocaleString('en-IN'); }
      function updateConversion() {
        if (!slider) return;
        const amount = parseInt(slider.value, 10) || 0;
        let feeRate = 0.03;
        if (amount >= 75000) feeRate = 0.02;
        else if (amount >= 40000) feeRate = 0.025;
        const fee = Math.round(amount * feeRate);
        const receive = amount - fee;
        const feePct = (feeRate * 100).toFixed(1).replace(/\.0$/, '') + '%';
        if (amountDisplay) amountDisplay.textContent = formatINR(amount);
        if (receiveDisplay) receiveDisplay.textContent = formatINR(receive);
        if (feeDisplay) feeDisplay.textContent = feePct;
        if (screenCardAmount) screenCardAmount.textContent = formatINR(amount);
        if (screenCashAmount) screenCashAmount.textContent = formatINR(receive);
        if (floatCashAmount) floatCashAmount.textContent = formatINR(receive);
        if (processCashAmount) processCashAmount.textContent = formatINR(receive);
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const pct = ((amount - min) / (max - min)) * 100;
        slider.style.setProperty('--val', pct + '%');
      }
      if (slider) { slider.addEventListener('input', updateConversion); updateConversion(); }

      // Transfer button micro-interaction
      const transferBtn = document.getElementById('transfer-btn');
      const transferBtnText = document.getElementById('transfer-btn-text');
      if (transferBtn && transferBtnText) {
        let resetTimer = null;
        transferBtn.addEventListener('click', function () {
          if (transferBtn.classList.contains('sent')) return;
          transferBtn.classList.add('sent');
          transferBtnText.textContent = 'Cash Request Received!';
          transferBtn.disabled = true;
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            transferBtn.classList.remove('sent');
            transferBtnText.textContent = 'Convert to Cash';
            transferBtn.disabled = false;
          }, 1800);
        });
      }
    })();

      // 3D Globe (canvas) - credit card to cash conversion visualization
      const globeCanvas = document.getElementById('globe-canvas');
      const globeWrap = document.getElementById('globe-wrap');
      if (globeCanvas && globeWrap) {
        const ctx = globeCanvas.getContext('2d');
        const DPR = Math.min(window.devicePixelRatio || 1, 2);
        let W = 720, H = 720, R = 250, cx = 360, cy = 360;

        function resizeGlobe() {
          const rect = globeWrap.getBoundingClientRect();
          const size = Math.floor(Math.min(rect.width, rect.height));
          const isMobile = window.innerWidth <= 767;
          W = size; H = size; cx = W / 2; cy = H / 2; R = size * (isMobile ? 0.42 : 0.36);
          globeCanvas.width = Math.floor(size * DPR);
          globeCanvas.height = Math.floor(size * DPR);
          globeCanvas.style.width = size + 'px';
          globeCanvas.style.height = size + 'px';
          ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        }

        // World map dots (coarse land representation)
        const landRegions = [
          // North America
          {lat:[50,72], lon:[-170,-130]},{lat:[45,70], lon:[-130,-90]},{lat:[25,50], lon:[-125,-95]},{lat:[25,35], lon:[-100,-80]},{lat:[15,30], lon:[-105,-85]},
          // South America
          {lat:[5,12], lon:[-80,-60]},{lat:[-10,5], lon:[-80,-35]},{lat:[-25,-10], lon:[-75,-35]},{lat:[-40,-25], lon:[-75,-55]},{lat:[-55,-40], lon:[-75,-60]},
          // Europe
          {lat:[36,45], lon:[-10,30]},{lat:[45,60], lon:[-10,40]},{lat:[55,72], lon:[5,45]},{lat:[48,55], lon:[2,30]},
          // Africa
          {lat:[20,35], lon:[-15,35]},{lat:[5,20], lon:[-15,45]},{lat:[-10,5], lon:[10,40]},{lat:[-25,-10], lon:[15,40]},{lat:[-35,-25], lon:[18,33]},
          // Middle East
          {lat:[15,35], lon:[35,60]},
          // Russia / North Asia
          {lat:[50,75], lon:[40,180]},{lat:[45,55], lon:[40,140]},
          // South/SE Asia
          {lat:[8,35], lon:[60,100]},{lat:[5,30], lon:[95,120]},{lat:[-8,8], lon:[95,140]},
          // East Asia
          {lat:[20,45], lon:[100,145]},{lat:[30,50], lon:[125,145]},
          // Australia
          {lat:[-35,-12], lon:[113,152]},
          // Greenland
          {lat:[62,82], lon:[-55,-25]},
          // Antarctica hint
          {lat:[-80,-65], lon:[-180,180]}
        ];
        const points = [];
        function inLand(latDeg, lonDeg) {
          for (let i = 0; i < landRegions.length; i++) {
            const r = landRegions[i];
            if (latDeg >= r.lat[0] && latDeg <= r.lat[1] && lonDeg >= r.lon[0] && lonDeg <= r.lon[1]) return true;
          }
          return false;
        }
        // Grid points
        let li = 0;
        for (let lat = -75; lat <= 75; lat += 6, li++) {
          let lo = 0;
          for (let lon = -180; lon < 180; lon += 6, lo++) {
            const land = inLand(lat, lon);
            // keep ocean points sparse, keep land denser
            if (land || (li % 3 === 0 && lo % 3 === 0)) {
              points.push({ lat: lat * Math.PI/180, lon: lon * Math.PI/180, land: land });
            }
          }
        }

        // Network nodes
        const nodes = [];
        for (let i = 0; i < 130; i++) {
          const lat = (Math.random() * 140 - 70);
          const lon = (Math.random() * 360 - 180);
          nodes.push({
            lat: lat * Math.PI/180,
            lon: lon * Math.PI/180,
            phase: Math.random() * Math.PI * 2,
            size: Math.random() * 1.8 + 1.1,
            land: inLand(lat, lon)
          });
        }

        // Conversion arcs (representing card -> cash routes)
        const arcs = [
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: 22 * Math.PI/180, lon: 78 * Math.PI/180 }, progress: 0, speed: 0.0045 },
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: 10 * Math.PI/180, lon: 100 * Math.PI/180 }, progress: 0.35, speed: 0.0035 },
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: 35 * Math.PI/180, lon: 40 * Math.PI/180 }, progress: 0.7, speed: 0.003 },
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: 48 * Math.PI/180, lon: 2 * Math.PI/180 }, progress: 0.2, speed: 0.0028 },
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: 1 * Math.PI/180, lon: 103 * Math.PI/180 }, progress: 0.55, speed: 0.0038 },
          { from: { lat: 16.5 * Math.PI/180, lon: 81.5 * Math.PI/180 }, to: { lat: -10 * Math.PI/180, lon: 130 * Math.PI/180 }, progress: 0.1, speed: 0.0025 }
        ];

        let rotX = 0.45; // tilt
        let rotY = -0.8;
        let targetRotX = 0.45;
        let targetRotY = -0.8;
        let dragging = false;
        let lastX = 0, lastY = 0;
        let autoSpin = 0.0022;
        let t = 0;

        function project(lat, lon, rx, ry) {
          // spherical to 3D
          let x = Math.cos(lat) * Math.sin(lon);
          let y = Math.sin(lat);
          let z = Math.cos(lat) * Math.cos(lon);

          // rotate Y
          const cosY = Math.cos(ry), sinY = Math.sin(ry);
          let x1 = x * cosY + z * sinY;
          let z1 = -x * sinY + z * cosY;
          let y1 = y;

          // rotate X
          const cosX = Math.cos(rx), sinX = Math.sin(rx);
          let y2 = y1 * cosX - z1 * sinX;
          let z2 = y1 * sinX + z1 * cosX;
          let x2 = x1;

          return { x: cx + x2 * R, y: cy - y2 * R, z: z2, depth: z2 };
        }

        // Card -> Cash conversion logos drawn on the globe canvas
        const SKY = [56, 189, 248];
        const EMERALD = [155, 227, 178];
        const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';

        let lightMode = isLightTheme();
        function globePalette() {
          return lightMode ? {
            sky: [2, 132, 199],
            emerald: [21, 128, 61],
            land: [30, 90, 168],
            ocean: [110, 140, 175],
            node: [30, 90, 168],
            grid: 'rgba(30,90,168,0.14)',
            arcGreen: 'rgba(21,128,61,0.32)',
            arcBlue: 'rgba(30,90,168,0.26)',
            partGreen: 'rgba(21,128,61,0.95)',
            partBlue: 'rgba(30,90,168,0.95)',
            haloGreen: 'rgba(21,128,61,0.18)',
            haloBlue: 'rgba(30,90,168,0.14)',
            flowLine: 'rgba(21,128,61,0.22)',
            flowDash: 'rgba(30,90,168,0.55)',
            flowTip: 'rgba(21,128,61,0.92)',
            source: 'rgba(30,90,168,0.95)',
            cardLabel: 'rgba(2,132,199,0.95)',
            cashLabel: 'rgba(21,128,61,0.95)'
          } : {
            sky: SKY,
            emerald: EMERALD,
            land: [210, 235, 255],
            ocean: [170, 200, 235],
            node: [210, 230, 255],
            grid: 'rgba(180,210,255,0.10)',
            arcGreen: 'rgba(155,227,178,0.28)',
            arcBlue: 'rgba(180,210,255,0.22)',
            partGreen: 'rgba(155,227,178,0.95)',
            partBlue: 'rgba(220,235,255,0.95)',
            haloGreen: 'rgba(155,227,178,0.18)',
            haloBlue: 'rgba(220,235,255,0.12)',
            flowLine: 'rgba(155,227,178,0.14)',
            flowDash: 'rgba(210,235,255,0.55)',
            flowTip: 'rgba(155,227,178,0.9)',
            source: 'rgba(255,255,255,0.95)',
            cardLabel: 'rgba(215,235,255,0.85)',
            cashLabel: 'rgba(155,227,178,0.92)'
          };
        }

        function roundedRect(x, y, w, h, r) {
          const rr = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + rr, y);
          ctx.arcTo(x + w, y, x + w, y + h, rr);
          ctx.arcTo(x + w, y + h, x, y + h, rr);
          ctx.arcTo(x, y + h, x, y, rr);
          ctx.arcTo(x, y, x + w, y, rr);
          ctx.closePath();
        }

        function drawLogoBadge(x, y, r, color, phase) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 0.045 + phase);
          const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.1);
          halo.addColorStop(0, rgba(color, 0.24 + pulse * 0.10));
          halo.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, Math.PI * 2); ctx.fill();

          const disc = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
          disc.addColorStop(0, lightMode ? 'rgba(255,255,255,0.97)' : 'rgba(34,52,84,0.94)');
          disc.addColorStop(1, lightMode ? 'rgba(226,238,250,0.97)' : 'rgba(10,18,34,0.96)');
          ctx.fillStyle = disc;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = rgba(color, 0.55 + pulse * 0.3);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 0.012 + phase);
          ctx.strokeStyle = rgba(color, 0.35);
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 5]);
          ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }

        function drawCardIcon(x, y, s) {
          ctx.save();
          ctx.translate(x, y);
          const w = s * 1.32, h = s * 0.9;
          const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          g.addColorStop(0, 'rgba(56,189,248,0.96)');
          g.addColorStop(1, 'rgba(99,102,241,0.92)');
          roundedRect(-w / 2, -h / 2, w, h, s * 0.14);
          ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = 'rgba(10,18,34,0.55)';
          ctx.fillRect(-w / 2, -h * 0.22, w, h * 0.2);
          const chip = s * 0.2;
          roundedRect(-w * 0.34, h * 0.08, chip, chip * 0.76, s * 0.04);
          ctx.fillStyle = '#fde68a'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.2;
          for (let i = 1; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(w * 0.28, h * 0.16, s * 0.08 * i, -0.7, 0.7);
            ctx.stroke();
          }
          ctx.restore();
        }

        function drawCashIcon(x, y, s) {
          ctx.save();
          ctx.translate(x, y);
          const w = s * 1.42, h = s * 0.86;
          const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          g.addColorStop(0, 'rgba(155,227,178,0.96)');
          g.addColorStop(1, 'rgba(52,211,153,0.92)');
          roundedRect(-w / 2, -h / 2, w, h, s * 0.12);
          ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.stroke();
          roundedRect(-w / 2 + s * 0.1, -h / 2 + s * 0.09, w - s * 0.2, h - s * 0.18, s * 0.08);
          ctx.strokeStyle = 'rgba(10,40,28,0.35)'; ctx.stroke();
          ctx.fillStyle = '#0b2218';
          ctx.font = '700 ' + Math.round(s * 0.58) + 'px Sora, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('₹', 0, s * 0.03);
          ctx.restore();
        }

        function quadPoint(x0, y0, x1, y1, x2, y2, p) {
          const m = 1 - p;
          return {
            x: m * m * x0 + 2 * m * p * x1 + p * p * x2,
            y: m * m * y0 + 2 * m * p * y1 + p * p * y2
          };
        }

        function drawConversionFlow(ax, ay, bx, by, arcHeight) {
          const P = globePalette();
          const mx = (ax + bx) / 2, my = Math.min(ay, by) - arcHeight;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(mx, my, bx, by);
          ctx.strokeStyle = P.flowLine;
          ctx.lineWidth = 7; ctx.stroke();
          ctx.strokeStyle = P.flowDash;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = -t * 0.6;
          ctx.stroke();
          ctx.setLineDash([]);

          const tip = quadPoint(ax, ay, mx, my, bx, by, 0.9);
          const prev = quadPoint(ax, ay, mx, my, bx, by, 0.84);
          const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
          ctx.translate(tip.x, tip.y); ctx.rotate(ang);
          ctx.fillStyle = P.flowTip;
          ctx.beginPath();
          ctx.moveTo(0, 0); ctx.lineTo(-9, -4.5); ctx.lineTo(-9, 4.5); ctx.closePath();
          ctx.fill();
          ctx.restore();

          for (let i = 0; i < 3; i++) {
            const p = (t * 0.008 + i / 3) % 1;
            const q = quadPoint(ax, ay, mx, my, bx, by, p);
            const col = i % 2 === 0 ? P.emerald : P.sky;
            ctx.fillStyle = rgba(col, 0.95);
            ctx.beginPath(); ctx.arc(q.x, q.y, 2.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = rgba(col, 0.18);
            ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, Math.PI * 2); ctx.fill();
          }
        }

        function drawConversionLogos() {
          const P = globePalette();
          const badgeR = Math.max(20, R * 0.175);
          const iconS = badgeR * 0.82;
          const bob = Math.sin(t * 0.025) * 3;
          const cardX = cx - R * 0.93, cardY = cy - R * 0.56 + bob;
          const cashX = cx + R * 0.93, cashY = cy - R * 0.56 - bob;

          drawConversionFlow(cardX + badgeR * 0.7, cardY - badgeR * 0.5, cashX - badgeR * 0.7, cashY - badgeR * 0.5, R * 0.42);

          drawLogoBadge(cardX, cardY, badgeR, P.sky, 0);
          drawCardIcon(cardX, cardY, iconS);
          drawLogoBadge(cashX, cashY, badgeR, P.emerald, 1.6);
          drawCashIcon(cashX, cashY, iconS);

          ctx.save();
          ctx.font = '700 ' + Math.max(8, Math.round(badgeR * 0.34)) + 'px "DM Sans", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillStyle = P.cardLabel;
          ctx.fillText('CARD', cardX, cardY + badgeR + 8);
          ctx.fillStyle = P.cashLabel;
          ctx.fillText('CASH', cashX, cashY + badgeR + 8);
          ctx.restore();
        }

        function draw() {
          ctx.clearRect(0, 0, W, H);
          const P = globePalette();

          // outer glow
          const glow = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.15);
          glow.addColorStop(0, lightMode ? 'rgba(30,90,168,0.12)' : 'rgba(120,180,255,0.10)');
          glow.addColorStop(0.6, lightMode ? 'rgba(30,90,168,0.05)' : 'rgba(60,100,170,0.06)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2); ctx.fill();

          // sphere base
          const sphereGrad = ctx.createRadialGradient(cx - R*0.35, cy - R*0.35, R*0.2, cx, cy, R);
          if (lightMode) {
            sphereGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
            sphereGrad.addColorStop(0.45, 'rgba(212,230,248,0.88)');
            sphereGrad.addColorStop(1, 'rgba(160,195,230,0.85)');
          } else {
            sphereGrad.addColorStop(0, 'rgba(90,130,180,0.35)');
            sphereGrad.addColorStop(0.45, 'rgba(30,50,80,0.55)');
            sphereGrad.addColorStop(1, 'rgba(10,18,34,0.95)');
          }
          ctx.fillStyle = sphereGrad;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

          // clip to sphere for internals
          ctx.save();
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();

          // latitude/longitude grid
          ctx.strokeStyle = P.grid;
          ctx.lineWidth = 0.8;
          // longitudes
          for (let lon = -180; lon < 180; lon += 30) {
            ctx.beginPath();
            let started = false;
            for (let lat = -90; lat <= 90; lat += 3) {
              const p = project(lat * Math.PI/180, lon * Math.PI/180, rotX, rotY);
              if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
          }
          // latitudes
          for (let lat = -75; lat <= 75; lat += 15) {
            ctx.beginPath();
            let started = false;
            for (let lon = -180; lon <= 180; lon += 3) {
              const p = project(lat * Math.PI/180, lon * Math.PI/180, rotX, rotY);
              if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
          }

          // world map points (land/ocean)
          points.forEach(pt => {
            const p = project(pt.lat, pt.lon, rotX, rotY);
            if (p.z < -0.12) return;
            if (pt.land) {
              const alpha = 0.28 + p.z * 0.55;
              ctx.fillStyle = rgba(P.land, Math.max(0, Math.min(0.95, alpha)));
              ctx.fillRect(p.x - 1.1, p.y - 1.1, 2.2, 2.2);
            } else {
              const alpha = 0.05 + p.z * 0.10;
              ctx.fillStyle = rgba(P.ocean, Math.max(0, alpha));
              ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2);
            }
          });

          // network nodes
          nodes.forEach(n => {
            const p = project(n.lat, n.lon, rotX, rotY);
            if (p.z < -0.15) return;
            const pulse = 0.6 + Math.sin(t * 0.03 + n.phase) * 0.4;
            const alpha = (0.25 + p.z * 0.55) * pulse;
            ctx.fillStyle = rgba(P.node, Math.max(0, alpha));
            ctx.beginPath();
            ctx.arc(p.x, p.y, n.size * (0.7 + p.z * 0.3), 0, Math.PI * 2);
            ctx.fill();
          });

          // arcs (conversion flows)
          arcs.forEach((arc, idx) => {
            const steps = 60;
            ctx.beginPath();
            let started = false;
            for (let i = 0; i <= steps; i++) {
              const f = i / steps;
              const lat = arc.from.lat + (arc.to.lat - arc.from.lat) * f;
              const lon = arc.from.lon + (arc.to.lon - arc.from.lon) * f;
              // add arc height
              const lift = Math.sin(f * Math.PI) * 0.35;
              const cosLat = Math.cos(lat);
              let x = Math.cos(lat + lift * 0.2) * Math.sin(lon);
              let y = Math.sin(lat + lift * 0.2);
              let z = Math.cos(lat + lift * 0.2) * Math.cos(lon);
              // normalize then lift
              const mag = Math.sqrt(x*x+y*y+z*z);
              x/=mag; y/=mag; z/=mag;
              const scale = 1 + lift * 0.25;
              x*=scale; y*=scale; z*=scale;

              // rotate Y
              const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
              let x1 = x * cosY + z * sinY;
              let z1 = -x * sinY + z * cosY;
              let y1 = y;
              // rotate X
              const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
              let y2 = y1 * cosX - z1 * sinX;
              let z2 = y1 * sinX + z1 * cosX;
              let x2 = x1;

              const sx = cx + x2 * R;
              const sy = cy - y2 * R;
              if (z2 < -0.2) { started = false; continue; }
              if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
            }
            ctx.strokeStyle = idx % 2 === 0 ? P.arcGreen : P.arcBlue;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // moving particle along arc
            arc.progress += arc.speed;
            if (arc.progress > 1) arc.progress = 0;
            const f = arc.progress;
            const lat = arc.from.lat + (arc.to.lat - arc.from.lat) * f;
            const lon = arc.from.lon + (arc.to.lon - arc.from.lon) * f;
            const lift = Math.sin(f * Math.PI) * 0.35;
            let x = Math.cos(lat + lift * 0.2) * Math.sin(lon);
            let y = Math.sin(lat + lift * 0.2);
            let z = Math.cos(lat + lift * 0.2) * Math.cos(lon);
            const mag = Math.sqrt(x*x+y*y+z*z);
            x/=mag; y/=mag; z/=mag;
            const scale = 1 + lift * 0.25;
            x*=scale; y*=scale; z*=scale;
            const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
            let x1 = x * cosY + z * sinY;
            let z1 = -x * sinY + z * cosY;
            let y1 = y;
            const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
            let y2 = y1 * cosX - z1 * sinX;
            let z2 = y1 * sinX + z1 * cosX;
            let x2 = x1;
            if (z2 > -0.1) {
              const sx = cx + x2 * R;
              const sy = cy - y2 * R;
              ctx.fillStyle = idx % 2 === 0 ? P.partGreen : P.partBlue;
              ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI*2); ctx.fill();
              ctx.fillStyle = idx % 2 === 0 ? P.haloGreen : P.haloBlue;
              ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI*2); ctx.fill();
            }
          });

          // source point (Bhimavaram approx)
          const src = project(16.5 * Math.PI/180, 81.5 * Math.PI/180, rotX, rotY);
          if (src.z > -0.2) {
            ctx.fillStyle = P.source;
            ctx.beginPath(); ctx.arc(src.x, src.y, 3.5, 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = lightMode ? 'rgba(21,128,61,0.85)' : 'rgba(155,227,178,0.8)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(src.x, src.y, 8 + Math.sin(t*0.06)*2, 0, Math.PI*2); ctx.stroke();
            ctx.fillStyle = P.haloGreen;
            ctx.beginPath(); ctx.arc(src.x, src.y, 14 + Math.sin(t*0.06)*2, 0, Math.PI*2); ctx.fill();
          }

          ctx.restore();

          // sphere rim
          ctx.strokeStyle = lightMode ? 'rgba(30,90,168,0.28)' : 'rgba(160,200,255,0.22)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

          // subtle highlight rim
          const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
          rim.addColorStop(0, lightMode ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)');
          rim.addColorStop(0.4, 'rgba(255,255,255,0.0)');
          rim.addColorStop(1, lightMode ? 'rgba(30,90,168,0.22)' : 'rgba(140,200,255,0.18)');
          ctx.strokeStyle = rim;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, R + 0.5, 0, Math.PI * 2); ctx.stroke();

          // atmosphere
          const atmo = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.18);
          atmo.addColorStop(0, lightMode ? 'rgba(30,90,168,0.10)' : 'rgba(120,180,255,0.12)');
          atmo.addColorStop(1, 'rgba(120,180,255,0)');
          ctx.fillStyle = atmo;
          ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill();

          // Card -> Cash conversion logos
          drawConversionLogos();
        }

        let globeVisible = true;
        let globeRafId = null;
        function animate() {
          globeRafId = null;
          if (!globeVisible || document.hidden) return;
          t += 1;
          if (!dragging) {
            targetRotY += autoSpin;
          }
          rotX += (targetRotX - rotX) * 0.08;
          rotY += (targetRotY - rotY) * 0.08;
          draw();
          globeRafId = requestAnimationFrame(animate);
        }
        function scheduleGlobe() {
          if (globeRafId === null && globeVisible && !document.hidden) {
            globeRafId = requestAnimationFrame(animate);
          }
        }
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (entries) {
            globeVisible = entries[0].isIntersecting;
            scheduleGlobe();
          }, { rootMargin: '120px' }).observe(globeWrap);
        }
        document.addEventListener('visibilitychange', scheduleGlobe);
        document.addEventListener('nexapay:themechange', function (e) {
          lightMode = e.detail.theme === 'light';
          draw();
        });

        // Interaction
        globeWrap.addEventListener('pointerdown', (e) => {
          dragging = true;
          lastX = e.clientX; lastY = e.clientY;
          globeWrap.setPointerCapture(e.pointerId);
        });
        globeWrap.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX; lastY = e.clientY;
          targetRotY += dx * 0.005;
          targetRotX += dy * 0.005;
          targetRotX = Math.max(-1.2, Math.min(1.2, targetRotX));
        });
        function endDrag(e){ dragging = false; }
        globeWrap.addEventListener('pointerup', endDrag);
        globeWrap.addEventListener('pointercancel', endDrag);
        globeWrap.addEventListener('pointerleave', endDrag);

        // Hover parallax (desktop)
        globeWrap.addEventListener('mousemove', (e) => {
          if (dragging) return;
          if (window.matchMedia('(pointer: coarse)').matches) return;
          const rect = globeWrap.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          targetRotX = 0.45 + ny * 0.25;
          // don't hard-set rotY so auto spin continues; just nudge
        });

        window.addEventListener('resize', function () { resizeGlobe(); draw(); });
        resizeGlobe();
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) {
          autoSpin = 0;
          draw();
        } else {
          scheduleGlobe();
        }
      }



      // Interactive background dot grid
      const bgDots = document.getElementById('bg-dots');
      if (bgDots) {
        const dctx = bgDots.getContext('2d');
        let dw = 0, dh = 0, dpr = 1;
        let mouse = { x: -9999, y: -9999, active: false };
        let dots = [];
        let dotsLight = isLightTheme();
        const spacing = window.innerWidth < 768 ? 40 : 32;

        function buildDots() {
          dots = [];
          const cols = Math.ceil(dw / spacing) + 2;
          const rows = Math.ceil(dh / spacing) + 2;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              dots.push({ x: c * spacing, y: r * spacing });
            }
          }
        }

        function resizeDots() {
          dw = window.innerWidth;
          dh = window.innerHeight;
          dpr = 1;
          bgDots.width = Math.floor(dw * dpr);
          bgDots.height = Math.floor(dh * dpr);
          bgDots.style.width = dw + 'px';
          bgDots.style.height = dh + 'px';
          dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          buildDots();
        }

        let dotsRafId = null;
        function scheduleDots() {
          if (dotsRafId !== null) return;
          dotsRafId = requestAnimationFrame(function () {
            dotsRafId = null;
            drawDots();
          });
        }

        function drawDots() {
          dctx.clearRect(0, 0, dw, dh);
          const highlighted = [];
          const maxDist = 160;
          // Batch static dots into a single path for fast redraws
          dctx.fillStyle = dotsLight ? 'rgba(20,33,58,0.14)' : 'rgba(255,255,255,0.18)';
          dctx.beginPath();
          for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            const dx = dot.x - mouse.x;
            const dy = dot.y - mouse.y;
            if (dx * dx + dy * dy < maxDist * maxDist) {
              highlighted.push({ x: dot.x, y: dot.y, dx: dx, dy: dy, dist: Math.sqrt(dx * dx + dy * dy) });
            } else {
              dctx.moveTo(dot.x + 1.2, dot.y);
              dctx.arc(dot.x, dot.y, 1.2, 0, Math.PI * 2);
            }
          }
          dctx.fill();

          // Only dots near the cursor need individual styling
          for (let i = 0; i < highlighted.length; i++) {
            const d = highlighted[i];
            const t = 1 - d.dist / maxDist;
            const radius = 1.2 + t * 2.6;
            const alpha = 0.18 + t * 0.75;
            const pull = t * 4;
            const ox = (d.dx / (d.dist || 1)) * -pull;
            const oy = (d.dy / (d.dist || 1)) * -pull;
            const hx = d.x + ox, hy = d.y + oy;
            dctx.beginPath();
            dctx.fillStyle = dotsLight ? 'rgba(21, 128, 61,' + alpha.toFixed(3) + ')' : 'rgba(155, 227, 178,' + alpha.toFixed(3) + ')';
            dctx.arc(hx, hy, radius, 0, Math.PI * 2);
            dctx.fill();
            if (d.dist < 70) {
              dctx.beginPath();
              dctx.strokeStyle = dotsLight ? 'rgba(21,128,61,' + (0.08 * t).toFixed(3) + ')' : 'rgba(155,227,178,' + (0.08 * t).toFixed(3) + ')';
              dctx.lineWidth = 0.8;
              dctx.moveTo(hx, hy);
              dctx.lineTo(mouse.x, mouse.y);
              dctx.stroke();
            }
          }
        }

        window.addEventListener('mousemove', function (e) {
          mouse.x = e.clientX;
          mouse.y = e.clientY;
          mouse.active = true;
          scheduleDots();
        }, { passive: true });
        window.addEventListener('mouseleave', function () {
          mouse.x = -9999; mouse.y = -9999; mouse.active = false;
          scheduleDots();
        });
        window.addEventListener('touchmove', function (e) {
          if (e.touches && e.touches[0]) {
            mouse.x = e.touches[0].clientX;
            mouse.y = e.touches[0].clientY;
            mouse.active = true;
            scheduleDots();
          }
        }, { passive: true });
        window.addEventListener('touchend', function () {
          mouse.x = -9999; mouse.y = -9999; mouse.active = false;
          scheduleDots();
        });

        document.addEventListener('nexapay:themechange', function (e) {
          dotsLight = e.detail.theme === 'light';
          scheduleDots();
        });

        window.addEventListener('resize', function () { resizeDots(); scheduleDots(); });
        resizeDots();
        scheduleDots();
      }
