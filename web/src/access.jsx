import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {safeLocalStorage} from './deviceSaveRecovery.js';
import {
  controllerHint, createInputMemory, keyboardIntent, nextFocusTarget, pickStandardGamepad, readControllerSettings,
  readGamepad, stepEnabledIndex, writeControllerSettings,
} from './controllerAccess.js';
const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', 'summary', '[tabindex]:not([tabindex="-1"])',
].join(',');

function available(element) {
  if (!element?.getBoundingClientRect) return false;
  if (element.closest('[inert], [hidden]')) return false;
  for (let node = element; node; node = node.parentElement) {
    if (node.getAttribute?.('aria-hidden') === 'true') return false;
  }
  const rect = element.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) return false;
  const style = window.getComputedStyle(element);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

function focusRoot() {
  return document.querySelector('[role="dialog"][aria-modal="true"]') || document.querySelector('.outpost-shell') || document.body;
}

function focusables(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter(element => element.tabIndex >= 0 && available(element));
}

function moveFocus(direction) {
  const root = focusRoot();
  const items = focusables(root);
  if (!items.length) return false;
  const rects = items.map((element, index) => {
    const rect = element.getBoundingClientRect();
    return {index, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom};
  });
  const currentIndex = items.indexOf(document.activeElement);
  // A control can pass the checks above and still refuse focus. Try the next candidate instead of stalling.
  let pool = rects;
  for (let attempt = 0; attempt < rects.length; attempt += 1) {
    const next = currentIndex >= 0 ? nextFocusTarget(rects[currentIndex], pool, direction) : pool[0];
    if (!next) return false;
    items[next.index].focus();
    if (document.activeElement === items[next.index]) return true;
    pool = pool.filter(candidate => candidate.index !== next.index);
  }
  return false;
}

/** Hide the heavy ring after a mouse or touch press; any key or pad input brings it back. */
function setInputMode(mode) {
  const root = document.documentElement;
  if (mode === 'pointer') root.dataset.input = 'pointer';
  else delete root.dataset.input;
}

function reviewCancel(root) {
  const regions = [...root.querySelectorAll('[aria-label]')].filter(element => /review|confirm/i.test(element.getAttribute('aria-label') || ''));
  return regions.flatMap(region => [...region.querySelectorAll('button')]).filter(button => !button.disabled && available(button) && /^cancel\b/i.test(button.innerText.trim())).at(-1) || null;
}

function runBack(fromKeyboard) {
  const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
  if (dialog) {
    if (!fromKeyboard) dialog.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    return;
  }
  const active = document.activeElement;
  const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
  const label = active?.closest?.('[aria-label]')?.getAttribute?.('aria-label') || '';
  if (fromKeyboard && typing && !/review|confirm/i.test(label)) return;
  reviewCancel(document)?.click();
}

function activateFocused() {
  const element = document.activeElement;
  if (!element || element === document.body || element === document.documentElement) return;
  const tag = element.tagName;
  if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') element.click();
  else if (tag === 'INPUT' && (element.type === 'checkbox' || element.type === 'radio')) element.click();
}

function tabControls(root) {
  const controls = [];
  for (const element of root.querySelectorAll('nav, [role="tablist"], select[data-controller-tabs]')) {
    if (element.tagName === 'SELECT') {
      if (available(element)) controls.push({kind: 'select', element});
      continue;
    }
    const buttons = [...element.querySelectorAll('button')].filter(button => button.hasAttribute('aria-pressed') && !button.disabled && available(button));
    if (buttons.length > 1) controls.push({kind: 'buttons', element, buttons});
  }
  return controls;
}

function switchTabs(direction) {
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return false;
  const root = document.querySelector('#outpost-content');
  const active = document.activeElement;
  if (!root || !active || !root.contains(active)) return false;
  const controls = tabControls(root);
  const control = controls.find(item => item.element.contains(active))
    || controls.filter(item => (active.compareDocumentPosition(item.element) & Node.DOCUMENT_POSITION_PRECEDING) !== 0).at(-1);
  if (!control) return false;
  if (control.kind === 'select') {
    const select = control.element;
    const next = stepEnabledIndex([...select.options].map(option => ({disabled: option.disabled})), select.selectedIndex, direction);
    if (next === select.selectedIndex) return false;
    select.value = select.options[next].value;
    select.dispatchEvent(new Event('change', {bubbles: true}));
    select.focus();
    return true;
  }
  const pressed = control.buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  const button = control.buttons[stepEnabledIndex(control.buttons.map(item => ({disabled: item.disabled})), pressed, direction)];
  button?.click();
  button?.focus();
  return Boolean(button);
}

