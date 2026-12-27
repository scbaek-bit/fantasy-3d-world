// Run with page.evaluate() after the game has loaded its starter GLBs.
() => {
  const {W} = CPL.D;
  const canvas = document.createElement('canvas');
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  let stageDisposals = 0, boneDisposals = 0, frames = 0;
  const raf = window.requestAnimationFrame;
  const cancel = window.cancelAnimationFrame;
  const pending = new Set();
  window.requestAnimationFrame = callback => {
    const id = raf.call(window, callback);
    pending.add(id);
    return id;
  };
  window.cancelAnimationFrame = id => {
    if (pending.delete(id)) frames++;
    cancel.call(window, id);
  };
  try {
    for (let cycle = 0; cycle < 3; cycle++) {
      const preview = W.createCreatorPreview(canvas);
      const startCount = stageDisposals;
      let expected = boneDisposals;
      try {
        for (const cls of ['knight', 'ranger', 'mage']) {
          preview.setChar(cls, cycle);
          assert(boneDisposals === expected, 'previous bone textures still live');
          const hero = preview.hero();
          assert(hero?.cls === cls && preview.available(), 'failed to reopen '+cls);
          if (cls === 'knight') {
            for (const node of hero.group.parent.children) {
              if (!node.isMesh) continue;
              for (const item of [node.geometry, node.material]) {
                item.addEventListener('dispose', () => stageDisposals++);
              }
            }
          }
          const textures = new Set();
          hero.model.traverse(node => {
            if (node.skeleton?.boneTexture) textures.add(node.skeleton.boneTexture);
          });
          assert(textures.size > 0, 'no skinned meshes');
          expected += textures.size;
          for (const texture of textures) {
            texture.addEventListener('dispose', () => boneDisposals++);
          }
        }
      } finally {
        preview.dispose();
        preview.dispose();
      }
      assert(!preview.hero() && !preview.available(), 'preview still active');
      assert(stageDisposals === startCount + 4, 'stage cleanup');
      assert(boneDisposals === expected, 'final bone texture cleanup');
      assert(!pending.size, 'preview frame left queued');
    }
    return {stageDisposals, boneDisposals, frames};
  } finally {
    window.requestAnimationFrame = raf;
    window.cancelAnimationFrame = cancel;
  }
}
