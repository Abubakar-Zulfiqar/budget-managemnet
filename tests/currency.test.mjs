import test from 'node:test'
import assert from 'node:assert/strict'
import { CURRENCIES, formatMoney, getUserCurrency } from '../lib/currency.js'

const format = (amount, currency) => formatMoney(amount, currency).replace(/\u00a0/g, ' ')

test('amounts are written the way each currency is', () => {
  assert.equal(format(5493, 'PKR'), 'Rs 5,493')
  assert.equal(format(5493.6, 'PKR'), 'Rs 5,494')
  assert.equal(format(-3200, 'PKR'), '-Rs 3,200')
  assert.equal(format(5493, 'USD'), '$5,493')
  assert.equal(format(5.5, 'USD'), '$5.50')
  assert.equal(format(185000, 'INR'), '₹1,85,000')
  assert.equal(format(1200, 'AED'), 'AED 1,200')
  assert.equal(format(1200.4, 'JPY'), '¥1,200')
})

test('amounts that arrive as text, and tiny negatives, are safe', () => {
  assert.equal(format('20000.00', 'EUR'), '€20,000')
  assert.equal(format(-0.001, 'USD'), '$0')
})

test('every currency in the list can be formatted, and none is listed twice', () => {
  for (const { code } of CURRENCIES) assert.match(format(1234.5, code), /1,23[45]/)
  assert.equal(new Set(CURRENCIES.map(currency => currency.code)).size, CURRENCIES.length)
})

test('accounts without a valid currency use rupees', () => {
  assert.equal(getUserCurrency(null), 'PKR')
  assert.equal(getUserCurrency({ user_metadata: {} }), 'PKR')
  assert.equal(getUserCurrency({ user_metadata: { currency: 'nonsense' } }), 'PKR')
  assert.equal(getUserCurrency({ user_metadata: { currency: 'toString' } }), 'PKR')
  assert.equal(getUserCurrency({ user_metadata: { currency: 'USD' } }), 'USD')
})
