import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutPrice, subscriptionExpiry, STORE_PRODUCTS } from '../server/services/payments.js';
import { isAdminEmail, ADMIN_EMAILS } from '../server/services/adminEmails.js';
test('preços do servidor', () => {
  assert.equal(checkoutPrice({kind:'subscription',plan:'monthly'}), 19.9);
  assert.equal(checkoutPrice({kind:'rental',tier:'24h'}), 2.9);
  assert.equal(checkoutPrice({kind:'rental',tier:'24h',albumId:1}), 9.9);
  assert.equal(checkoutPrice({kind:'store',productId:1}), STORE_PRODUCTS[1].price);
  assert.equal(checkoutPrice({kind:'store',productId:999}), null);
});
test('validade assinatura clamp', () => {
  assert.equal(subscriptionExpiry('monthly', new Date(2027,0,31)).getMonth(), 1);
});
test('e-mails admin', () => {
  assert.equal(ADMIN_EMAILS.size, 4);
  assert.ok(isAdminEmail('Emerson.Mattos073@gmail.com'));
  assert.ok(!isAdminEmail('outro@gmail.com'));
});
