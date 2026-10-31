const CONFIG = { name: "Mom" };   // change this to what you call your mom
document.querySelectorAll(".nm").forEach(e => e.textContent = CONFIG.name);
document.title = "Happy Birthday, " + CONFIG.name + "!";

const $ = id => document.getElementById(id);
const cake = $("cake"), hint = $("hint");
let lit = true, stream = null, ctx = null, raf = 0;

/* 1. open the gift box */
$("gift").addEventListener("click", () => {
  const g = $("gift");
  if (g.classList.contains("open")) return;
  g.classList.add("open");
  setTimeout(() => {
    $("s1").classList.remove("on");
    $("s2").classList.add("on");
  }, 1700);
});

// 2. blow out the candles (microphone, or tap the cake)
async function startMic() {
  if (!lit || stream) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    let loud = 0;
    hint.textContent = "Listening… blow gently towards your phone or laptop.";
    (function loop() {
      if (!lit) return;
      an.getByteTimeDomainData(buf);
      let s = 0;
      for (const v of buf) { const d = (v - 128) / 128; s += d * d; }
      const rms = Math.sqrt(s / buf.length);
      cake.style.setProperty("--wind", Math.min(rms * 4, 1));
      loud = rms > 0.2 ? loud + 1 : Math.max(0, loud - 1);
      if (loud > 14) return blow();
      raf = requestAnimationFrame(loop);
    })();
  } catch (e) {
    stream = null;
    hint.textContent = "The microphone isn’t available. Tap the cake to blow out the candles.";
  }
}
function stopMic() {
  cancelAnimationFrame(raf);
  if (stream) stream.getTracks().forEach(t => t.stop());
  if (ctx) ctx.close().catch(() => {});
  stream = ctx = null;
}
function blow() {
  if (!lit) return;
  lit = false;
  stopMic();
  cake.style.setProperty("--wind", 0);
  cake.classList.add("out");
  document.querySelectorAll(".candle").forEach(c => {
    for (let i = 0; i < 3; i++) {
      const s = document.createElement("i");
      s.className = "smoke";
      s.style.setProperty("--dx", (Math.random() * 30 - 15) + "px");
      s.style.animationDelay = i * 0.25 + "s";
      c.appendChild(s);
      setTimeout(() => s.remove(), 2400);
    }
  });
  setTimeout(() => {
    $("ask").hidden = true;
    $("act").hidden = true;
    $("msg").hidden = false;
    confetti();
  }, 900);
}
$("mic").addEventListener("click", startMic);
cake.addEventListener("click", blow);
cake.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); blow(); } });
$("again").addEventListener("click", () => {
  lit = true;
  cake.classList.remove("out");
  $("msg").hidden = true;
  $("ask").hidden = false;
  $("act").hidden = false;
  hint.textContent = "Or tap the cake to blow out the candles.";
});

/* 3. confetti on a canvas */
const cv = $("fx"), c2 = cv.getContext("2d");
let W = 0, H = 0, P = [], going = false;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
function fit() { W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; }
fit(); addEventListener("resize", fit);
function confetti() {
  const cols = ["#ff6f9f", "#ffc83d", "#6fc6ff", "#9be37a", "#c58bff", "#ff8a4d"];
  for (let i = 0; i < 170; i++) {
    P.push({
      x: W / 2, y: H * 0.42,
      vx: (Math.random() - 0.5) * 18 * DPR, vy: (-Math.random() * 15 - 4) * DPR,
      s: (Math.random() * 6 + 5) * DPR, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
      col: cols[i % cols.length]
    });
  }
  if (!going) { going = true; tick(); }
}
function tick() {
  c2.clearRect(0, 0, W, H);
  P = P.filter(p => p.y < H + 30);
  for (const p of P) {
    p.vy += 0.34 * DPR; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    c2.save(); c2.translate(p.x, p.y); c2.rotate(p.r);
    c2.fillStyle = p.col; c2.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    c2.restore();
  }
  if (P.length) requestAnimationFrame(tick); else going = false;
}