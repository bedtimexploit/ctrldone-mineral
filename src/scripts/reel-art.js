// Draw only the currently displayed canvas, in 600-unit local coordinates.
const tau = Math.PI * 2;
const {sin, cos, PI} = Math;

function intelligence(ctx, t) {
  const gradient = ctx.createLinearGradient(-220, -130, 200, 210);
  gradient.addColorStop(0, '#4bfaff');
  gradient.addColorStop(.48, '#7974ff');
  gradient.addColorStop(1, '#ff80f1');
  ctx.strokeStyle = gradient;
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(t * .18);
  for (let i = 0; i < 84; i++) {
    const phase = tau * i / 84;
    ctx.globalAlpha = .23 + .16 * cos(phase * 3 + t);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let j = 0; j <= 160; j++) {
      const a = j * tau / 160;
      const wave = 3 * a + t;
      const radius = 159 + 51 * sin(phase + wave) + 22 * sin(2 * a - t);
      ctx.lineTo(radius * cos(a), radius * sin(a) + 40 * cos(phase - wave + t * .75));
    }
    ctx.closePath();
    ctx.stroke();
  }
}

function sales(ctx, t) {
  const face = (color, ...points) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.fill();
  };
  ctx.translate(0, 76);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const x = (i - j) * 31;
      const y = (i + j - 7) * 15;
      const v = .5 + .5 * sin(i * .7 + j * .48 - t * 1.8);
      const h = 27 + v * v * 135 + (7-j) * 10;
      const top = y - h;
      face('#106463',[x-27,top],[x,top+13],[x,y+13],[x-27,y]);
      face(v>.92?'#8ac862':'#31af9a',[x,top+13],[x+27,top],[x+27,y],[x,y+13]);
      face(v>.92?'#e0ff95':'#86efce',[x-27,top],[x,top-13],[x+27,top],[x,top+13]);
    }
  }
}

// Evenly distribute points on a sphere and route packets over its surface.
const dots = Array.from({length:1450}, (_,i) => {
  const y = 1 - (i+.5)*2/1450;
  const r = Math.sqrt(1-y*y);
  const angle = i * PI * (3-Math.sqrt(5));
  return [cos(angle)*r, y, sin(angle)*r];
});
function network(ctx, t) {
  const tilt = t * .28;
  ctx.rotate(-.34);
  ctx.fillStyle = '#075269';
  for (const [x,y,z] of dots) {
    const depth = z*cos(tilt) + x*sin(tilt);
    ctx.globalAlpha = depth < 0 ? .13 : .45 + depth*.55;
    ctx.beginPath();
    ctx.arc((x*cos(tilt)-z*sin(tilt))*200, y*200, 1.8+depth*.85,0,tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i=0;i<3;i++) {
    const angle = i*PI/3 + .1*t;
    const phase = t*(1+i*.19)+i*2;
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = '#116e87a0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0,0,259,87,0,0,tau);
    ctx.stroke();
    for (let n=0;n<24;n++) {
      const a = phase-n*.018;
      ctx.globalAlpha = 1-n/24;
      ctx.fillStyle = i===1?'#00688b':'#ec532f';
      ctx.beginPath();
      ctx.arc(259*cos(a),87*sin(a),n===0?10:4,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawScene(canvas, t) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  ctx.clearRect(0,0,size,size);
  ctx.save();
  ctx.scale(size/600,size/600);
  ctx.translate(300,300);
  const paint = {ai:intelligence, data:sales, network};
  paint[canvas.closest('article').dataset.service](ctx,t);
  ctx.restore();
}

// A low-resolution field of glyphs. Keep the text column quiet.
export function signal(canvas, t, color) {
  const ctx = canvas.getContext('2d');
  const {width:w, height:h} = canvas;
  ctx.clearRect(0,0,w,h);
  ctx.font = '11px monospace';
  ctx.fillStyle = color;
  const glyphs = '·:-+=*#%@';
  for (let x=2; x<w; x+=10) {
    const u = x/w;
    const mid = h*(.53 + .19*sin(6*u+t*.44) + .09*cos(11*u-t*.7));
    for (let y=0; y<h; y+=14) {
      const d = (y-mid)/h;
      const field = Math.exp(-22*d*d) * (.5+.5*cos(d*28+u*10-t*.6));
      if (field < .04) continue;
      ctx.globalAlpha = (.036+.15*field)*(w<h?y/h:.22+.78*u);
      ctx.fillText(glyphs[Math.floor(field*8)],x,y);
    }
  }
}
