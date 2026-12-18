// Keyboard and pointer shortcuts: 1-5 play that card, Space braces, Enter confirms a screen,
// ? opens the rules. One listener, no state: every key is a callback into the page.

const NUMBER_CODES = /^Digit([1-5])$/;

export function createInput({ onNumber, onBrace, onConfirm, onRules }) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const number = NUMBER_CODES.exec(event.code);
    if (number) {
      onNumber(Number(number[1]) - 1);
      event.preventDefault();
    } else if (event.code === 'Space') {
      onBrace();
      event.preventDefault();
    } else if (event.code === 'Enter') {
      onConfirm();
    } else if (event.key === '?') {
      onRules();
    }
  });
}
