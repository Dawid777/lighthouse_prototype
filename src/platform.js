// Which prototype is running: the iOS app (/ios/, <html data-platform="ios">) or the web app and consoles. The shared screens
// read IOS for the few places the iPhone differs (Continue with Apple, Face ID after sign-up, "Activity" for Transactions).
export const IOS = typeof document !== 'undefined' && document.documentElement.dataset.platform === 'ios';

// Step-up before a high-risk action (ADR-0002, IAM-3): on iOS the app asks for Face ID (BiometricPrompt) before a transfer or a
// payment runs; the web prototype has no step-up yet and goes straight on. IosApp registers the handler.
let handler = null;
export function setStepUp(fn) { handler = fn; }
export function stepUp() { return handler ? handler() : Promise.resolve(true); }
