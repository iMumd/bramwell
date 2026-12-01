// Example extension: a new hairstyle, pose, accessory, prop and set.
export default ({ extendCast, defineProp, defineSet, prop, ground, SH, C }) => {
  extendCast({
    hairs: {
      curly: ({ RAW, smooth, coil, r }) => [RAW(smooth(coil(100, 56, 30, 186, 354, 10, 6.5, r))), RAW(smooth(coil(100, 50, 20, 200, 340, 6, 5, r, 1.2)))],
    },
    poses: { salute: [[SH, [86, 128], [80, 150]], [SH, [128, 96], [110, 58]]] },
    accessories: {
      crown: ({ F, C }) => [F((ctx) => {
        ctx.beginPath(); ctx.moveTo(78, 34); ctx.lineTo(80, 10); ctx.lineTo(92, 24); ctx.lineTo(100, 4); ctx.lineTo(108, 24); ctx.lineTo(120, 10); ctx.lineTo(122, 34); ctx.closePath();
        ctx.fillStyle = C.olive; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke();
      })],
    },
  });
  defineProp('cactus', () => [
    { pts: [[-14, 0], [-16, -120], [0, -132], [16, -120], [14, 0]], closed: true, fill: C.sage },
    { pts: [[-15, -60], [-40, -64], [-42, -96]] }, { pts: [[15, -80], [38, -84], [40, -110]] },
  ]);
  defineSet('desert', (ctx, o) => {
    prop(ctx, 'sun', { x: o.W * 0.78, y: o.ground - 520, s: o.s, t: o.t, tone: o.tone, p: o.p });
    prop(ctx, 'cactus', { x: o.W * 0.16, y: o.ground, s: o.s * 1.3, t: o.t, tone: o.tone, p: o.p });
    prop(ctx, 'cactus', { x: o.W * 0.86, y: o.ground, s: o.s, t: o.t, tone: o.tone, p: o.p, seed: 4 });
    ground(ctx, { ...o, y: o.ground });
  });
};
