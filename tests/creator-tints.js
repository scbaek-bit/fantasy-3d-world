// Run with page.evaluate() on an open creator in an isolated browser profile.
() => {
  const {UI, HERO_TINTS} = window.CPL.D;
  const preview = UI.creatorPreview();
  const assert = (value, label) => { if (!value) throw Error(label); };
  const click = selector => document.querySelector(selector).click();
  const materials = root => {
    const result = new Set();
    root?.traverse(node => {
      if (node.material) [node.material].flat().forEach(m => result.add(m));
    });
    return [...result];
  };
  const report = [];
  assert(HERO_TINTS.length === 17, 'palette size');
  for (const cls of ['knight','ranger','mage']) {
    click('[data-cr-tint="0"]');
    click('[data-cr-cls="' + cls + '"]');
    const rig = preview.hero();
    assert(rig.cls === cls && rig.nativeRig, cls);
    const original = materials(rig.model).map(m => [m,m.map,m.color?.getHex()]);
    const equipment = new Set([...materials(rig.prop), ...materials(rig.shieldProp)]);
    assert(preview.demoAttack(), cls+' attack');
    const attack = rig._atkT;
    const live = new Set();
    const palettes = new Set();
    for (let step=1; step<=17; step++) {
      const i = step % 17;
      click('[data-cr-tint="'+i+'"]');
      assert(preview.hero() === rig && rig._atkT === attack, cls+' animation reset');
      assert(UI.creatorState().tint === i, 'selection');
      assert(document.querySelector('[data-cr-tint][aria-pressed=true]').dataset.crTint === String(i), 'button');
      assert(document.querySelector('#crTintName').textContent === HERO_TINTS[i].ko, 'label');
      assert(live.size === 0, cls+' leaked texture');
      let sample;
      for (const [m,map,color] of original) {
        const changed = m.map !== map || m.color?.getHex() !== color;
        if (!i || equipment.has(m)) assert(!changed, cls+' equipment or default changed');
        if (map && m.map !== map && !live.has(m.map)) {
          const texture = m.map;
          assert(texture.image !== map.image, 'shared atlas');
          sample ||= texture.image;
          live.add(texture);
          texture.addEventListener('dispose', () => live.delete(texture));
        }
      }
      if (i) {
        assert(live.size, cls+' missing tinted atlas '+i);
        const pixels = sample.getContext('2d').getImageData(0,0,sample.width,sample.height).data;
        let hash = 0;
        for (const value of pixels) hash = Math.imul(hash,31) + value | 0;
        palettes.add(hash);
      }
    }
    assert(palettes.size === 16, cls+' repeated tint');
    report.push([cls,original.length,equipment.size,palettes.size]);
  }
  return report;
}
