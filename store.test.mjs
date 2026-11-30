import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialStock, nextTurn } from './public/store.mjs';

test('clarifies pack size, then confirms only the matched price change', () => {
  const choose = nextTurn(initialStock, {}, 'Parle-G bada wala kitna bacha? Blinkit pe kitne ka hai?');
  assert.equal(choose.kind, 'choose');
  const lookup = nextTurn(choose.stock, choose.context, '800 gram');
  assert.equal(lookup.item.id, 'parle-800');
  assert.equal(lookup.platform, 'Blinkit');
  const change = nextTurn(lookup.stock, lookup.context, '३२ कर दो');
  assert.equal(change.kind, 'confirm');
  assert.equal(change.stock[1].price, 31);
  const saved = nextTurn(change.stock, change.context, 'हाँ');
  assert.equal(saved.stock[1].price, 32);
  assert.equal(saved.stock[0].price, 18);
});

test('corrects a quantity, saves it once, and recalculates the reorder list', () => {
  const draft = nextTurn(initialStock, {}, 'Fortune one-litre 16 bottle add karo');
  assert.equal(draft.pending.amount, 16);
  const fixed = nextTurn(draft.stock, draft.context, 'Nahi, chhe, solah nahi');
  assert.equal(fixed.pending.amount, 6);
  const saved = nextTurn(fixed.stock, fixed.context, 'haan');
  assert.equal(saved.stock[2].count, 8);
  const repeated = nextTurn(saved.stock, saved.context, 'haan');
  assert.equal(repeated.stock[2].count, 8);
  const reorder = nextTurn(repeated.stock, repeated.context, 'Kal kya mangwana hai?');
  assert.deepEqual(reorder.items, []);
});

test('accepts code-switched Kannada and cancellation', () => {
  const draft = nextTurn(initialStock, {}, 'Fortune one-litre ಆರು bottle add maadi');
  assert.equal(draft.pending.amount, 6);
  const cancelled = nextTurn(draft.stock, draft.context, 'ರದ್ದು');
  assert.equal(cancelled.stock[2].count, 2);
  assert.equal(nextTurn(cancelled.stock, cancelled.context, 'ಹೌದು').kind, 'noPending');
});

test('asks only for the missing quantity before confirmation', () => {
  const draft = nextTurn(initialStock, {}, 'Fortune one-litre add karo');
  assert.equal(draft.kind, 'quantity');
  assert.equal(nextTurn(draft.stock, draft.context, 'yes').kind, 'noPending');
  assert.equal(nextTurn(draft.stock, draft.context, '೬').pending.amount, 6);
});
