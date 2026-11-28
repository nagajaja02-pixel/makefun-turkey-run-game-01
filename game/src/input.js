// Keyboard and pointer edges are consumed once per simulation update.
'use strict';
GB.Input = class Input {
  /** Listen for desktop controls without browser scrolling. */
  constructor(canvas, audio) {
    this.held = new Set();
    this.edges = new Set();
    this.pointer = false;
    this.audio = audio;
    const handled = ['Space', 'ArrowUp', 'ArrowDown', 'KeyX', 'KeyC', 'ShiftLeft', 'ShiftRight', 'KeyP', 'Escape',
      'KeyR', 'KeyM', 'KeyH', 'Enter'];
    window.addEventListener('keydown', e => {
      if (!handled.includes(e.code))
        return;
      e.preventDefault();
      audio.start();
      if (!this.held.has(e.code))
        this.edges.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', e => this.held.delete(e.code));
    window.addEventListener('blur', () => {
      this.held.clear();
      this.edges.add('Blur');
    });
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      canvas.focus();
      audio.start();
      this.pointer = true;
    });
  }
  /** Consume a single press from one or more keys. */
  press(...keys) {
    let found = false;
    keys.forEach(k => {
      if (this.edges.delete(k))
        found = true;
    });
    return found;
  }
  /** Return whether any named control is held. */
  down(...keys) {
    return keys.some(k => this.held.has(k));
  }
  /** Consume one pointer press. */
  click() {
    const v = this.pointer;
    this.pointer = false;
    return v;
  }
  /** Discard input edges when switching scenes. */
  clear() {
    this.edges.clear();
    this.pointer = false;
  }
};