function SettingsDialog({settings, onChange, onClose}) {
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const buttons = () => [...panel.current.querySelectorAll('button:not([disabled])')].filter(available);
    buttons()[0]?.focus();
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = buttons();
      const first = items[0];
      const last = items.at(-1);
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (previous?.isConnected) previous.focus?.();
    };
  }, [onClose]);
  return <div className="controller-settings-layer">
    <button type="button" aria-label="Close controller settings backdrop" tabIndex={-1} onClick={onClose}/>
    <section ref={panel} id="controller-settings" className="controller-settings" role="dialog" aria-modal="true" aria-labelledby="controller-settings-title">
      <h2 id="controller-settings-title">Controller settings</h2>
      <p>These preferences stay on this browser. They do not change your save, your rewards or your companions.</p>
      <button type="button" aria-pressed={settings.navigation} aria-describedby="controller-navigation-note" onClick={() => onChange({...settings, navigation: !settings.navigation})}>Controller navigation</button>
      <p id="controller-navigation-note">Arrow keys and a connected controller move the same highlight. Turn this off to keep ordinary tabbing only.</p>
      <button type="button" aria-pressed={settings.hint} onClick={() => onChange({...settings, hint: !settings.hint})}>Control hint</button>
      <button type="button" onClick={onClose}>Close controller settings</button>
    </section>
  </div>;
}

export default function ControllerAccess() {
  const storage = safeLocalStorage();
  const [settings, setSettings] = useState(() => readControllerSettings(storage));
  const [open, setOpen] = useState(false);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const settingsRef = useRef(settings);
  const memory = useRef(createInputMemory());
  settingsRef.current = settings;
  const update = next => {
    const stored = writeControllerSettings(safeLocalStorage(), next);
    setSettings(stored);
  };
  const close = React.useCallback(() => setOpen(false), []);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.navigation) root.dataset.controllerAccess = 'on';
    else delete root.dataset.controllerAccess;
    return () => { delete root.dataset.controllerAccess; };
  }, [settings.navigation]);
  useEffect(() => {
    if (!settings.navigation) return undefined;
    const onPointer = () => setInputMode('pointer');
    const onKey = event => {
      if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) setInputMode('keys');
      if (event.defaultPrevented) return;
      const intent = keyboardIntent(event);
      if (!intent) return;
      if (intent.type === 'back') {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        const active = document.activeElement;
        const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
        const label = active?.closest?.('[aria-label]')?.getAttribute?.('aria-label') || '';
        if (typing && !/review|confirm/i.test(label)) return;
        const cancel = reviewCancel(document);
        if (!cancel) return;
        event.preventDefault();
        event.stopPropagation();
        cancel.click();
        return;
      }
      if (moveFocus(intent.direction)) { event.preventDefault(); event.stopPropagation(); }
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      setInputMode('keys');
    };
  }, [settings.navigation]);
  useEffect(() => {
    if (!settings.navigation) return undefined;
    memory.current = createInputMemory();
    let frame = 0;
    let connected = false;
    let alive = true;
    let hardware = false;
    let primed = false;
    const markConnected = () => { hardware = true; primed = false; memory.current = createInputMemory(); };
    window.addEventListener('gamepadconnected', markConnected);
    const tick = now => {
      if (!alive) return;
      const injected = window.__PRIMALBOUND_TEST_GAMEPAD || null;
      let pad = injected;
      if (!pad && hardware && typeof navigator.getGamepads === 'function') {
        try { pad = pickStandardGamepad(navigator.getGamepads()); } catch { pad = null; }
      }
      const nextConnected = Boolean(pad);
      if (nextConnected !== connected) { connected = nextConnected; setGamepadConnected(nextConnected); }
      if (!pad) primed = false;
      else if (!primed) {
        // The first sample can already be held. Remember it without confirming or closing a menu.
        readGamepad(pad, memory.current, now);
        primed = true;
        if (memory.current.held) memory.current.heldAt = Number.POSITIVE_INFINITY;
      } else if (settingsRef.current.navigation) {
        const intent = readGamepad(pad, memory.current, now);
        if (intent.back || intent.confirm || intent.shoulder || intent.move) setInputMode('keys');
        if (intent.back) runBack(false);
        else if (intent.confirm) activateFocused();
        else if (intent.shoulder) switchTabs(intent.shoulder);
        else if (intent.move) moveFocus(intent.move);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(frame); window.removeEventListener('gamepadconnected', markConnected); };
  }, [settings.navigation]);
  return <>
    <div className={'controller-access' + (gamepadConnected ? ' is-connected' : '')}>
      {settings.hint && <p className="controller-hint" id="controller-hint">{controllerHint(settings, gamepadConnected)}</p>}
      <button type="button" aria-label="Controller settings" aria-describedby={settings.hint ? 'controller-hint' : undefined} onClick={() => setOpen(true)}>Controller settings</button>
    </div>
    {open && createPortal(<SettingsDialog settings={settings} onChange={update} onClose={close}/>, document.body)}
  </>;
}
