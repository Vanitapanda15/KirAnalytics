import { initialStock, nextTurn } from './store.mjs';

const byId = id => document.getElementById(id);
const stockKey = 'kiranalytics-stock-v1';
let stock = initialStock;
try {
  const saved = JSON.parse(localStorage.getItem(stockKey));
  if (Array.isArray(saved) && saved.length === initialStock.length) stock = saved;
} catch { /* The seeded shelf is available if storage is disabled. */ }
let context = {};
let active = false;
let talking = false;
let timer;
let utterance;
let listening = false;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = Recognition ? new Recognition() : null;
const mic = byId('mic');
const language = byId('language');
const status = byId('status');

function render() {
  byId('inventory').replaceChildren(...stock.map(item => {
    const card = document.createElement('article');
    card.className = 'item';
    const title = document.createElement('h3');
    title.textContent = item.name + ' · ' + item.size;
    const count = document.createElement('p');
    count.textContent = item.count + ' in stock' + (item.count < item.threshold ? ' · Low stock' : '');
    if (item.count < item.threshold) count.className = 'low';
    const price = document.createElement('p');
    price.textContent = 'Shelf ₹' + item.price + ' · Cost ₹' + item.cost;
    card.append(title, count, price);
    if (item.market) {
      const market = document.createElement('p');
      market.className = 'small';
      market.textContent = item.market.platform + ' ₹' + item.market.price + ' · Demo price';
      card.append(market);
    }
    return card;
  }));
}
function replyFor(result) {
  const { kind, item, field, pending, items, platform } = result;
  const choose = (hi, kn, en) => language.value === 'kn-IN' ? kn : language.value === 'hi-IN' ? hi : en;
  if (kind === 'retry') return choose('फिर से बोलिए। जैसे, पारले जी कितना बचा है?', 'ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ. ಉದಾಹರಣೆಗೆ, ಪಾರ್ಲೆ ಜಿ ಎಷ್ಟು ಉಳಿದಿದೆ?', 'Please say that again. Try asking how much Parle-G is in stock.');
  if (kind === 'choose') return choose('पारले जी 250 ग्राम या 800 ग्राम?', 'ಪಾರ್ಲೆ ಜಿ 250 ಗ್ರಾಂ ಅಥವಾ 800 ಗ್ರಾಂ?', 'Parle-G 250 grams or 800 grams?');
  if (kind === 'cancelled') return choose('ठीक है, बदलाव रद्द कर दिया।', 'ಸರಿ, ಬದಲಾವಣೆ ರದ್ದುಪಡಿಸಲಾಗಿದೆ.', 'Change cancelled.');
  if (kind === 'noPending') return choose('पुष्टि के लिए कोई बदलाव नहीं है।', 'ದೃಢೀಕರಿಸಲು ಯಾವುದೇ ಬದಲಾವಣೆ ಇಲ್ಲ.', 'There is no change waiting for confirmation.');
  if (kind === 'reorder') {
    const list = items.map(entry => entry.name + ' ' + entry.size + ' (' + entry.count + ')').join(', ');
    return list ? choose('इनका स्टॉक कम है। ' + list, 'ಇವುಗಳ ಸ್ಟಾಕ್ ಕಡಿಮೆ. ' + list, 'Low stock. ' + list) :
      choose('अभी किसी चीज़ का स्टॉक कम नहीं है।', 'ಈಗ ಯಾವುದೇ ವಸ್ತುವಿನ ಸ್ಟಾಕ್ ಕಡಿಮೆಯಾಗಿಲ್ಲ.', 'Nothing is below its reorder level.');
  }
  if (kind === 'quantity') return choose('कितनी बोतलें जोड़नी हैं?', 'ಎಷ್ಟು ಬಾಟಲಿಗಳನ್ನು ಸೇರಿಸಬೇಕು?', 'How many units should I add?');
  const name = item.name + ' ' + item.size;
  if (kind === 'confirm') {
    if (pending.field === 'count') {
      const total = item.count + pending.amount;
      return choose(name + ' के ' + pending.amount + ' जोड़ूँ? कुल ' + total + ' हो जाएंगे।', name + ' ಗೆ ' + pending.amount + ' ಸೇರಿಸಲೇ? ಒಟ್ಟು ' + total + ' ಆಗುತ್ತದೆ.', 'Add ' + pending.amount + ' to ' + name + '? The total will be ' + total + '.');
    }
    return choose(name + ' का दाम ₹' + item.price + ' से ₹' + pending.amount + ' कर दूँ?', name + ' ಬೆಲೆಯನ್ನು ₹' + item.price + ' ರಿಂದ ₹' + pending.amount + ' ಗೆ ಬದಲಾಯಿಸಲೇ?', 'Change ' + name + ' from ₹' + item.price + ' to ₹' + pending.amount + '?');
  }
  if (kind === 'saved') {
    const value = field === 'count' ? String(item.count) : '₹' + item.price;
    return choose(name + ' का नया रिकॉर्ड ' + value + ' है। बदलाव सेव हो गया।', name + ' ಈಗ ' + value + '. ಬದಲಾವಣೆ ಉಳಿಸಲಾಗಿದೆ.', name + ' is now ' + value + '. Change saved.');
  }
  let quote = '';
  if (platform && item.market?.platform === platform) {
    quote = ' ' + choose(platform + ' का डेमो भाव ₹', platform + ' ಡೆಮೊ ಬೆಲೆ ₹', platform + ' demo price ₹') + item.market.price + '.';
  } else if (platform) {
    quote = ' ' + choose(platform + ' का भाव उपलब्ध नहीं है।', platform + ' ಬೆಲೆ ಲಭ್ಯವಿಲ್ಲ.', platform + ' price is unavailable.');
  }
  const gap = item.cost - item.price;
  const margin = gap > 0 ? ' ' + choose('हर यूनिट पर ₹' + gap + ' खरीद लागत से कम मिल रहा है।', 'ಪ್ರತಿ ಯೂನಿಟ್‌ಗೆ ಖರೀದಿ ಬೆಲೆಗಿಂತ ₹' + gap + ' ಕಡಿಮೆ ಸಿಗುತ್ತಿದೆ.', 'Your shelf price is ₹' + gap + ' below cost per unit.') : '';
  return choose(name + ' के ' + item.count + ' बचे हैं। आपका भाव ₹' + item.price + '। खरीद ₹' + item.cost + '।',
    name + ' ಉಳಿದಿರುವುದು ' + item.count + '. ನಿಮ್ಮ ಬೆಲೆ ₹' + item.price + '. ಖರೀದಿ ಬೆಲೆ ₹' + item.cost + '.',
    name + ' has ' + item.count + ' in stock. Shelf ₹' + item.price + '. Cost ₹' + item.cost + '.') + quote + margin;
}
function schedule() {
  clearTimeout(timer);
  if (active && !talking) timer = setTimeout(startListening, 250);
}
function startListening() {
  if (!active || talking || listening || !recognition) return;
  recognition.lang = language.value;
  status.textContent = 'Opening microphone…';
  try {
    recognition.start();
    listening = true;
  } catch {
    stopVoice('Could not start the microphone. Try again.');
  }
}
function stopVoice(message) {
  active = false;
  talking = false;
  clearTimeout(timer);
  if (listening) recognition?.abort();
  if (utterance) window.speechSynthesis?.cancel();
  utterance = undefined;
  mic.textContent = 'Start voice session';
  status.textContent = message;
}
function speak(text) {
  if (!active || !('speechSynthesis' in window)) return;
  if (talking) window.speechSynthesis.cancel();
  talking = true;
  if (listening) recognition.abort();
  status.textContent = 'Speaking…';
  const reply = new SpeechSynthesisUtterance(text);
  utterance = reply;
  reply.lang = language.value;
  reply.onend = reply.onerror = () => {
    if (utterance !== reply) return;
    talking = false;
    utterance = undefined;
    schedule();
  };
  window.speechSynthesis.speak(reply);
}
function handle(command) {
  const result = nextTurn(stock, context, command);
  stock = result.stock;
  context = result.context;
  if (result.kind === 'saved') {
    try { localStorage.setItem(stockKey, JSON.stringify(stock)); }
    catch { status.textContent = 'Browser storage is unavailable. Changes last for this tab.'; }
    render();
  }
  byId('heard').textContent = command;
  const reply = replyFor(result);
  byId('reply').textContent = reply;
  speak(reply);
}

if (recognition) {
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.onstart = () => { status.textContent = 'Listening…'; };
  recognition.onresult = event => { if (active && !talking) handle(event.results[0][0].transcript); };
  recognition.onend = () => { listening = false; schedule(); };
  recognition.onerror = event => {
    if (event.error === 'aborted') return;
    if (event.error === 'no-speech') {
      stopVoice('Nothing heard. Start a new session when you’re ready.');
      return;
    }
    stopVoice('Voice is unavailable (' + event.error + '). Try again or use the command box.');
  };
} else {
  mic.disabled = true;
  status.textContent = 'This browser has no speech recognition. Use the command box.';
}
mic.addEventListener('click', () => {
  if (active) { stopVoice('Voice session ended.'); return; }
  active = true;
  mic.textContent = 'End voice session';
  startListening();
});
byId('command').addEventListener('submit', event => {
  event.preventDefault();
  const input = byId('input');
  handle(input.value.trim());
  input.value = '';
});
document.querySelectorAll('[data-command]').forEach(button => {
  button.addEventListener('click', () => handle(button.dataset.command));
});
render();
