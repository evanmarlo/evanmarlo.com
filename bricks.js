// Interactive side-view bricks that sit on the studs of the black Projects section.
// Bricks snap to a stud grid, stack on each other, and fall when what's under them is removed.
(function () {
  const zone = document.getElementById('brick-zone');
  if (!zone) return;

  const PITCH = 30;     // width of one stud column (px)
  const BRICK_H = 36;   // height of one brick (px)
  const STUD_H = 6;     // height of the studs on top of a brick (px)
  const MAX_ROWS = 6;   // how tall stacks may get

  // Random starting layout
  const BRICK_WIDTHS = [1, 2, 2, 3, 4, 4, 6]; // repeats make those sizes more common
  const MIN_BRICKS = 3;
  const MAX_BRICKS = 6;
  const START_AREA = 40;   // bricks start within this many centered columns
  const START_ROWS = 2;    // starting stacks are at most this tall

  let cols = 0;
  let offset = 0;
  let drag = null;

  // Tall enough for MAX_ROWS bricks plus the top row's studs.
  zone.style.height = MAX_ROWS * BRICK_H + STUD_H + 'px';

  function measure() {
    cols = Math.floor(zone.clientWidth / PITCH);
    offset = Math.floor((zone.clientWidth - cols * PITCH) / 2);
    zone.style.setProperty('--grid-offset', offset + 'px');
  }

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  measure();

  // Drop random bricks into random columns. A brick may only land on a flat spot
  // (every column under it at the same height), so nothing starts with an overhang.
  const area = Math.min(cols, START_AREA);
  const areaStart = Math.floor((cols - area) / 2);
  const heights = new Array(cols).fill(0); // stack height in each column
  const start = [];
  const count = randInt(MIN_BRICKS, MAX_BRICKS);
  for (let n = 0; n < count; n++) {
    const w = Math.min(BRICK_WIDTHS[randInt(0, BRICK_WIDTHS.length - 1)], area);
    for (let attempt = 0; attempt < 20; attempt++) {
      const col = areaStart + randInt(0, area - w);
      const span = heights.slice(col, col + w);
      const row = span[0];
      const flat = span.every(function (h) { return h === row; });
      if (flat && row < START_ROWS) {
        start.push({ w: w, col: col, row: row });
        for (let c = col; c < col + w; c++) heights[c] = row + 1;
        break;
      }
    }
  }

  const bricks = start.map(function (s) {
    const el = document.createElement('div');
    el.className = 'brick';
    el.style.width = s.w * PITCH + 'px';
    el.style.height = BRICK_H + 'px';
    for (let i = 0; i < s.w; i++) {
      const stud = document.createElement('span');
      stud.className = 'stud';
      stud.style.left = i * PITCH + 'px';
      el.appendChild(stud);
    }
    zone.appendChild(el);
    const brick = { el: el, w: s.w, col: s.col, row: s.row };
    el.addEventListener('pointerdown', function (e) { startDrag(e, brick); });
    return brick;
  });

  function overlaps(a, aCol, b) {
    return b.col < aCol + a.w && aCol < b.col + b.w;
  }

  // Let every brick (except `skip`) fall onto whatever is below it.
  function settle(skip) {
    const list = bricks.filter(function (b) { return b !== skip; })
      .sort(function (a, b) { return a.row - b.row; });
    const placed = [];
    list.forEach(function (b) {
      let r = 0;
      placed.forEach(function (p) {
        if (overlaps(b, b.col, p)) r = Math.max(r, p.row + 1);
      });
      b.row = r;
      placed.push(b);
    });
  }

  // A spot is valid if it's empty and the brick is resting on the ground or another brick.
  function isValid(brick, col, row) {
    let supported = row === 0;
    for (const o of bricks) {
      if (o === brick || !overlaps(brick, col, o)) continue;
      if (o.row === row) return false;
      if (o.row === row - 1) supported = true;
    }
    return supported;
  }

  function render(b) {
    b.el.style.left = offset + b.col * PITCH + 'px';
    b.el.style.top = zone.clientHeight - (b.row + 1) * BRICK_H + 'px';
    b.el.style.zIndex = b.row + 1;
  }

  function renderAll(skip) {
    bricks.forEach(function (b) { if (b !== skip) render(b); });
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function startDrag(e, brick) {
    e.preventDefault();
    const rect = zone.getBoundingClientRect();
    drag = {
      brick: brick,
      dx: e.clientX - rect.left - brick.el.offsetLeft,
      dy: e.clientY - rect.top - brick.el.offsetTop,
      snapshot: bricks.map(function (b) { return { col: b.col, row: b.row }; }),
    };
    brick.el.setPointerCapture(e.pointerId);
    brick.el.classList.add('dragging');
  }

  zone.addEventListener('pointermove', function (e) {
    if (!drag) return;
    const b = drag.brick;
    if (!drag.lifted) {
      // Once the brick actually moves, anything that was resting on it falls.
      drag.lifted = true;
      settle(b);
      renderAll(b);
    }
    const rect = zone.getBoundingClientRect();
    const x = clamp(e.clientX - rect.left - drag.dx, 0, zone.clientWidth - b.w * PITCH);
    const y = clamp(e.clientY - rect.top - drag.dy, STUD_H, zone.clientHeight - BRICK_H);
    b.el.style.left = x + 'px';
    b.el.style.top = y + 'px';
  });

  function endDrag() {
    if (!drag) return;
    const b = drag.brick;
    const col = clamp(Math.round((b.el.offsetLeft - offset) / PITCH), 0, cols - b.w);
    const targetRow = (zone.clientHeight - b.el.offsetTop - BRICK_H) / BRICK_H;

    // Find the valid row in this column closest to where the brick was dropped.
    let best = -1;
    for (let r = 0; r < MAX_ROWS; r++) {
      if (isValid(b, col, r) && (best < 0 || Math.abs(r - targetRow) < Math.abs(best - targetRow))) {
        best = r;
      }
    }

    if (best >= 0) {
      b.col = col;
      b.row = best;
    } else {
      // Nowhere to put it: put everything back where it was.
      drag.snapshot.forEach(function (s, i) {
        bricks[i].col = s.col;
        bricks[i].row = s.row;
      });
    }

    b.el.classList.remove('dragging');
    drag = null;
    renderAll();
  }

  zone.addEventListener('pointerup', endDrag);
  zone.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', function () {
    measure();
    bricks.forEach(function (b) { b.col = clamp(b.col, 0, cols - b.w); });
    settle();
    renderAll();
  });

  settle();
  renderAll();
  // Turn on the snap animation only after the first placement.
  requestAnimationFrame(function () { zone.classList.add('ready'); });
})();
