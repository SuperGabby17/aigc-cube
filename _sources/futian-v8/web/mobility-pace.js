// Cruise speeds in survey metres per second, before the night layout compresses XZ.
(() => {
  const walk = 1;
  window.FutianPace = Object.freeze({walk, cycle: 3 * walk, car: 5 * walk, airliner: 8 * walk});
})();
