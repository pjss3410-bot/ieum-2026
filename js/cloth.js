/* IEUM 이음 — 08 마주하기의 천: 털실로 짠 부드러운 직물
   짜인 칸(색·위아래)을 그대로 받아, 화면에서는 ① 바람에 천천히 일렁이고 눌리면 들어가는 천의 움직임(격자)과
   ② 꼬인 털실·잔털·올 풀린 가장자리(픽셀 셰이더)로 다시 그림. 길이 단위는 '천의 폭 = 1' */
(function () {
  const I = window.IEUM, S = I.scene, U = I.util;
  const M = 0.05, FR = 0.1; // 천 바깥으로 더 그리는 여유(잔털) · 아래쪽 술 길이
  const VS = `#version 300 es
  layout(location=0) in vec2 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aN; uniform vec2 uRes; out vec2 vUv; out vec3 vN;
  void main(){ vUv=aUv; vN=aN; gl_Position=vec4(aPos.x/uRes.x*2.-1., 1.-aPos.y/uRes.y*2., 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2D;
  in vec2 vUv; in vec3 vN; out vec4 o;
  uniform sampler2D uCells; uniform vec2 uN; uniform float uAsp, uLit, uT; uniform vec4 uLight; uniform vec3 uWarp, uLc;
  float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float ridge(vec2 p){ return 1.-abs(2.*vn(p)-1.); }
  vec4 cell(ivec2 c){ return texelFetch(uCells, clamp(c, ivec2(0), ivec2(uN)-1), 0); }
  vec3 wrp(ivec2 c){ return texelFetch(uCells, clamp(c, ivec2(0), ivec2(uN)-1)+ivec2(0,int(uN.y)), 0).rgb; } // 그 자리의 날실 색 (아래 절반에 담김)
  // 털실 한 올: a = 올을 가로지르는 자리(-1~1), s = 올을 따라간 길이
  vec3 strand(vec3 col, float a, float s, float seed){
    float h = sqrt(max(0., 1.-a*a*.92));
    float ply = .5+.5*sin(6.2832*(s*.85 + a*.42) + seed);                 // 두 겹을 꼰 결
    float fib = vn(vec2(s*3.1+a*1.6+seed, a*5.+seed*3.)) - .5;             // 솜털의 얼룩
    float sh = .58 + .4*h + .1*(ply-.5)*h + .2*fib - a*.09;
    vec3 c = col*sh; float rim = pow(1.-h, 1.6);
    return mix(c, col*.86+.035, rim*.34);                                  // 가장자리의 보송한 빛 (털이 빛을 머금음)
  }
  vec4 yarn(vec2 q){
    vec2 q0=q;
    q += (vec2(vn(q*vec2(.31,.62)+3.1), vn(q*vec2(.27,.19)+17.7))-.5)*vec2(.55,.8)
       + vec2(vn(q0*vec2(2.2,8.5))-.5, vn(q0*vec2(5.5,2.6)+9.)-.5)*vec2(.34,.2); // 손으로 짠 듯 올이 조금씩 휘어짐
    vec2 f=fract(q); ivec2 c=ivec2(floor(q));
    // 옆 가장자리의 잔털
    float ed = max(-q.x, q.x-uN.x), et = max(-q.y, q.y-uN.y);
    if (ed>0. || et>0.) {
      if (et>0. && q.y>uN.y) { // 아래쪽 술: 날실 두 올씩 모여 늘어짐
        float d = (q.y-uN.y)/uN.y*uAsp/${FR.toFixed(3)}; float sx = q0.x/1.25 + (vn(vec2(q0.x*.21, d*1.7+uT*.12))-.5)*2.4*d, id=floor(sx); float a=(fract(sx)-.5+(hash(vec2(id,9.))-.5)*.5*d)/(.40-.2*d);
        float len=.5+.46*hash(vec2(id,5.)); float al=smoothstep(1.,.6,abs(a))*smoothstep(len,len-.3,d)*(1.-.25*d);
        al=max(al, .4*smoothstep(.84,1.,ridge(vec2(q0.x*1.9+d*2.,d*3.)))*smoothstep(len+.1,len-.3,d));
        if (q0.x<0.||q0.x>uN.x) al=0.;
        ivec2 fc=ivec2(int(q0.x), int(uN.y)-1); vec3 w=mix(wrp(fc), cell(fc).rgb, .35);
        return vec4(strand(w*1.04, clamp(a,-1.,1.), d*9.+id, id), al);
      }
      float d=max(ed,et*.6); if (d>2.4) return vec4(0.);
      float h=smoothstep(.8,1.,ridge(vec2(q0.x*.55+q0.y*.35, q0.y*1.25-q0.x*.4)+7.))*.75 + smoothstep(.86,1.,ridge(vec2(q0.x*.8-q0.y*.5, q0.y*.9+q0.x*.3)+41.))*.5;
      float a=max(1.-smoothstep(0.,.5,d), h*(1.-d/2.4)*.7);
      return vec4(cell(c).rgb*.8, a);
    }
    vec4 t=cell(c); int ty=int(t.a*4.+.5); vec3 col=t.rgb; float al=1.; vec3 r;
    float rs=float(c.y), cs=float(c.x);
    if (ty==1 || ty==3) {
      bool L=int(cell(c+ivec2(-1,0)).a*4.+.5)==0, R=int(cell(c+ivec2(1,0)).a*4.+.5)==0;
      float dip = (L?smoothstep(.55,0.,f.x):0.) + (R?smoothstep(.45,1.,f.x):0.);          // 날실 밑으로 들어가는 자리는 둥글게 내려감
      float a=(f.y*2.-1.)*(1.+.3*dip); if (ty==3) a*=1.35;
      r = strand(col, clamp(a,-1.,1.), q.x*.62, rs*1.7) * (1.-.3*dip*dip);
      r = mix(r, col*.45, smoothstep(.96,1.25,abs(a)));
    } else if (ty==0) {
      bool Up=int(cell(c+ivec2(0,-1)).a*4.+.5)!=0, D=int(cell(c+ivec2(0,1)).a*4.+.5)!=0;
      float dip=(Up?smoothstep(.5,0.,f.y):0.)+(D?smoothstep(.5,1.,f.y):0.);
      float a=(f.x-.5)/.46; vec3 w=mix(wrp(c), col, .16)*1.06;
      r = strand(w, clamp(a,-1.,1.), q.y*.46, cs*2.3)*(1.-.22*dip*dip);
      r = mix(r, col*.5, smoothstep(.9,1.08,abs(a)));
    } else {
      float a=(f.x-.5)/.26; al=smoothstep(1.15,.8,abs(a)); r=strand(wrp(c)*.9, clamp(a,-1.,1.), q.y*.46, cs);
      float hz=smoothstep(.9,1.,ridge(q0*vec2(.5,1.3))); r=mix(r,col,hz*(1.-al)); al=max(al,hz*.5);
    }
    // 겉으로 삐져나온 잔털: 올의 경계를 넘나들어 딱딱한 격자를 흐림
    float h1=smoothstep(.82,1.,ridge(vec2(q0.x*.42+q0.y*.22, q0.y*1.5-q0.x*.5)+5.)), h2=smoothstep(.85,1.,ridge(vec2(q0.x*1.5-q0.y*.4, q0.y*.36+q0.x*.3)+23.));
    r = mix(r, r*1.18+col*.13+.02, h1*.62*(.35+.65*vn(q0*.7+3.))); r = mix(r, r*1.12+uWarp*.13, h2*.5*(.35+.65*vn(q0*.6+31.)));
    return vec4(r, al);
  }
  void main(){
    vec2 q=vec2(vUv.x*uN.x, vUv.y/uAsp*uN.y), dx=dFdx(q), dy=dFdy(q); float fp=max(length(dx),length(dy)); vec4 c;
    if (fp>.13) { c=vec4(0.); for(int i=0;i<4;i++){ vec2 j = i==0?vec2(.125,.375): i==1?vec2(-.375,.125): i==2?vec2(.375,-.125):vec2(-.125,-.375); vec4 s=yarn(q+dx*j.x+dy*j.y); c+=vec4(s.rgb*s.a,s.a); } c*=.25; }
    else if (fp>.04) { vec4 a=yarn(q+(dx+dy)*.25), b=yarn(q-(dx+dy)*.25); c=vec4(a.rgb*a.a+b.rgb*b.a, a.a+b.a)*.5; }
    else { c=yarn(q); c.rgb*=c.a; }
    if (c.a<.004) discard;
    vec3 N=normalize(vec3(vN.xy,1.)); float key=dot(N, normalize(vec3(-.5,-.62,.78)));
    float l=.96+(key-.699)*1.55; l*=mix(1.1,.84,clamp(vUv.y/uAsp,0.,1.));                  // 왼쪽 위에서 드는 빛 · 주름의 명암
    l*=1.+clamp(vN.z*3.2,-.42,.12);                                                      // 눌려 들어간 자리는 그늘짐
    vec3 tint=mix(vec3(.82,.88,1.04), vec3(1.05,1.0,.94), smoothstep(.75,1.08,l));          // 그늘은 살짝 푸르게, 밝은 곳은 따뜻하게
    vec3 col=c.rgb*max(l,.16)*tint*uLit;
    vec3 tl=vec3(uLight.xy-vUv, uLight.z); float d=length(tl), at=1./(1.+d*d*26.);           // 관계조율사의 빛이 가까이 오면 그 둘레의 실이 밝아짐
    col += c.rgb*uLc*uLight.w*at*(.35+.9*max(dot(N,tl/d),0.));
    col = mix(col, c.a*vec3(dot(col,vec3(.33)))/max(c.a,.01), .05);
    float hi=max(col.r,max(col.g,col.b)); col*=1./(1.+max(0.,hi-.72)*.75);                  // 밝은 실이 하얗게 날아가지 않게
    o=vec4(col, c.a);
  }`;

  class Cloth {
    constructor(canvas) {
      this.cv = canvas; this.ok = false; this.t = Math.random() * 40; this.gust = 0; this.q = 1; this.ms = 16; this.n = 0; this.lit = 0.5; this.pr = null; this.light = [0, 0, 0.2, 0];
      const gl = (this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' })); if (!gl) return;
      const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      try {
        const p = (this.prog = gl.createProgram()); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        this.u = {}; for (const n of ['uRes', 'uCells', 'uN', 'uAsp', 'uLit', 'uT', 'uLight', 'uWarp', 'uLc']) this.u[n] = gl.getUniformLocation(p, n);
        this.tex = gl.createTexture(); this.vb = gl.createBuffer(); this.ib = gl.createBuffer(); this.ok = true;
      } catch (e) { console.warn('cloth', e.message); return; }
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; if (this.onLost) this.onLost(); });
    }
    // rows: 짜인 단들(renderPiece의 cellRows) · asp: 화면에 보이는 세로/가로
    set(rows, nW, asp) {
      if (!this.ok) return; const gl = this.gl, n = rows.length, d = new Uint8Array(nW * n * 8), W0 = U.hexToRgb(I.isDay() ? '#CDBFA4' : '#B3A690'), half = nW * n * 4;
      rows.forEach((r, y) => { for (let x = 0; x < nW; x++) { const c = r.cells[x] || { t: 2, col: '#8C8273' }, [R, G, B] = U.hexToRgb(c.raw ? c.col : I.visC(c.col || '#8C8273')), w = c.w ? U.hexToRgb(c.w) : W0, k = (y * nW + x) * 4; d[half + k] = w[0]; d[half + k + 1] = w[1]; d[half + k + 2] = w[2]; d[half + k + 3] = 255; d[k] = R; d[k + 1] = G; d[k + 2] = B; d[k + 3] = Math.round((c.t * 255) / 4); } });
      gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nW, n * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.nW = nW; this.nR = n; this.asp = asp;
      const NX = 42, sp = (1 + 2 * M) / (NX - 1), NY = Math.max(8, Math.ceil((asp + M + FR) / sp) + 1);
      if (this.NX === NX && this.NY === NY) return;
      this.NX = NX; this.NY = NY; this.sp = sp; const N = NX * NY; this.z = new Float32Array(N); this.v = new Float32Array(N); this.h = new Float32Array(N); this.buf = new Float32Array(N * 7);
      const ix = new Uint16Array((NX - 1) * (NY - 1) * 6); let k = 0;
      for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; ix[k++] = a; ix[k++] = a + 1; ix[k++] = a + NX; ix[k++] = a + 1; ix[k++] = a + NX + 1; ix[k++] = a + NX; }
      this.nI = k; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    }
    /* ---- 손길 (x, y는 천의 폭을 1로 본 자리) ---- */
    press(x, y, r = 0.17, depth = 0.13) { this.pr = { x, y, r, d: depth }; }
    movePress(x, y) { if (this.pr) { this.pr.x = x; this.pr.y = y; } }
    release() { const p = this.pr; this.pr = null; if (!p) return; this.gust = Math.min(0.5, this.gust + 0.25); } // 눌린 자리가 천천히 펴지고, 천 전체가 아주 살짝 흔들림
    push(x, y, r, f) { if (!this.z) return; const { NX, NY, sp, v } = this; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const dx = i * sp - M - x, dy = j * sp - M - y, q = (dx * dx + dy * dy) / (r * r); if (q < 6) v[j * NX + i] += f * Math.exp(-q); } }
    step(dt) {
      const { NX, NY, sp, z, v } = this, sub = 3, hh = dt / sub, c2 = 0.4 / (sp * sp), p = this.pr;
      for (let s = 0; s < sub; s++) {
        for (let j = 0; j < NY; j++) { const top = Math.min(1, (j * sp) / 0.5), K = 16 + 90 * (1 - top) * (1 - top); // 위쪽은 걸려 있어 덜 움직임. 올끼리 스치며 힘이 빨리 사그라들어, 물결처럼 퍼지거나 출렁이지 않음
          for (let i = 0; i < NX; i++) { const a = j * NX + i, c = z[a], l = i ? z[a - 1] : c, r = i < NX - 1 ? z[a + 1] : c, u = j ? z[a - NX] : c, d = j < NY - 1 ? z[a + NX] : c; v[a] += (c2 * 0.8 * (l + r + u + d - 4 * c) - K * c - 11 * v[a]) * hh; } }
        for (let a = 0; a < z.length; a++) z[a] += v[a] * hh;
        if (p) { const e = 1 - Math.exp(-hh * 8); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const dx = i * sp - M - p.x, dy = j * sp - M - p.y, q = (dx * dx + dy * dy) / (p.r * p.r); if (q > 5) continue; const g = Math.exp(-q), a = j * NX + i; z[a] += (-p.d * g - z[a]) * g * e; v[a] *= 1 - g * e; } }
      }
      this.gust *= Math.exp(-dt / 1.5); this.t += dt * (1 + this.gust * 0.9);
    }
    // 놓인 자리 R{x,y,w,h}에 맞춰 격자를 펴고, 걸린 천의 세로 주름(제자리에서 천천히 숨 쉬듯 움직임)과 눌림을 더함
    mesh(R, flat) {
      const { NX, NY, sp, z, h, buf } = this, t = this.t, A = flat ? 0 : (I.RM ? 0.007 : 0.013) * (1 + this.gust * 0.6), B = flat ? 0 : (I.RM ? 0.002 : 0.006) * (1 + this.gust * 0.8);
      for (let j = 0; j < NY; j++) { const y = j * sp - M, e = 0.3 + 0.7 * Math.min(1, Math.max(0, y / this.asp)); for (let i = 0; i < NX; i++) { const x = i * sp - M;
        h[j * NX + i] = (flat ? 0 : z[j * NX + i]) + A * e * (Math.sin(x * 8.6 + 0.7 * Math.sin(y * 1.3 + t * 0.21) + 0.5 * Math.sin(t * 0.34)) + 0.5 * Math.sin(x * 15.5 - y * 0.9 + 0.8 * Math.sin(t * 0.27 + 1.3)) + 0.35 * Math.sin(y * 2.2 + x * 1.6 + t * 0.4)); } }
      let k = 0; const sc = R.w;
      for (let j = 0; j < NY; j++) { const y = j * sp - M, yy = Math.max(0, y / this.asp), sway = B * Math.pow(yy, 1.4) * (Math.sin(t * 0.7 + y * 1.4) + 0.5 * Math.sin(t * 1.13 + y * 2.6)); for (let i = 0; i < NX; i++) {
        const a = j * NX + i, gx = (h[i < NX - 1 ? a + 1 : a] - h[i ? a - 1 : a]) / (sp * (i && i < NX - 1 ? 2 : 1)), gy = (h[j < NY - 1 ? a + NX : a] - h[j ? a - NX : a]) / (sp * (j && j < NY - 1 ? 2 : 1)), x = i * sp - M, pz = 1 + h[a] * 0.25;
        buf[k++] = R.x + sc * (0.5 + (x - 0.5) * pz + sway - gx * 0.05); buf[k++] = R.y + sc * (y * (1 + h[a] * 0.06) - gy * 0.05); buf[k++] = x; buf[k++] = y; buf[k++] = -gx; buf[k++] = -gy; buf[k++] = h[a]; } }
    }
    paint(W, H, pw, ph, light, lit) {
      const gl = this.gl, u = this.u; if (this.cv.width !== pw || this.cv.height !== ph) { this.cv.width = pw; this.cv.height = ph; }
      gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.buf, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
      [[0, 2, 0], [1, 2, 8], [2, 3, 16]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uCells, 0); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uN, this.nW, this.nR); gl.uniform1f(u.uAsp, this.asp); gl.uniform1f(u.uLit, I.isDay() ? 0.86 + lit * 0.34 : lit); gl.uniform1f(u.uT, this.t);
      gl.uniform4f(u.uLight, ...light); gl.uniform3f(u.uLc, 1, 0.84, 0.6); const w = U.hexToRgb(I.isDay() ? '#CDBFA4' : '#B3A690'); gl.uniform3f(u.uWarp, w[0] / 255, w[1] / 255, w[2] / 255);
      gl.drawElements(gl.TRIANGLES, this.nI, gl.UNSIGNED_SHORT, 0);
    }
    frame(dt, R) {
      if (!this.ok || !this.z) return; this.step(dt); this.mesh(R);
      const now = performance.now(), el = now - (this.was || now); this.was = now; if (el > 0 && el < 200) { this.ms += (el - this.ms) * 0.05; if (++this.n > 60 && this.ms > 27 && this.q > 0.5) { this.q -= 0.15; this.n = 0; this.ms = 18; } } // 느린 기기에서는 천의 해상도를 낮춰 움직임을 지킴
      const d = Math.min(devicePixelRatio || 1, S.mobile ? 1.75 : 2) * this.q; this.cv.style.width = S.W + 'px'; this.cv.style.height = S.H + 'px';
      this.paint(S.W, S.H, Math.round(innerWidth * d), Math.round(innerHeight * d), this.light, this.lit);
    }
    // 간직하기 카드에 넣을 한 장
    snapshot(w, pad) {
      if (!this.ok || !this.z) return null; const h = w * this.asp, W = w + pad * 2, H = h + pad * 2, c = document.createElement('canvas'); c.width = Math.round(W * 2); c.height = Math.round(H * 2);
      this.mesh({ x: pad, y: pad, w, h }); this.paint(W, H, c.width, c.height, [0, 0, 1, 0], 1); c.getContext('2d').drawImage(this.cv, 0, 0); return { canvas: c, w: W, h: H };
    }
  }
  I.Cloth = Cloth;
})();
