/** Keyboard and standard-gamepad focus. Preferences stay in localStorage, never in the save. */
export const CONTROLLER_ACCESS_KEY = 'primalbound-controller-access';
export const FOCUS_RING = Object.freeze({
  outline: '#f2d48a',
  halo: '#121a16',
  lightSurface: '#d8c9a7',
});
export const DEFAULT_CONTROLLER_SETTINGS = Object.freeze({version: 1, navigation: true, hint: true});

const ARROWS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};

export function createInputMemory() {
  return {buttons: Object.create(null), held: null, heldAt: 0};
}

export function parseControllerSettings(raw) {
  if (raw == null || raw === '') return {...DEFAULT_CONTROLLER_SETTINGS};
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const keys = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? Object.keys(parsed) : [];
    if (parsed?.version !== 1 || keys.length !== 3 || !keys.includes('version') || typeof parsed.navigation !== 'boolean' || typeof parsed.hint !== 'boolean') {
      return {...DEFAULT_CONTROLLER_SETTINGS};
    }
    return {version: 1, navigation: parsed.navigation, hint: parsed.hint};
  } catch {
    return {...DEFAULT_CONTROLLER_SETTINGS};
  }
}

export function readControllerSettings(storage) {
  try {
    return parseControllerSettings(storage?.getItem?.(CONTROLLER_ACCESS_KEY) ?? null);
  } catch {
    return {...DEFAULT_CONTROLLER_SETTINGS};
  }
}

export function writeControllerSettings(storage, settings) {
  const next = {
    version: 1,
    navigation: settings?.navigation !== false,
    hint: settings?.hint !== false,
  };
  try {
    storage?.setItem?.(CONTROLLER_ACCESS_KEY, JSON.stringify(next));
  } catch {
    // Full or blocked browser storage must not break the click that changed the setting.
  }
  return next;
}

/** Only a connected pad that reports the standard mapping is read, even when another device is listed first. */
export function pickStandardGamepad(pads) {
  for (const pad of Array.from(pads || [])) {
    if (pad && pad.mapping === 'standard' && pad.connected !== false) return pad;
  }
  return null;
}

export function controllerHint(settings, gamepadConnected) {
  if (!settings?.navigation) return 'Controller navigation is off. Tab and Enter still work.';
  if (gamepadConnected) return 'Stick or arrows move the highlight. A or Enter confirms. B or Escape goes back. LB and RB change tabs.';
  return 'Arrow keys move the highlight. Enter confirms. Escape goes back. A controller uses A, B, LB and RB.';
}

export function keyboardIntent(event) {
  if (!event || event.altKey || event.ctrlKey || event.metaKey) return null;
  if (event.key === 'Escape') return {type: 'back'};
  const tag = String(event.target?.tagName || '').toUpperCase();
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable;
  if (typing || event.shiftKey) return null;
  const direction = ARROWS[event.key];
  return direction ? {type: 'move', direction} : null;
}

function centre(rect) {
  return {x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2};
}

/** Pick the next rectangle in a direction. `index` breaks ties toward the earlier candidate. */
export function nextFocusTarget(current, candidates, direction) {
  const vertical = direction === 'up' || direction === 'down';
  const forward = direction === 'down' || direction === 'right' ? 1 : direction === 'up' || direction === 'left' ? -1 : 0;
  if (!current || !Array.isArray(candidates) || !forward) return null;
  const origin = centre(current);
  let best = null;
  let bestScore = Infinity;
  let bestIndex = Infinity;
  candidates.forEach((candidate, listIndex) => {
    if (!candidate || candidate === current || candidate.index === current.index) return;
    const point = centre(candidate);
    const primary = vertical ? (point.y - origin.y) * forward : (point.x - origin.x) * forward;
    const secondary = vertical ? Math.abs(point.x - origin.x) : Math.abs(point.y - origin.y);
    if (primary < 4) return;
    const corridor = secondary <= Math.max(48, primary);
    const score = (corridor ? 0 : 100000) + primary + secondary * 1.5;
    const index = Number.isInteger(candidate.index) ? candidate.index : listIndex;
    if (score < bestScore || (score === bestScore && index < bestIndex)) {
      best = candidate;
      bestScore = score;
      bestIndex = index;
    }
  });
  return best;
}

export function stepIndex(length, index, direction) {
  if (!Number.isInteger(length) || length < 1) return 0;
  const current = Number.isInteger(index) && index >= 0 && index < length ? index : 0;
  const delta = direction < 0 ? -1 : 1;
  return (current + delta + length) % length;
}

export function stepEnabledIndex(entries, selectedIndex, direction) {
  const enabled = [];
  (entries || []).forEach((entry, index) => { if (!entry?.disabled) enabled.push(index); });
  if (!enabled.length) return Number.isInteger(selectedIndex) ? selectedIndex : 0;
  const position = enabled.indexOf(selectedIndex);
  return enabled[stepIndex(enabled.length, position < 0 ? 0 : position, direction)];
}

function buttonDown(pad, index, threshold) {
  const button = pad.buttons?.[index];
  if (!button) return false;
  return button.pressed === true || Number(button.value) >= threshold;
}

function rising(memory, index, down) {
  const was = memory.buttons[index] === true;
  memory.buttons[index] = down;
  return down && !was;
}

/**
 * Standard Gamepad mapping: A confirm, B back, LB/RB shoulders, D-pad or left stick to move.
 * Unknown mappings are ignored so a mislabelled pad cannot press the wrong control.
 */
export function readGamepad(pad, memory, now, options = {}) {
  const threshold = options.threshold ?? 0.5;
  const release = options.release ?? 0.35;
  const repeatMs = options.repeatMs ?? 320;
  const intent = {move: null, confirm: false, back: false, shoulder: 0};
  if (!memory) return intent;
  if (!pad || pad.mapping !== 'standard' || !Number.isFinite(now)) {
    memory.buttons = Object.create(null);
    memory.held = null;
    return intent;
  }
  if (rising(memory, 0, buttonDown(pad, 0, threshold))) intent.confirm = true;
  if (rising(memory, 1, buttonDown(pad, 1, threshold))) intent.back = true;
  if (rising(memory, 4, buttonDown(pad, 4, threshold))) intent.shoulder -= 1;
  if (rising(memory, 5, buttonDown(pad, 5, threshold))) intent.shoulder += 1;
  const dpad = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']].find(([index]) => buttonDown(pad, index, threshold));
  let direction = dpad?.[1] ?? null;
  if (!direction) {
    const x = Number(pad.axes?.[0]) || 0;
    const y = Number(pad.axes?.[1]) || 0;
    const dominant = Math.max(Math.abs(x), Math.abs(y));
    const limit = memory.held ? release : threshold;
    if (dominant >= limit) direction = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  }
  if (!direction) memory.held = null;
  else if (memory.held !== direction) {
    intent.move = direction;
    memory.held = direction;
    memory.heldAt = now;
  } else if (now - memory.heldAt >= repeatMs) {
    intent.move = direction;
    memory.heldAt = now;
  }
  if (intent.confirm || intent.back || intent.shoulder) intent.move = null;
  return intent;
}
