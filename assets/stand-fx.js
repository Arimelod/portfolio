(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const OMEN_STRIKE = .445;
  const GOLD_TOUCH = .345;
  const clamp = value => Math.max(0, Math.min(1, value));
  const phase = (time, start, end) => clamp((time - start) / (end - start));
  const smooth = value => value * value * (3 - 2 * value);
  const easeOut = value => 1 - (1 - value) ** 3;
  const mix = (from, to, amount) => from + (to - from) * amount;
  const pulse = (time, start, hold, release, end) =>
    smooth(phase(time, start, hold)) * (1 - smooth(phase(time, release, end)));

  function makeParticles(count, salt) {
    let seed = 1204 + salt;
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    return Array.from({length: count}, () => ({
      angle: next() * TAU, speed: .18 + next() * .85, size: .35 + next() * .85,
      delay: next() * .16, spin: (next() - .5) * 4, light: next() > .61
    }));
  }

  function polygon(context, points, fill, stroke, weight = 1) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.lineWidth = weight; context.stroke(); }
  }

  function line(context, points, color, weight) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.strokeStyle = color;
    context.lineWidth = weight;
    context.stroke();
  }

  function circle(context, x, y, radius, color, weight) {
    context.beginPath();
    context.arc(x, y, Math.max(radius, .1), 0, TAU);
    if (weight) { context.lineWidth = weight; context.strokeStyle = color; context.stroke(); }
    else { context.fillStyle = color; context.fill(); }
  }

  function shards(state, x, y, scale, time, start, size, stretch = 1) {
    const {ctx, particles, scene} = state;
    ctx.save();
    for (const particle of particles) {
      const progress = phase(time, start + particle.delay, 1);
      if (!progress || progress === 1) continue;
      const distance = scale * (.07 + easeOut(progress) * particle.speed);
      const px = x + Math.cos(particle.angle) * distance;
      const py = y + Math.sin(particle.angle) * distance * stretch;
      const length = size * particle.size * (1.15 - .61 * progress);
      ctx.globalAlpha = Math.min(1, progress * 13) * (1 - progress) ** .64;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(particle.angle + particle.spin * progress);
      polygon(ctx, [[length * 1.6, 0],[-length, length * .35],[-length * .5, -length * .33]], particle.light ? '#fff1c8' : scene.accent);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSlider(ctx, x, y, size, metal) {
    const s = size;
    polygon(ctx, [[x-s*.64,y-s*.65],[x+s*.64,y-s*.65],[x+s*.5,y+s*.29],[x-s*.5,y+s*.29]], metal, '#2b1830', s*.11);
    line(ctx, [[x-s*.44,y-s*.51],[x+s*.44,y-s*.51]], '#fff4dc', s*.085);
    polygon(ctx, [[x-s*.20,y+s*.08],[x+s*.20,y+s*.08],[x+s*.37,y+s*1.6],[x-s*.40,y+s*1.6]], metal, '#312036',s*.10);
    polygon(ctx, [[x-s*.13,y+s*.92],[x+s*.14,y+s*.92],[x+s*.17,y+s*1.29],[x-s*.17,y+s*1.29]], '#2b1930');
  }

  function drawZip(state, time) {
    const {ctx, width:w, height:h} = state;
    const x = w * (w < 700 ? .53 : .56);
    const metal = ctx.createLinearGradient(x-20, 0, x+20, 0);
    metal.addColorStop(0, '#9d624c');
    metal.addColorStop(.27, '#eab58b');
    metal.addColorStop(.50, '#fff0d6');
    metal.addColorStop(.77, '#e5c4a4');
    metal.addColorStop(1, '#96728b');

    const fullyClosed = .245;
    const closingGap = w*.65 * (1 - easeOut(phase(time, 0, fullyClosed)));
    const cursorY = h * (.12 + 1.04 * smooth(phase(time, .31, .88)));
    const exitGap = w*.69 * smooth(phase(time, .83, 1));
    const distance = y => closingGap + exitGap + w*.51 * easeOut(clamp((cursorY - y) / (h*.81))) * smooth(phase(time, .31, .42));
    const lip = (y, side) => x + side * distance(y) + Math.sin(y/h * 4) * Math.min(distance(y)*.045, 18);

    for (const side of [-1, 1]) {
      const edge = [];
      for (let y = -8; y <= h + 18; y += 14) edge.push([lip(y, side), y]);
      edge.push([lip(h+22, side),h+22]);
      const outside = side < 0 ? -12 : w+12;
      const cloth = ctx.createLinearGradient(side < 0 ? 0 : w, h*.88, x, h*.1);
      cloth.addColorStop(0, side < 0 ? '#260d2a' : '#2b101e');
      cloth.addColorStop(.6, side < 0 ? '#501a38' : '#602734');
      cloth.addColorStop(1, '#160b20');
      ctx.save();
      polygon(ctx, [[outside,-8],...edge,[outside,h+22]], cloth);
      ctx.clip();

      // Folds and the threaded seam travel with the fabric.
      for (let i=1;i<=5;i++) {
        const fold = edge.map(([px,py]) => [px + side*(18+i*19) + side*Math.sin(py/h*2.7)*i*7,py]);
        line(ctx, fold, i%2 ? '#f0919a12' : '#130a1b77', i%2 ? 10+i*5 : 6+i*6);
      }
      line(ctx, edge.map(([px,py]) => [px+side*6,py]), '#d3818f', 7);
      ctx.setLineDash([2,5]);
      line(ctx, edge.map(([px,py]) => [px+side*13,py]), '#ffe9ba', 1);
      ctx.restore();

      const tooth = Math.max(5,Math.min(11,w*.008));
      const interval = tooth*1.35;
      for (let y=-10+(side<0 ? 0 : interval*.5); y<h+30; y+=interval) {
        const px = lip(y,side);
        ctx.fillStyle = '#ad7e77';
        ctx.fillRect(px-tooth*.73, y, tooth*1.47, tooth*.65);
        ctx.fillStyle='#dbc3a6';
        ctx.fillRect(px-tooth*.59, y+1, tooth*1.16, tooth*.43);
        ctx.fillStyle='#ffefd5';
        ctx.fillRect(px-tooth*.59,y,tooth*1.13,1);
      }
    }

    const sliderAlpha = pulse(time,.17,.245,.88,.97);
    ctx.save();
    ctx.globalAlpha = sliderAlpha;
    drawSlider(ctx, x, cursorY, Math.max(20,Math.min(37,w*.032)), metal);
    ctx.restore();
    if (time > .34 && time < .92) {
      // Sparks are attached to the pull tab instead of following a generic wipe.
      ctx.save();
      for (let i=0;i<24;i++) {
        const angle = 2.4 + (i*2.39996)%4.75;
        const age = (time*7.5+i*.27)%1;
        const length = (9+(i%6)*3) * (1 - age);
        const dx = Math.cos(angle)*age*115;
        const dy = Math.sin(angle)*age*68 - age*25;
        ctx.globalAlpha = (1-age) * pulse(time,.34,.44,.77,.92);
        line(ctx, [[x+dx,cursorY+dy],[x+dx+length*Math.cos(angle),cursorY+dy+length*Math.sin(angle)]], i%3 ? '#ffb371' : '#fff3d4', i%3 ? 1.3 : 2);
      }
      ctx.restore();
    }
  }

  function clockFace(state, time) {
    const {ctx, width:w, height:h} = state;
    const x = w * (w < 660 ? .53 : .59), y = h*.44, radius = Math.min(w*.38,h*.44);
    const dialAlpha = pulse(time,.025,.20,.64,.93);
    const opening = easeOut(phase(time,.015,.25));
    ctx.save();
    ctx.globalAlpha = dialAlpha;
    circle(ctx,x,y,radius*(.85+.15*opening),'#16151bcc');
    circle(ctx,x,y,radius,'#ffd57b',3);
    circle(ctx,x,y,radius*.959,'#e6b24e',1);
    circle(ctx,x,y,radius*.79,'#82602f',1);
    for (let i=0;i<60;i++) {
      const angle = i/60*TAU - Math.PI*.5;
      const a=i%5===0 ? .85 : .915;
      line(ctx,[[x+Math.cos(angle)*radius*a,y+Math.sin(angle)*radius*a],[x+Math.cos(angle)*radius*.95,y+Math.sin(angle)*radius*.95]],i%5===0 ? '#ffe4a0' : '#bf863f',i%5===0 ? 2 : 1);
    }
    ctx.font=`700 ${Math.max(14, radius*.115)}px Georgia`;
    ctx.fillStyle='#ffe0a2';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ['XII','III','VI','IX'].forEach((value,i) => {
      const angle = (i-1)/4*TAU;
      ctx.fillText(value,x+Math.cos(angle)*radius*.69,y+Math.sin(angle)*radius*.69);
    });
    // The hands are deliberately identical on every frame during the hold.
    const seconds = 1.04 + phase(time,0,.19)*2.12 + phase(time,.60,1)*2.1;
    const minutes = seconds*.27 - 1.15;
    const hours = .87 + phase(time,.60,1)*.18;
    for (const [angle,length,color,weight] of [[hours,.43,'#f1cc86',7],[minutes,.59,'#fff0c7',3.3],[seconds,.82,'#e6696b',1.8]]) {
      line(ctx,[[x-Math.cos(angle)*radius*.1,y-Math.sin(angle)*radius*.1],[x+Math.cos(angle)*radius*length,y+Math.sin(angle)*radius*length]],color,weight);
    }
    circle(ctx,x,y,7,'#f8cb76');
    ctx.restore();
    return {x,y,radius};
  }

  function drawTimeStop(state, time) {
    const {ctx, width:w, height:h} = state;
    const veil = pulse(time,0,.44,.58,.96);
    ctx.fillStyle = `rgba(15,13,23,${veil})`;
    ctx.fillRect(0,0,w,h);
    const {x,y,radius} = clockFace(state,time);
    const wave = phase(time,.05,.33);
    if (wave < 1) {
      ctx.save();
      ctx.globalAlpha = (1-wave)*.72;
      circle(ctx,x,y,easeOut(wave)*Math.hypot(w,h)*.8,'#efd2a6',6);
      circle(ctx,x,y,easeOut(wave)*Math.hypot(w,h)*.72,'#e8bf83',1.8);
      ctx.restore();
    }
    shards(state,x,y,radius*1.7,time,.61,12,.87);
  }

  function drawBurst(state, time) {
    const {ctx,width:w,height:h,scene} = state;
    const x=w*(w<650 ? .56 : .63), y=h*.43, span=Math.hypot(w,h);
    const spread = easeOut(phase(time,.14,.41));
    const radius = span * (spread*.89 + .012);
    const leave = easeOut(phase(time,.60,.99));
    const points = [];
    for (let i=0;i<46;i++) {
      const angle=i/46*TAU;
      const spike=i%2 ? .70 + .10*Math.cos(i*17) : 1.10 + .14*Math.sin(i*28);
      points.push([x+Math.cos(angle)*radius*spike,y+Math.sin(angle)*radius*spike]);
    }
    polygon(ctx, points, '#21132c', scene.accent, Math.max(2,7*(1-leave)));
    if (time>.575) {
      ctx.save();
      ctx.globalCompositeOperation='destination-out';
      circle(ctx,x,y,span*leave*.92,'#000');
      ctx.restore();
    }
    ctx.save();
    const rays = pulse(time,.02,.22,.59,.9);
    ctx.globalAlpha=rays*.96;
    for (let i=0;i<22;i++) {
      const angle=i/22*TAU+(i%3)*.035;
      const start=Math.max(radius*.095,span*leave*.94);
      const length=span*(.32+(i%7)*.035)*spread;
      if(length<=start) continue;
      const bevel=.0045+(i%4)*.005;
      polygon(ctx,[[x+Math.cos(angle)*start,y+Math.sin(angle)*start],[x+Math.cos(angle-bevel)*length,y+Math.sin(angle-bevel)*length],[x+Math.cos(angle+bevel)*length,y+Math.sin(angle+bevel)*length]],i%4 ? scene.accent : '#fff1cb');
    }
    if (time<.48) {
      const ring = easeOut(phase(time,.06,.47));
      ctx.globalAlpha = (1-ring)*.72;
      circle(ctx,x,y,span*ring*.53,scene.accent,9*(1-ring)+1);
      circle(ctx,x,y,span*ring*.44,'#e9b377',3);
    }
    ctx.restore();
    const collapse = phase(time, .005, .25);
    if (collapse < 1) {
      ctx.save();
      ctx.globalAlpha = pulse(time, 0, .04, .18, .27) * .9;
      for (let i = 0; i < 36; i++) {
        const angle = i / 36 * TAU;
        const distance = span * (1 - collapse) ** 2 * (.18 + (i % 5) * .065);
        line(ctx, [
          [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance],
          [x + Math.cos(angle) * (distance + 19), y + Math.sin(angle) * (distance + 19)]
        ], i % 4 ? scene.accent : '#fff1cb', 1 + i % 3);
      }
      circle(ctx, x, y, span * (1 - collapse) * .45, '#eab863', 2);
      ctx.restore();
    }
    shards(state,x,y,span*.54,time,.21,w<600 ? 12 : 20,.82);
    shards(state,x,y,span*.42,time,.49,w<600 ? 6 : 12,1.1);
  }

  function drawStrips(state, time) {
    const {ctx,width:w,height:h,scene} = state;
    const rewind = scene.effect === 'rewind';
    const crimson = !rewind;
    const stripCount = rewind ? 7 : 6;
    const skew = rewind ? w*.095 : w*.24;
    for (let i=0;i<stripCount;i++) {
      const lag = i * .027;
      const cover = easeOut(phase(time,lag,.29+lag));
      const exit = smooth(phase(time,.59+lag,.84+lag));
      const move = rewind ? -1 : i%2 ? 1 : -1;
      const x = move * (-w*1.33*(1-cover)+w*1.43*exit);
      const y = i*h/stripCount;
      const height=h/stripCount+1.5;
      const fill=rewind ? (i%2 ? '#231744' : '#181632') : (i%2 ? '#2b081b' : '#3f1022');
      polygon(ctx,[[x-skew,y],[x+w*1.04+skew,y],[x+w*1.02+skew*.5,y+height],[x-skew*1.4,y+height]], fill);
      line(ctx,[[x-skew,y+1],[x+w*1.04+skew,y+1]],scene.accent,rewind ? 2 : 3.4);
      if (crimson) {
        // Uneven missing frames inside the red strips, like torn time on a film reel.
        const tear=x+w*(.25+(i*11%6)*.095) + Math.round(phase(time,.04,.48)*5)*12;
        polygon(ctx,[[tear-37,y],[tear+8,y],[tear-57,y+height],[tear-77,y+height]], '#a12b40');
      }
      if (rewind) {
        ctx.fillStyle='#a1a1ff12';
        for(let row=8;row<height;row+=11) ctx.fillRect(x-skew,y+row,w+skew*2,1.6);
      }
    }
    if (rewind && time>.14 && time<.86) {
      ctx.save();
      ctx.globalAlpha=pulse(time,.14,.275,.675,.86);
      ctx.font=`700 ${Math.max(18,Math.min(31,w*.043))}px Consolas, monospace`;
      ctx.fillStyle='#c9b8ff';
      const frame = String(Math.max(0,48-Math.floor(phase(time,.20,.63)*48))).padStart(2,'0');
      ctx.fillText(`◀◀  00:00:${frame}`,w*.08,h*.16);
      ctx.restore();
    }
    shards(state,w*.61,h*.46,Math.hypot(w,h)*.54,time,.27,crimson ? 25 : 11,.56);
  }

  function drawCrystals(state, time) {
    const {ctx, width:w, height:h, scene} = state;
    const columns = w < 650 ? 3 : 5;
    const rows = 4;
    const cellWidth = w / columns, cellHeight = h / rows;
    const cornerX = (column, row) => column * cellWidth + (column > 0 && column < columns ? (row % 2 - .5) * cellWidth * .42 : 0);
    const cornerY = (column, row) => row * cellHeight + (row > 0 && row < rows ? (column % 2 - .5) * cellHeight * .42 : 0);
    const release = easeOut(phase(time,.56,.96));
    const seam = pulse(time,.27,.46,.58,.87);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const index = row * columns + column;
        const lag = ((index * 7) % 17) * .006;
        const join = easeOut(phase(time,lag,.40 + lag));
        const x = (column + .5) * cellWidth;
        const y = (row + .5) * cellHeight;
        const polarity = index % 2 ? 1 : -1;
        const corners = [[column,row],[column+1,row],[column+1,row+1],[column,row+1]];
        const points = corners.map(([c,r]) => [cornerX(c,r) - x, cornerY(c,r) - y]);
        ctx.save();
        ctx.globalAlpha = Math.min(1, join * 2) * (1 - release ** .7);
        ctx.translate(x + (x - w*.5)*(.92*(1-join) + release*.56), y + (y - h*.5)*(.87*(1-join) + release*.56));
        ctx.rotate(polarity * (.22 * (1-join) - .16 * release));
        ctx.scale(mix(.43,1,join), mix(.43,1,join));
        polygon(ctx, points, index % 3 === 0 ? '#3d2952' : '#211a37', scene.accent, 1 + 2.8 * seam);
        polygon(ctx, [points[0], points[1], points[2]], index % 3 === 0 ? '#51426a' : '#344167');
        line(ctx, [points[0], points[2]], '#abd9f18c', 1.4);
        ctx.restore();
      }
    }
    shards(state, w*.59, h*.46, Math.hypot(w,h)*.47, time, .49, 15, .81);
  }

  function butterfly(ctx, x, y, size, angle, flap, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    const wing = ctx.createLinearGradient(0,-.8,0,.7);
    wing.addColorStop(0, lit ? '#fff1b7' : '#f5ce71');
    wing.addColorStop(.52, '#c67c3c');
    wing.addColorStop(1, '#6b3d2c');
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * (.22 + .78 * flap), 1);
      ctx.beginPath();
      ctx.moveTo(.035,.07);
      ctx.bezierCurveTo(.29,-.71,.86,-.94,1.20,-.61);
      ctx.bezierCurveTo(1.31,-.34,.87,.02,.57,.17);
      ctx.bezierCurveTo(1.03,.22,.79,.72,.52,.73);
      ctx.quadraticCurveTo(.25,.72,.035,.07);
      ctx.fillStyle = wing;
      ctx.fill();
      ctx.strokeStyle = '#ffdb8d';
      ctx.lineWidth = .037;
      ctx.stroke();
      line(ctx, [[.06,.08],[.48,-.17],[.91,-.52]],'#6e442c',.026);
      line(ctx, [[.06,.08],[.50,.24],[.69,.49]],'#6e442c',.023);
      circle(ctx,.91,-.49,.045,'#fff0b6');
      ctx.restore();
    }
    line(ctx, [[0,-.26],[0,.44]],'#47281f',.075);
    line(ctx, [[-.14,-.43],[0,-.26],[.14,-.43]],'#ffdd94',.022);
    ctx.restore();
  }

  function goldPose(state, time) {
    const {width:w, height:h, actorWidth, actorHeight, landing} = state;
    const flight = easeOut(phase(time,.015,GOLD_TOUCH));
    const settle = smooth(phase(time,.66,.92));
    const arriveX = w * (w <= 768 ? .28 : .43);
    const arriveY = h * (w <= 768 ? .28 : .13);
    const x = mix(mix(w*.89,arriveX,flight), landing?.x ?? arriveX, settle);
    const y = mix(mix(h*.51,arriveY,flight), landing?.y ?? arriveY, settle);
    const scale = mix(mix(.62,1,flight), landing?.scale ?? 1, settle);
    const angle = mix(.29,-.073,flight) * (1-settle);
    // The light starts at the extended left fingertips.
    const handX = actorWidth * .087 * scale;
    const handY = actorHeight * .367 * scale;
    return {
      x, y, scale, angle,
      touchX: x + handX*Math.cos(angle) - handY*Math.sin(angle),
      touchY: y + handX*Math.sin(angle) + handY*Math.cos(angle)
    };
  }

  function drawLife(state, time) {
    if (time < GOLD_TOUCH) return;
    const {ctx, width:w, height:h, scene, pageLeft, particles} = state;
    const {touchX:x,touchY:y} = goldPose(state,GOLD_TOUCH);
    const spread = easeOut(phase(time,GOLD_TOUCH,.494));
    const release = phase(time,.553,.99);
    const span = Math.hypot(w,h);
    const radius = span * spread * 1.17;
    const matte = ctx.createLinearGradient(pageLeft,h,w,0);
    matte.addColorStop(0,'#442718');
    matte.addColorStop(.49,'#52321c');
    matte.addColorStop(1,'#211821');

    ctx.save();
    ctx.beginPath();
    ctx.rect(pageLeft,0,w-pageLeft,h);
    ctx.clip();
    const plate = [[x-radius,y+radius*.12],[x-radius*.14,y-radius],[x+radius,y-radius*.14],[x+radius*.13,y+radius]];
    polygon(ctx,plate,matte,'#e5ad5c',2.8);
    ctx.beginPath();
    for (const [index,[px,py]] of plate.entries()) {
      if (index === 0) ctx.moveTo(px,py);
      else ctx.lineTo(px,py);
    }
    ctx.closePath();
    ctx.clip();
    const tile = Math.max(70,Math.min(w,h)*.17);
    for (let index = -2; index < w / tile + 5; index++) {
      const shift = index*tile;
      line(ctx, [[shift-h*.34,0],[shift,h]],'#e4b77676',1.65);
      line(ctx, [[shift-h*.34+5,0],[shift+5,h]],'#291b22',2);
    }
    for (let row = 1; row < h / tile; row++) {
      const edgeY = row*tile;
      line(ctx, [[pageLeft,edgeY],[w,edgeY-w*.095]],'#e4b77659',1.2);
    }
    if (release > 0) {
      // The beating silhouette clears the panel into the live destination.
      ctx.globalCompositeOperation = 'destination-out';
      const open = easeOut(release);
      const wingX = mix(x,w*.51,smooth(release));
      const wingY = mix(y,h*.44,smooth(release));
      const wingSize = span * (.015 + .94*open);
      butterfly(ctx,wingX,wingY,wingSize,-.30,.95,true);
      ctx.fillStyle = `rgba(0,0,0,${smooth(phase(release,.36,.95))})`;
      ctx.fillRect(pageLeft,0,w-pageLeft,h);
    }
    ctx.restore();

    const birth = phase(time,GOLD_TOUCH,.55);
    ctx.save();
    ctx.globalAlpha = pulse(time,GOLD_TOUCH,.411,.50,.70);
    circle(ctx,x,y,6+34*birth,scene.accent,1.5);
    const unfold = smooth(phase(time,.415,.583));
    butterfly(ctx,x-(w*.17)*unfold,y-h*.09*unfold,Math.min(w,h)*(.011+unfold*.075),-.34,.54+.4*Math.sin(time*28)**2,true);
    ctx.restore();

    for (const [i, insect] of particles.slice(0, w < 650 ? 12 : 22).entries()) {
      const drift = phase(time,.453+insect.delay*.75,.97);
      if (!drift || drift === 1) continue;
      const wing = .49 + .50*Math.sin(time*37+i*.72)**2;
      const distance = span * easeOut(drift) * insect.speed * .51;
      const phi = insect.angle;
      const tx = x + Math.cos(phi)*distance;
      const ty = y + Math.sin(phi)*distance*.82 - drift*h*.16;
      ctx.save();
      ctx.globalAlpha = Math.min(1,drift*8)*(1-drift)**.55;
      butterfly(ctx,tx,ty,Math.min(w,h)*(.023+.033*insect.size)*(1+drift*.38),phi*.54 + insect.spin*drift*.16,wing,insect.light);
      ctx.restore();
    }
  }

  function drawPrecision(state,time) {
    const {ctx, width:w, height:h, scene} = state;
    const strikes = [[.38,.35,.08],[.57,.58,.18],[.69,.41,.29]];
    const span = Math.hypot(w,h);
    const push = easeOut(phase(time,.25,.49));
    const leave = easeOut(phase(time,.54,.91));
    const skew = h * .11;
    const stripe = (h + 2 * skew) / 5;
    for (let i = 0; i < 5; i++) {
      const bias = i % 2 ? 1 : -1;
      const slide = bias * ((1 - push) * w * 1.45 + leave * w * 1.6);
      const y = i * stripe - skew;
      polygon(ctx, [[slide-w*.2,y+skew],[slide+w*1.22,y-skew],[slide+w*1.22,y+stripe-skew+2],[slide-w*.2,y+stripe+skew+2]],
        i % 2 ? '#232a4d' : '#1a1d35', '#6172b5', 1);
    }
    for (const [px,py,start] of strikes) {
      const strike = phase(time,start,start+.38);
      if (strike === 0 || strike === 1) continue;
      const x = w*px, y = h*py;
      ctx.save();
      ctx.globalAlpha = Math.min(1,strike*12)*(1-strike)*.92;
      for (let i = 0; i < 13; i++) {
        const drift = (i - 6)*h*.034;
        const speed = (.10 + (i*3%7)*.047)*span;
        polygon(ctx, [
          [x+easeOut(strike)*speed,y+drift*.22],
          [w+24,y+drift-h*.19],
          [x+easeOut(strike)*speed*.72,y+drift*.36+3]
        ],i%3 ? '#9eaef2' : '#dae9ff');
      }
      circle(ctx,x,y,span*(.015+.085*easeOut(strike)),scene.accent,3.8*(1-strike)+1);
      circle(ctx,x,y,span*(.012+.06*easeOut(strike)),'#fff0c8',1.5);
      ctx.restore();
    }
    shards(state,w*.62,h*.45,span*.63,time,.36,20,.62);
  }

  function drawWeather(state,time) {
    const {ctx, width:w, height:h, scene, particles} = state;
    const advance = easeOut(phase(time,.025,.44));
    const exit = smooth(phase(time,.56,.982));
    const front = w * (-.7 + 1.93*advance + 1.48*exit);
    const rear = front - w*1.5;
    const swell = Math.min(w*.43, h*.4);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rear,-8);
    ctx.lineTo(front,-8);
    ctx.bezierCurveTo(front-swell,h*.30,front+swell,h*.7,front-w*.10,h+10);
    ctx.lineTo(rear-w*.13,h+10);
    ctx.bezierCurveTo(rear+swell,h*.74,rear-swell,h*.31,rear,-8);
    ctx.closePath();
    ctx.clip();
    const sky = ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#364c64');
    sky.addColorStop(.42,'#203246');
    sky.addColorStop(1,'#132134');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 18; i++) {
      const band = i % 6;
      const x = rear + (i * 13 % 19) * w*.087;
      const y = band * h*.12 + Math.cos(i * 3.1)*h*.043;
      ctx.beginPath();
      ctx.ellipse(x,y,w*(.16+(i%4)*.033),h*(.05+(i%5)*.021),-.17,0,TAU);
      ctx.fillStyle = ['#7aa8b04a','#adcdd64d','#5f7c9699'][i%3];
      ctx.fill();
    }
    for (const drop of particles) {
      const x = (drop.angle/TAU)*w;
      const y = ((drop.speed + time*(1+drop.delay)) % 1)*h;
      line(ctx, [[x,y],[x-8-drop.size*19,y+13+drop.size*32]],drop.light ? '#def7fa9a' : '#a9cad96d',drop.size+1);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = pulse(time,.08,.28,.75,.98)*.62;
    for (let i=0;i<9;i++) {
      const y=h*(.12+i*.096);
      const x=front-w*(.02+(i%4)*.078);
      ctx.beginPath();
      ctx.moveTo(x-w*.25,y+22);
      ctx.quadraticCurveTo(x-w*.06,y-54,x+w*.16,y-20);
      ctx.lineWidth=i%3+1;
      ctx.strokeStyle=scene.accent;
      ctx.stroke();
    }
    ctx.restore();
  }

  function omenPose(state,time) {
    const {width:w, height:h, scene, actorWidth, actorHeight, landing} = state;
    const approach = phase(time,.030,.416);
    const stride = approach * 3;
    const walk = approach + Math.sin(stride*TAU)*.038*Math.sin(approach*Math.PI);
    const step = Math.abs(Math.sin(stride*Math.PI))*(1-smooth(phase(time,.32,.416)));
    const tap = pulse(time,.366,OMEN_STRIKE,.58,.67);
    const settle = smooth(phase(time,.64,.92));
    const impactX = Math.max(w*(w <= 768 ? .46 : .36),state.pageLeft+w*.09);
    const stepX = mix(scene.origin.x,impactX,walk);
    const startY = Math.max(24,Math.min(h-actorHeight*.49, scene.origin.y-actorHeight*.24));
    const stepY = mix(startY,h*.16,smooth(approach)) - step*24 + tap*18;
    const x = mix(stepX,landing?.x ?? stepX,settle);
    const y = mix(stepY,landing?.y ?? stepY,settle);
    const actionScale = mix(.373,1,smooth(approach)) + tap*.026;
    const scale = mix(actionScale,landing?.scale ?? actionScale,settle);
    const angle = (Math.sin(stride*TAU)*.053*(1-approach) + tap*.051)*(1-settle);
    const tipX = actorWidth*.905*scale, tipY = actorHeight*.931*scale;
    return {
      x, y, scale, angle,
      tipX: x + tipX*Math.cos(angle) - tipY*Math.sin(angle),
      tipY: y + tipX*Math.sin(angle) + tipY*Math.cos(angle)
    };
  }

  function drawPassage(state,time) {
    const {ctx, height:h, scene, pose} = state;
    const {x,y,edge} = scene.origin;
    const aperture = pulse(time,.006,.12,.32,.48);
    if (!aperture) return;
    const exitY = Math.min(h-50,Math.max(50,pose.y+142*pose.scale));
    const depth = 14+56*aperture;
    const wedge = [[x-12,y-depth*.37],[edge-11,exitY-depth],
      [edge+depth*.75,exitY-depth*.23],[edge+depth*.52,exitY+depth],
      [edge-18,exitY+depth*.86],[x-12,y+depth*.36]];
    const opening = ctx.createLinearGradient(x,y,edge+depth,exitY);
    opening.addColorStop(0,'#1c1028');
    opening.addColorStop(.64,'#211420');
    opening.addColorStop(1,'#6d354b');
    ctx.save();
    ctx.globalAlpha = aperture*.97;
    polygon(ctx,wedge,opening,'#bd8b79',1.8);
    line(ctx,[[edge-11,exitY-depth],[edge+depth*.75,exitY-depth*.23],[edge+depth*.52,exitY+depth]],'#e6ae88',2.4);
    for (let mark=0;mark<4;mark++) {
      const step = mark*.235;
      const progress = phase(time, .075+step*.25, .26+step*.28);
      if (!progress || progress===1) continue;
      const px=mix(x,edge+17,step);
      const py=mix(y+18,exitY+depth*.65,step);
      ctx.globalAlpha = (1-progress)*aperture*.69;
      line(ctx,[[px-10,py+4],[px+2,py-2],[px+13,py+1]],'#e4b58a',2);
    }
    ctx.restore();
  }

  function drawOmen(state,time) {
    const {ctx, width:w, height:h, scene, pageLeft} = state;
    drawPassage(state,time);
    if (time < OMEN_STRIKE) return;

    const {tipX:x,tipY:y} = omenPose(state,OMEN_STRIKE);
    const hit = easeOut(phase(time,OMEN_STRIKE,.552));
    const span = Math.hypot(w,h);
    const corners = [
      [pageLeft-1,-1], [w*.43,-1], [w+1,-1], [w+1,h*.49],
      [w+1,h+1], [w*.58,h+1], [pageLeft-1,h+1], [pageLeft-1,h*.54]
    ];
    ctx.save();
    ctx.beginPath();
    ctx.rect(pageLeft,0,w-pageLeft,h);
    ctx.clip();
    for (const [i,[outerX,outerY]] of corners.entries()) {
      const [nextX,nextY] = corners[(i+1)%corners.length];
      const exit = easeOut(phase(time,.556+(i%3)*.035,.924+(i%3)*.026));
      const panX = (outerX+nextX)*.5-x;
      const panY = (outerY+nextY)*.5-y;
      const sign = i%2 ? 1 : -1;
      const a = [mix(x,outerX,hit), mix(y,outerY,hit)];
      const b = [mix(x,nextX,hit), mix(y,nextY,hit)];
      const edgeA = [mix(x,a[0],.46)+sign*26*hit, mix(y,a[1],.46)+sign*22*hit];
      const nextSign = (i+1)%2 ? 1 : -1;
      const edgeB = [mix(x,b[0],.46)+nextSign*26*hit, mix(y,b[1],.46)+nextSign*22*hit];
      ctx.save();
      ctx.translate(panX*exit*.27,panY*exit*.25+exit*h*.37);
      ctx.translate(x,y);
      ctx.rotate(exit*sign*.15);
      ctx.translate(-x,-y);
      ctx.globalAlpha = (1-exit)**.57;
      polygon(ctx,[[x,y],edgeA,a,b,edgeB],i%2 ? '#291925' : '#392430',scene.accent,1.35+1.1*(1-exit));
      const centre = [mix(x,(a[0]+b[0])*.5,.34),mix(y,(a[1]+b[1])*.5,.34)];
      line(ctx,[[x,y],centre,[mix(centre[0],a[0],.40),mix(centre[1],a[1],.40)]],'#b06561',1);
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    const shock = easeOut(phase(time,OMEN_STRIKE,.77));
    ctx.globalAlpha = (1-shock)*.84;
    circle(ctx,x,y,5+span*.17*shock,'#e3a288',1.5);
    circle(ctx,x,y,3+span*.027*shock,'#ffeaca',3.3*(1-shock)+.8);
    ctx.restore();
    shards(state,x,y,span*.55,time,OMEN_STRIKE,16,.91);
  }

  const drawers = {
    zipper:drawZip, time:drawTimeStop, requiem:drawBurst, bloom:drawLife,
    crimson:drawStrips, rewind:drawStrips, crystal:drawCrystals, omen:drawOmen,
    precision:drawPrecision, weather:drawWeather
  };
  const timings = {
    zipper:[1240,.28], time:[1180,.49], requiem:[1110,.43], bloom:[1240,.50],
    crimson:[1010,.485], rewind:[950,.49], crystal:[1140,.53], omen:[1300,.553],
    precision:[1060,.49], weather:[1170,.47]
  };

  function moveForeground(state, image, lettering, time) {
    const {scene:{effect}, width} = state;
    if (state.pose) {
      const {x,y,scale,angle} = state.pose;
      const gold = effect === 'bloom';
      const opacity = gold ? pulse(time,.022,.18,.86,.985) : pulse(time,.021,.12,.87,.985);
      image.style.opacity = String(opacity);
      image.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}rad) scale(${scale})`;
      const labelStart = gold ? .386 : .469;
      lettering.style.opacity = String(pulse(time,labelStart,labelStart+.097,.76,.95));
      const slide = (1-easeOut(phase(time,labelStart,labelStart+.19)))*(gold ? -34 : 24);
      lettering.style.transform = `translate3d(${slide}px, 0, 0) rotate(${gold ? -6 : 4}deg)`;
      return opacity;
    }

    let alpha = pulse(time,.055,.22,.73,.96);
    let dx = (1-easeOut(phase(time,0,.27)))*88;
    let dy = (1-easeOut(phase(time,0,.27)))*32;
    let scale = .94+easeOut(phase(time,.05,.24))*.06;
    let angle = 0;
    let crop = 'none';
    if (effect === 'zipper') {
      alpha=pulse(time,.085,.24,.64,.9);
      dx= -78*(1-easeOut(phase(time,0,.28))) - easeOut(phase(time,.55,.92))*(width < 650 ? 160 : 300);
      dy*=.3;
    } else if (effect === 'time') {
      alpha=pulse(time,.03,.20,.67,.95);
      dy=(1-easeOut(phase(time,.015,.19)))*13;
      dx=(1-easeOut(phase(time,.015,.19)))*135 + phase(time,.64,.99)*65;
      scale=.86+.14*easeOut(phase(time,.015,.19));
    } else if (effect === 'crimson') {
      const slice = Math.round(phase(time,.045,.30)*5)/5;
      dx=(1-slice)*142;
      dy=-15;
    } else if (effect === 'requiem') {
      dy=(1-easeOut(phase(time,.025,.30)))*66;
      dx=(1-easeOut(phase(time,.025,.30)))*29;
      scale=.78+.22*easeOut(phase(time,0,.30));
    } else if (effect === 'crystal') {
      const join = easeOut(phase(time,.06,.43));
      dx = (1-join)*136;
      scale = mix(.74,1,join);
      crop = `inset(${(1-join)*33}% 0 0 ${(1-join)*36}%)`;
    } else if (effect === 'rewind') {
      dx = (1-easeOut(phase(time,.06,.42)))*127;
      dy = Math.sin(Math.floor(time*24)*2.1)*9*(1-phase(time,.30,.44));
    } else if (effect === 'precision') {
      const jab = pulse(time,.03,.095,.101,.17) + pulse(time,.14,.196,.206,.28) + pulse(time,.24,.313,.32,.43);
      dx = (1-easeOut(phase(time,0,.31)))*151 - jab*(width < 700 ? 43 : 100);
      dy = 17 - jab*23;
      angle = (1-jab)*.06;
      scale = 1 + .048*jab;
    } else if (effect === 'weather') {
      const drift = easeOut(phase(time,.017,.34));
      dx = (1-drift)*width*.36 + width*.11*phase(time,.68,1);
      dy = -41*(1-drift) + 10*Math.sin(time*5);
      angle = (1-drift)*.15;
    }
    image.style.opacity = String(alpha);
    image.style.clipPath = crop;
    image.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${angle}rad) scale(${scale})`;
    lettering.style.opacity = String(pulse(time,.09,.26,.69,.92));
    lettering.style.transform = `translate3d(${(1-easeOut(phase(time,.08,.28)))*-43}px, 0, 0) rotate(-5deg)`;
    return alpha;
  }

  function run(overlay, scene, showPage, onDone) {
    const canvas=overlay.querySelector('canvas');
    const ctx=canvas.getContext('2d',{alpha:true});
    if (!ctx || !drawers[scene.effect]) {
      showPage();onDone();
      return () => {};
    }

    const image=overlay.querySelector('.stand-fx-portrait');
    const lettering=overlay.querySelector('.stand-fx-lettering');
    const portrait = new Image();
    const [duration,revealAt]=timings[scene.effect];
    const gold = scene.effect === 'bloom';
    const poseFor = gold ? goldPose : scene.effect === 'omen' ? omenPose : null;
    let frame=0, switched=false, canceled=false, width=0, height=0;
    const started=performance.now();
    const state={ctx, scene, particles:makeParticles(innerWidth < 700 ? 38 : 68, scene.title.length)};

    function sizeActor() {
      const aspect = portrait.naturalWidth / portrait.naturalHeight || (gold ? 1.206 : .563);
      state.actorHeight = gold
        ? Math.min(height*.79,width*(width <= 768 ? .76 : .57)/aspect,675)
        : Math.min(height*.70,width*1.03,615);
      state.actorWidth = state.actorHeight * aspect;
      image.style.setProperty('--actor-width', `${state.actorWidth}px`);
      image.style.setProperty('--actor-height', `${state.actorHeight}px`);
      if (switched) measureLanding();
    }

    function measureLanding() {
      const target = scene.destinationImage;
      const rect = target.getBoundingClientRect();
      const [xPercent,yPercent] = getComputedStyle(target).objectPosition.split(' ').map(value => parseFloat(value)/100);
      const scale = Math.min(rect.width/state.actorWidth,rect.height/state.actorHeight);
      state.landing = {
        x:rect.left+(rect.width-state.actorWidth*scale)*xPercent,
        y:rect.top+(rect.height-state.actorHeight*scale)*yPercent,
        scale
      };
    }

    function resize() {
      width=innerWidth;
      height=innerHeight;
      const ratio=Math.min(devicePixelRatio || 1,1.6);
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      state.width=width;
      state.height=height;
      state.pageLeft = Math.max(0, scene.stage.getBoundingClientRect().left);
      if (poseFor) sizeActor();
    }

    function cleanup() {
      canceled=true;
      cancelAnimationFrame(frame);
      removeEventListener('resize',resize);
      document.body.classList.remove('stand-time-stop', 'stand-character-loan');
      document.body.style.removeProperty('--stand-portrait-opacity');
      overlay.hidden=true;
      overlay.classList.remove('in-motion');
      delete overlay.dataset.phase;
      image.hidden=true;
      image.removeAttribute('src');
      ctx.clearRect(0,0,width,height);
    }

    function tick(now) {
      if (canceled) return;
      const time=clamp((now-started)/duration);
      if (!switched && time>=revealAt) {
        switched=true;
        showPage();
        if (poseFor) measureLanding();
      }
      if (scene.effect==='time') document.body.classList.toggle('stand-time-stop',time>=.10 && time<.595);
      ctx.clearRect(0,0,width,height);
      if (poseFor) state.pose = poseFor(state,time);
      drawers[scene.effect](state,time);
      const foreground = moveForeground(state,image,lettering,time);
      // The new page borrows this one portrait until the foreground has exited.
      document.body.classList.toggle('stand-character-loan', switched && !image.hidden && foreground > .08);
      if (poseFor && switched) {
        document.body.style.setProperty('--stand-portrait-opacity',String(1-foreground));
      }
      overlay.dataset.phase=time<revealAt ? 'arrivee' : time<.64 ? 'impact' : 'revelation';
      if (time<1) frame=requestAnimationFrame(tick);
      else { cleanup();onDone(); }
    }

    overlay.dataset.effect=scene.effect;
    overlay.dataset.phase='arrivee';
    overlay.style.setProperty('--effect-accent',scene.accent);
    overlay.querySelector('.stand-transition-caption').textContent=scene.stand;
    overlay.querySelector('.stand-transition-name').textContent=scene.title;
    image.hidden=true;
    image.style.opacity='0';
    image.style.clipPath='none';
    lettering.style.opacity='0';
    portrait.onload=() => {
      if (canceled) return;
      image.src=scene.art;
      image.hidden=false;
      if (poseFor) sizeActor();
    };
    portrait.src=scene.art;
    overlay.hidden=false;
    overlay.classList.add('in-motion');
    resize();
    addEventListener('resize',resize);
    frame=requestAnimationFrame(tick);
    return cleanup;
  }

  globalThis.standTransition={run};
})();
