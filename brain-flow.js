/* AI Lead Finders: brain flow hero. The brain keeps sending bursts of halftone dots
   out to every house, map pin and the calendar. Each one lights up as its info
   arrives. No libraries. */
(function () {
  var opt = Object.assign({
    image: '6ac4ac81c478ac5535fbb15d', // part of the hero image's address
    seconds: 3,        // time between sends
    dot: 1,            // dot size
    strength: 1,       // brightness
    out: '#8feaff',    // colour of the info travelling out
    glow: '#fdbd45'    // colour a map pin lights up
  }, window.BRAIN_FLOW || {});
  var W = 1672, H = 941, GAP = 6.6, UNIT = 600, L = .9; // L: distance between sends
  var BX = 1182, BY = 420, RX = 130, RY = 106;

  // Traced on the image: [start distance, speed factor, half width, points]
  var PATHS = [
    [.18, 1, 15, [[1070,420],[1050,408],[1015,392],[975,362],[945,342],[905,331],[870,330],[833,322]]],
    [.50, 1, 7, [[905,331],[890,311],[880,287]]],
    [.20, 1, 8, [[1058,400],[1005,364],[975,330],[945,303],[934,296]]],
    [.20, 1, 8, [[1068,384],[1040,372],[1018,350],[1004,325]]],
    [.18, 1, 9, [[1070,420],[1018,419],[965,417]]],
    [.18, 1, 11, [[1070,422],[1030,433],[1000,447],[975,465],[950,479],[930,483],[910,483],[880,479],[850,476],[819,480]]],
    [.18, 1, 14, [[1070,424],[1045,436],[1020,447],[1000,466],[975,490],[945,508],[912,513]]],
    [.20, 1, 8, [[1060,460],[1035,472],[1018,492],[995,520],[970,537],[940,548],[911,551]]],
    [.21, 1, 7, [[1300,404],[1335,400],[1365,401]]],
    [.21, 1, 13, [[1310,431],[1330,436],[1345,442],[1362,453]]],
    [.21, 1, 7, [[1300,470],[1327,476],[1345,484],[1359,489]]],
    [.23, 1, 6, [[1318,482],[1324,491],[1335,501],[1358,505]]],
    [.08, .8, 19, [[1182,470],[1182,550],[1182,628]]],
    [.29, .42, 9, [[1182,628],[1135,650],[1080,652],[1022,651],[965,664],[914,686]]],
    [.49, .42, 8, [[914,686],[924,702],[960,709],[1005,727],[1061,738]]],
    [.60, .42, 9, [[1061,738],[1100,748],[1165,756],[1240,768],[1300,791],[1388,824],[1450,838],[1520,824]]]
  ];
  // Places the flow arrives: [arrival, speed factor, entry point, corners, wash]
  var AREAS = [
    [.53, .5, [880,287], [[815,172],[936,205],[935,298],[815,271]], .42],
    [.60, .5, [833,322], [[692,270],[832,298],[832,387],[692,377]], .42],
    [.36, .5, [1004,325], [[963,241],[1045,263],[1045,332],[963,315]], .42],
    [.36, .5, [965,417], [[870,369],[964,377],[964,450],[870,448]], .42],
    [.62, .5, [819,480], [[685,435],[812,437],[819,518],[685,532]], .42],
    [.47, .5, [911,530], [[803,518],[911,508],[911,586],[803,604]], .42],
    [.30, .8, [1362,440], [[1367,378],[1637,346],[1632,577],[1356,558]], .46],
    [.62, .6, [1485,580], [[1258,604],[1322,567],[1480,578],[1520,610],[1545,650],[1520,700],[1262,690]], .5, 1]
  ];
  // Map pins: [arrival, tip x, tip y, pin height, on the ground?]
  var PINS = [[.34,1127,640,20,1],[.40,1022,650,20,1],[.49,914,685,29,1],[.60,1061,737,51,1],[.94,1521,819,85,1],
              [.60,930,227,40],[.62,826,311,30],[.41,1042,278,30],[.38,960,392,27],[.65,812,455,37],[.48,905,526,32]];

  function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function rgb(h) { h = parseInt(h.slice(1), 16); return [h >> 16, h >> 8 & 255, h & 255]; }
  function curve(p) { // Catmull-Rom samples
    var o = [], i, k, t;
    for (i = 0; i < p.length - 1; i++) for (k = 0; k < 14; k++) {
      t = k / 14; var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); }));
    }
    o.push(p[p.length - 1]); return o;
  }
  function area(poly, x, y) { // [inside?, distance to edge]
    var inn = false, m = 1e9;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j], dx = b[0] - a[0], dy = b[1] - a[1];
      if ((a[1] > y) !== (b[1] > y) && x < dx * (y - a[1]) / dy + a[0]) inn = !inn;
      var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    }
    return [inn, m];
  }
  function build() { // one entry per dot: x, y, distance from brain, weight, passing wave only
    var lines = PATHS.map(function (p) {
      var c = curve(p[3]), s = 0;
      return { hw: p[2], pts: c.map(function (q, i) { if (i) s += Math.hypot(q[0] - c[i-1][0], q[1] - c[i-1][1]); return [q[0], q[1], p[0] + s * p[1] / UNIT]; }) };
    });
    var cells = [], row = 0;
    for (var y = 160; y < 880; y += GAP / 2, row++) for (var x = 670 + (row % 2) * GAP / 2; x < 1665; x += GAP) {
      var w = 0, d = 0, f = 0, r = Math.hypot((x - BX) / RX, (y - BY) / RY);
      if (r < 1 && !(Math.abs(x - BX) < 37 && Math.abs(y - BY) < 37)) { w = .62 * smooth(1, .86, r) + .12; d = r * .2; }
      lines.forEach(function (l) {
        var m = 1e9, md = 0;
        l.pts.forEach(function (q) { var e = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); if (e < m) { m = e; md = q[2]; } });
        var v = Math.exp(-m / (l.hw * l.hw * .6)); if (v > w && v > .12) { w = v; d = md; f = 0; }
      });
      AREAS.forEach(function (a) {
        var q = area(a[3], x, y); if (!q[0] && q[1] > 5) return;
        var rim = a[5] ? 0 : .8 * Math.exp(-q[1] * q[1] / 12), v = Math.max(q[0] ? a[4] * (a[5] ? smooth(0, 30, q[1]) : 1) : 0, rim);
        if (v > w) { w = v; f = rim < a[4] ? 1 : 0; d = a[0] + Math.hypot(x - a[2][0], y - a[2][1]) * a[1] / UNIT; }
      });
      if (w > .1) cells.push([x, y, d, w, f]);
    }
    return cells;
  }
  var CELLS;
  var VS = 'attribute vec4 c;attribute vec2 k;uniform vec4 m;uniform vec2 z;uniform float F,P,S;varying float v;' +
    'void main(){float e=F-c.z,u=0.;' +
    'if(e>0.){e=mod(e,' + L + ');float head=smoothstep(0.,.02,e);' +
    'u=.13+head*(1.15*exp(-e/.075)+.6*pow(.5+.5*cos(e*6.28318/.1),3.)*exp(-e/.28));' + // burst, then trailing packets
    'if(k.x>.5)u=1.5*head*exp(-pow(e/.06,2.));}' + // over photos the burst passes, then clears
    'if(c.z<.2)u=max(u,.2+.08*sin(P*6.28318-c.z*25.));' + // the brain never goes dark
    'v=min(1.,u*c.w*k.y*S);gl_Position=v<.05?vec4(2.,2.,2.,1.):vec4((c.xy*m.x+m.yz)/z*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=m.w;}';
  var FS = 'precision mediump float;varying float v;uniform vec3 C;uniform float R,A;' +
    'void main(){vec2 p=gl_PointCoord-.5;if(abs(p.x)+abs(p.y)>.5)discard;' +
    'float d=(1.-smoothstep(R*sqrt(v)-A,R*sqrt(v)+A,length(p)))*(.45+.55*v),s=(1.-d)*(.1+.45*v);' +
    'gl_FragColor=vec4(C*d+vec3(0.,.04,.15)*s,d+s);}';
  function dots(cv) {
    var g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
    var pr = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (x) { var o = g.createShader(x[0]); g.shaderSource(o, x[1]); g.compileShader(o); g.attachShader(pr, o); });
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null; g.useProgram(pr);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    var c = g.getAttribLocation(pr, 'c'), k = g.getAttribLocation(pr, 'k'), U = {};
    g.enableVertexAttribArray(c); g.enableVertexAttribArray(k); g.vertexAttribPointer(c, 4, g.FLOAT, false, 24, 0); g.vertexAttribPointer(k, 2, g.FLOAT, false, 24, 16);
    'mzFPSCRA'.split('').forEach(function (n) { U[n] = g.getUniformLocation(pr, n); });
    return {
      load: function (dim) { var a = new Float32Array(CELLS.length * 6); CELLS.forEach(function (q, i) { a.set([q[0], q[1], q[2], q[3], q[4], dim[i]], i * 6); }); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); g.viewport(0, 0, cv.width, cv.height); },
      draw: function (F, P, col, s, ox, oy) {
        var px = GAP * s; g.uniform4f(U.m, s, ox, oy, px); g.uniform2f(U.z, cv.width, cv.height); g.uniform1f(U.F, F); g.uniform1f(U.P, P); g.uniform1f(U.S, opt.strength);
        g.uniform3f(U.C, col[0] / 255, col[1] / 255, col[2] / 255); g.uniform1f(U.R, .5 * opt.dot); g.uniform1f(U.A, .7 / px);
        g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.POINTS, 0, CELLS.length);
      }
    };
  }

  function attach(bg) {
    if (bg.querySelector('canvas[data-brain-flow]')) return;
    CELLS = CELLS || build();
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cv.setAttribute('data-brain-flow', ''); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    var gc = cv.cloneNode(); bg.appendChild(gc); bg.appendChild(cv); // dots below, glows above
    var gl = dots(gc);
    var w, h, s, ox, oy, dpr, dim, seen = true, clock = 0, last = 0;
    function fit() {
      var b = bg.getBoundingClientRect(); w = b.width; h = b.height; if (!w || !h) return;
      dpr = Math.min(2, devicePixelRatio || 1); cv.width = gc.width = Math.round(w * dpr); cv.height = gc.height = Math.round(h * dpr);
      s = Math.max(w / W, h / H); // same maths as background-size: cover
      var p = getComputedStyle(bg).backgroundPosition.split(' ').map(parseFloat);
      ox = (w - W * s) * (isNaN(p[0]) ? 50 : p[0]) / 100; oy = (h - H * s) * (isNaN(p[1]) ? 50 : p[1]) / 100;
      // keep the headline readable: quieter dots behind text
      var box = [].map.call(bg.parentElement.querySelectorAll('h1,h2,p'), function (e) { var r = document.createRange(); r.selectNodeContents(e); r = r.getBoundingClientRect(); return [(r.left - b.left - ox) / s - 12, (r.top - b.top - oy) / s - 8, (r.right - b.left - ox) / s + 12, (r.bottom - b.top - oy) / s + 8]; });
      dim = CELLS.map(function (c) { return box.some(function (r) { return c[0] > r[0] && c[0] < r[2] && c[1] > r[1] && c[1] < r[3]; }) ? .22 : 1; });
      if (gl) gl.load(dim);
      if (still) draw(1.05);
    }
    function pin(x, y, h) { // map pin outline with its hole
      var r = h * .31, cy = y - h + r;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - r * .55, y - h * .3, x - r * .9, cy + r * .44);
      g.arc(x, cy, r, Math.PI - .45, .45); g.quadraticCurveTo(x + r * .55, y - h * .3, x, y);
      g.moveTo(x + r * .42, cy); g.arc(x, cy, r * .42, 0, 6.2832, true);
    }
    function halo(x, y, r, c, al) {
      var G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(' + c + ',' + al + ')'); G.addColorStop(.35, 'rgba(' + c + ',' + al * .4 + ')'); G.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // 0 before the info arrives, 1 on arrival, then a slow fade that never quite goes out
    function got(F, d) { var e = F - d; if (e <= 0) return 0; var m = e % L, now = smooth(0, .03, m); return Math.max(now * (.3 + .7 * Math.exp(-Math.pow(m / .5, 2))), e > L ? .33 : 0); }
    function draw(F) {
      var a = rgb(opt.out), out = a.join(), gw = rgb(opt.glow), glow = gw.join(), S = Math.min(1, opt.strength);
      if (gl) gl.draw(F, F / L, a, s * dpr, ox * dpr, oy * dpr);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
      g.globalCompositeOperation = 'lighter';
      var beat = (F % L) / L; // the chip charges up, then fires
      halo(BX, BY, 110, out, (.2 + .6 * Math.max(Math.exp(-beat * 9), smooth(.75, 1, beat))) * S);
      halo(1445, 496, 75, glow, .8 * got(F, .46) * S); // the booked day
      PINS.forEach(function (z) {
        var v = got(F, z[0]) * S; if (!v) return;
        var x = z[1], y = z[2], h = z[3], cy = y - h * .69, m = ((F - z[0]) % L) / .42;
        g.globalCompositeOperation = 'lighter';
        halo(x, cy, h * 1.5 + 16, glow, .85 * v);
        if (z[4]) { g.save(); g.translate(x, y); g.scale(1, .28); halo(0, 0, h * 1.5 + 12, glow, .9 * v); g.restore(); }
        if (m < 1) [0, .28].forEach(function (o) { // ripple: received
          var q = m - o; if (q <= 0) return; var R = (h * .5 + 8) * (.4 + 1.5 * q);
          g.strokeStyle = 'rgba(' + glow + ',' + .95 * (1 - m) * S + ')'; g.lineWidth = 2.6;
          g.beginPath(); g.ellipse(x, z[4] ? y : cy, R, z[4] ? R * .28 : R, 0, 0, 6.2832); g.stroke();
        });
        g.globalCompositeOperation = 'source-over';
        var hot = Math.max(0, v - .55) * 1.1; // white-hot on arrival
        pin(x, y, h); g.fillStyle = 'rgba(' + gw.map(function (c) { return Math.round(c + (255 - c) * hot); }).join() + ',' + Math.min(1, v * 1.25) + ')'; g.fill('evenodd');
      });
      g.globalCompositeOperation = 'source-over';
    }
    function tick(t) {
      if (!cv.isConnected) return;
      requestAnimationFrame(tick);
      var dt = Math.min(.05, (t - last) / 1000); last = t;
      if (!seen || !w || still || api.hold != null) { if (api.hold != null && w) draw(api.hold); return; }
      clock += dt * L / opt.seconds; if (clock > 3 * L) clock -= L; draw(clock);
    }
    new ResizeObserver(fit).observe(bg);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }).observe(bg);
    if (document.fonts) document.fonts.ready.then(fit);
    fit(); requestAnimationFrame(tick);
  }
  function find() {
    document.querySelectorAll('.bg,[data-brain-hero]').forEach(function (e) {
      if (e.hasAttribute('data-brain-hero') || getComputedStyle(e).backgroundImage.indexOf(opt.image) > -1) attach(e);
    });
  }
  var api = window.BrainFlow = { opt: opt, hold: null };
  find(); var tries = 0, id = setInterval(function () { find(); if (++tries > 20) clearInterval(id); }, 700);
})();
