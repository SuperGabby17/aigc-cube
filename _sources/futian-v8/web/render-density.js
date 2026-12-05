// Keep detailed materials resident while adapting the number of shaded pixels.
window.makeFutianRenderDensity = function () {
  const top = 5;
  let stage = top, stable = 0, slow = 0, hold = 0, lastQuality, lastMode, target = 60;
  let floor = 1, ceiling = 1, budget = 0;

  function fit(w, h, q, mode, limit) {
    const density = window.devicePixelRatio || 1;
    const phone = Math.min(w, h) < 600;
    const tier = q < .5 ? 0 : q < .85 ? 1 : q < 1 ? 2 : 3;
    const minPixels = (phone ? [120000,360000,620000,820000] : [180000,540000,900000,1270000])[tier];
    const maxPixels = (phone ? [240000,680000,2100000,5000000] : [400000,900000,2800000,5000000])[tier];
    const hardware = Math.min(limit / w, limit / h);
    floor = Math.min(hardware, density, 1.6, Math.sqrt(minPixels / (w*h)));
    // Bound the color/depth targets on large panels, even with an excessive DPR.
    budget = navigator.deviceMemory && navigator.deviceMemory <= 2 ? Math.min(maxPixels,3200000) : maxPixels;
    ceiling = Math.max(floor, Math.min(density, 4, hardware, Math.sqrt(budget/(w*h))));
    if (q !== lastQuality || lastMode !== mode) {
      stage = tier === 0 ? 2 : mode === 'auto' ? 3 : top;
      stable = slow = hold = 0;
    }
    lastMode = mode; lastQuality = q;
    return floor * (ceiling === floor ? 1 : Math.pow(ceiling/floor,stage/top));
  }

  function sample(fps, lateShare, targetHz=60) {
    target = targetHz;
    if (ceiling <= floor * 1.025) return false;
    if (hold > 0) { hold--; return false; }
    const congested = fps < target*.91 || lateShare > .16;
    slow = congested ? slow + 1 : 0;
    stable = fps >= target*.96 && lateShare < .05 ? stable + 1 : 0;
    // A single shader compile or texture upload can depress the mean FPS.
    // Only cut two steps when slow frames are spread throughout the window.
    const repeatedMisses = lateShare > .16;
    if (stage > 0 && (slow >= 2 || (fps < target*.68 && repeatedMisses))) {
      stage = Math.max(0,stage-(fps<target*.72 && repeatedMisses ? 2 : 1));
      stable = slow = 0; hold = 1;
      return true;
    }
    if (stage < top && stable >= 5) {
      stage++; stable = slow = 0; hold = 1;
      return true;
    }
    return false;
  }
  return {
    fit,sample,
    get atFloor(){return stage===0 || ceiling<=floor*1.025;},
    get atCeiling(){return stage===top || ceiling<=floor*1.025;},
    inspect(){return {stage,stages:top+1,floor,ceiling,budget,targetFps:target};}
  };
};
