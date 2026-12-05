// Both hull-mounted LED boards use the same pre-rendered atlas and one draw call.
window.makeLeviathanScreen = function () {
  const T = THREE;
  const title = '先锋学会小班课';
  const date = '12月28～30日';
  const city = '深圳开课';
  const group = new T.Group();
  group.name = '飞空艇 · 双舷课程 LED';

  const atlas = document.createElement('canvas');
  atlas.width = 1024;
  atlas.height = 512;
  const g = atlas.getContext('2d', { alpha: false });
  const W = 1000, H = 150, tile = 128, pad = 4;
  const paper = '#e6f4f0', frost = '#96d9f0', navy = '#0c2940';

  // Original sixteen-row bitmap lettering. Each four hex digits encode one
  // row, most significant occupied column first. The CJK and numeral counters
  // are drawn directly on the sign grid, so no font download or fallback can
  // change the shapes of 深圳, the date, or its full-width wave.
  const letters = {
    '0': [10, '000000fc00fc03cf03cf03cf03cf03cf03cf03cf03cf03cf03cf00fc00fc0000'],
    '1': [10, '0000003c003c00fc00fc003c003c003c003c003c003c003c003c00ff00ff0000'],
    '2': [10, '000000fc00fc03cf03cf000f000f003c003c00f000f003c003c003ff03ff0000'],
    '3': [10, '000003fc03fc000f000f000f000f00fc00fc000f000f000f000f03fc03fc0000'],
    '8': [10, '000000fc00fc03cf03cf03cf03cf00fc00fc03cf03cf03cf03cf00fc00fc0000'],
    '先': [16, '00c008c008c01ffe1ffe20c040c0ffffffff03600360076006630e633c3f783e'],
    '锋': [16, '306030fe7cc261c4e1b8fc3c7cc3333031fefc3031fe303037ff3bff30300030'],
    '学': [16, '330c331c3bb819b0ffffffffc003cff30018007801f0ffff0180018007800780'],
    '会': [16, '01c003e007700e383c1ef80feff3000000007ffe7ffe030007300e381ffc1ffe'],
    '小': [16, '0180018001800180018019981998399c318e71866187e183c180018007800780'],
    '班': [16, '00c0f8fff8ff20cc20cc24cc24ccfaff22cc20cc21cc218c2f8c3f0cff7fe67f'],
    '课': [16, '600073fe3a321a3203fef232f23233fe303037ff37ff347838b4333204310030'],
    '深': [16, '600077ff3c011c590498c318e40f7060306007ff1fff187838fc716f6667e861'],
    '圳': [16, '000331933193319331933193fd93fd933193319331933f933f93fb93e3030703'],
    '开': [16, '00007ffe7ffe0c300c300c300c30ffffffff0c300c300c301c3018307830f030'],
    '月': [16, '1ffc1ffe1806180618061ffe1806180618061ffe1806180618063806301e701e'],
    '日': [16, '00003ffc3ffc300c300c300c300c3ffc3ffc300c300c300c300c3ffc3ffc0000'],
    '～': [12, '000000000000000000000000000003c303c30c3c0c3c00000000000000000000']
  };
  function headline(parts, x, y, width, height) {
    const glyphs = [];
    for (const [text, ink] of parts) {
      for (const ch of text) {
        const [columns, rows] = letters[ch];
        glyphs.push({columns, rows, ink});
      }
    }
    const tracking = 1.35;
    const total = glyphs.reduce((sum, glyph) => sum + glyph.columns, 0)
      + tracking * (glyphs.length - 1);
    const pitch = Math.min(width / total, height / 16);
    const frame = g.getTransform();
    const top = frame.f + frame.d * (y + (height - 16 * pitch) * .5);
    let left = frame.e + frame.a * (x + (width - total * pitch) * .5);
    const sx = frame.a * pitch, sy = frame.d * pitch;
    // Snap luminous modules to atlas texels. At small caption sizes, merge
    // directly adjacent lamps to keep single-pixel strokes open and readable.
    const gutter = Math.min(sx, sy) >= 4.5 ? .085 : 0;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const {columns, rows, ink} of glyphs) {
      g.fillStyle = ink;
      for (let row = 0; row < 16; row++) {
        const bits = parseInt(rows.slice(4 * row, 4 * row + 4), 16);
        const y0 = Math.round(top + (row + gutter * .5) * sy);
        const y1 = Math.round(top + (row + 1 - gutter * .5) * sy);
        for (let col = 0; col < columns; col++) {
          if (!(bits & (1 << (columns - 1 - col)))) continue;
          const x0 = Math.round(left + (col + gutter * .5) * sx);
          const x1 = Math.round(left + (col + 1 - gutter * .5) * sx);
          g.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
      left += (columns + tracking) * sx;
    }
    g.restore();
  }

  function plate(row, paint) {
    g.fillStyle = '#081a2d';
    g.fillRect(0, row * tile, atlas.width, tile);
    g.save();
    g.translate(0, row * tile + pad);
    g.scale(atlas.width / W, (tile - 2 * pad) / H);
    const field = g.createLinearGradient(0, 0, W, H);
    field.addColorStop(0, '#103a56');
    field.addColorStop(.42, '#0a223d');
    field.addColorStop(1, '#102c45');
    g.fillStyle = field;
    g.fillRect(0, 0, W, H);
    // Two corner returns keep the graphics grounded in the steel screen cassette.
    g.fillStyle = '#508499';
    g.fillRect(14, 7, 47, 2);
    g.fillRect(14, 7, 2, 15);
    g.fillRect(940, 141, 46, 2);
    g.fillRect(984, 129, 2, 14);
    paint();
    g.restore();
  }

  plate(0, () => headline([['先锋学会', paper], ['小班课', frost]], 24, 12, 952, 126));
  plate(1, () => {
    headline([[date, paper]], 20, 9, 718, 132);
    g.fillStyle = '#aad9e3';
    g.fillRect(760, 9, 222, 132);
    headline([['深圳', navy]], 768, 14, 206, 57);
    headline([['开课', navy]], 768, 78, 206, 57);
  });
  plate(2, () => {
    headline([[city, paper]], 16, 9, 681, 132);
    g.fillStyle = '#508499';
    g.fillRect(707, 17, 2, 116);
    headline([['12月', frost]], 721, 12, 256, 51);
    headline([['28～30日', frost]], 714, 74, 269, 62);
  });

  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 2;

  const timing = { value: new T.Vector3(0, 1, 0) };
  const material = new T.MeshBasicMaterial({
    map: texture, toneMapped: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3
  });
  material.name = '飞空艇 · 冰蓝 LED 显示面';
  material.customProgramCacheKey = () => 'futian-leviathan-course-led';
  material.onBeforeCompile = shader => {
    shader.uniforms.courseCue = timing;
    shader.fragmentShader = 'uniform vec3 courseCue;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `vec2 st = vMapUv;
       float row = courseCue.x;
       float mixEdge = courseCue.z * 1.16 - .08 - st.x;
       float switchAt = smoothstep(-.065, .065, mixEdge);
       vec2 sheet = vec2(st.x, (3.0 - row + .03125 + st.y * .9375) * .25);
       vec3 panel = texture2D(map, sheet).rgb;
       if (courseCue.z > 0.0) {
         vec2 nextSheet = vec2(st.x, (3.0 - courseCue.y + .03125 + st.y * .9375) * .25);
         panel = mix(panel, texture2D(map, nextSheet).rgb, switchAt);
       }
       // Subtle horizontal diode rows resolve only when the sign is large
       // enough on screen. Increasing distance converges to a solid colour.
       float rows = st.y * 69.0;
       float resolvable = 1.0 - smoothstep(.24, .49, fwidth(rows));
       panel *= 1.0 - .045 * resolvable * (1.0 + cos(rows * 6.2831853)) * .5;
       diffuseColor.rgb *= panel;`
    );
  };

  const positions = [], uv = [], indices = [];
  [-1, 1].forEach(side => {
    const base = positions.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      positions.push(-12 + (u - .5) * 400 * side, (v - .5) * 60, 91.3 * side);
      uv.push(u, v);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const board = new T.Mesh(geometry, material);
  board.name = '先锋学会小班课 · 12 月 28～30 日深圳开课';
  group.add(board);

  // A slow wipe takes 0.55 s, followed by a fully stationary reading interval.
  const ends = [6.6, 15.2, 21.0];
  function update(elapsed) {
    const s = Math.max(0, elapsed) % ends[2];
    const row = s < ends[0] ? 0 : s < ends[1] ? 1 : 2;
    timing.value.set(row, (row + 1) % 3, T.MathUtils.clamp((s - ends[row] + .55) / .55, 0, 1));
  }
  return { group, material, update, stats: { title, date, city, sides: 2, draws: 1 } };
};
