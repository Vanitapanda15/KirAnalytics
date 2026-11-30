export const initialStock = [
  { id: 'parle-250', name: 'Parle-G', size: '250 g', count: 20, cost: 15, price: 18, threshold: 5 },
  { id: 'parle-800', name: 'Parle-G', size: '800 g', count: 12, cost: 32, price: 31, threshold: 5, market: { platform: 'Blinkit', price: 30 } },
  { id: 'fortune-1l', name: 'Fortune Oil', size: '1 L', count: 2, cost: 185, price: 193, threshold: 5, market: { platform: 'BigBasket', price: 196 } },
];

const aliases = { chhe: 6, che: 6, aaru: 6, aru: 6, six: 6, 'छह': 6, 'छः': 6, 'ಆರು': 6, solah: 16, sixteen: 16, 'सोलह': 16, 'ಹದಿನಾರು': 16, 'बत्तीस': 32, battis: 32, 'ಮೂವತ್ತೆರಡು': 32 };
function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[०-९೦-೯]/gu, digit => String(digit.codePointAt(0) % 16 - 6)).replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').trim();
}
function readNumbers(text) {
  return text.split(/\s+/).flatMap(word => /^\d{1,6}$/.test(word) ? [Number(word)] : Object.hasOwn(aliases, word) ? [aliases[word]] : []);
}
function productFrom(text) {
  if (/fortune|फॉर्च्यून|फॉर्चून|ಫಾರ್ಚೂನ್/u.test(text)) return 'fortune-1l';
  if (!/parle|पारले|पार्ले|ಪಾರ್ಲೆ/u.test(text)) return null;
  if (/\b800\b/.test(text)) return 'parle-800';
  if (/\b250\b/.test(text)) return 'parle-250';
  return 'choose-parle';
}
export function nextTurn(stock, context, raw) {
  const text = normalize(raw);
  const act = (kind, data = {}) => ({ stock, context, kind, ...data });
  if (!text) return act('retry');
  if (/^(cancel|रद्द|रुक जाओ|रद्द करो|ರದ್ದು|cancel karo)$/.test(text)) return act('cancelled', { context: {} });
  if (/^(haan|han|ha|yes|confirm|हां|हाँ|हा|हां कर दो|हाँ कर दो|ಹೌದು|ಸರಿ)$/.test(text)) {
    if (!context.pending || context.pending.amount == null) return act('noPending');
    const { id, field, amount } = context.pending;
    const updated = stock.map(item => item.id === id ? { ...item, [field]: field === 'count' ? item.count + amount : amount } : item);
    return act('saved', { stock: updated, context: { id }, item: updated.find(item => item.id === id), field });
  }
  if (/kal kya|reorder|restock|low stock|मंगवाना|मंगाना|ತರಿಸ|ಆರ್ಡರ್/u.test(text)) {
    return act('reorder', { context: {}, items: stock.filter(item => item.count < item.threshold) });
  }
  if (context.choosing && /^(250|800)(\s+(g|grams?|ग्राम|ಗ್ರಾಂ))?$/u.test(text)) {
    const id = text.startsWith('250') ? 'parle-250' : 'parle-800';
    return act('lookup', { context: { id }, item: stock.find(item => item.id === id), platform: context.platform });
  }
  const explicit = productFrom(text);
  const platform = /blinkit|ब्लिंकिट|ಬ್ಲಿಂಕಿಟ್/u.test(text) ? 'Blinkit' : /big\s*basket|बिग\s*बास्केट/u.test(text) ? 'BigBasket' : undefined;
  if (explicit === 'choose-parle') return act('choose', { context: { choosing: true, platform } });
  const id = explicit ?? context.id;
  const item = stock.find(entry => entry.id === id);
  const numbers = readNumbers(text.replace(/\b(?:250|800)\s*(?:g|grams?)\b/giu, '').replace(/\b1\s*(?:l|litre|liter)\b/giu, '').replace(/\b(?:250|800)\b(?=\s*(?:ग्राम|ಗ್ರಾಂ))/gu, ''));
  if (item && /add|maadi|जोड़|डाल|ऐड|ಮಾಡಿ|ಸೇರಿಸ/u.test(text)) {
    const amount = numbers[0];
    const pending = { id, field: 'count', amount: amount > 0 ? amount : undefined };
    return act(pending.amount ? 'confirm' : 'quantity', { context: { id, pending }, item, pending });
  }
  if (item && /kar do|set|change|कर दो|करदो|ಮಾಡು|price to/u.test(text) && numbers[0] > 0) {
    const pending = { id, field: 'price', amount: numbers[0] };
    return act('confirm', { context: { id, pending }, item, pending });
  }
  if (context.pending && numbers.length) {
    const amount = numbers[0];
    if (amount > 0) {
      const pending = { ...context.pending, amount };
      return act('confirm', { context: { id: pending.id, pending }, item: stock.find(entry => entry.id === pending.id), pending });
    }
  }
  if (explicit && item) return act('lookup', { context: { id }, item, platform });
  return act('retry');
}
