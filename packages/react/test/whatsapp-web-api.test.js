import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WhatsAppWebApiProvider } from '../src/providers/whatsapp-web-api.ts'

function verifyAgainst(t, { ok = true, body }) {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok,
    json: async () => body,
  }))

  return new WhatsAppWebApiProvider({
    apiUrl: 'http://localhost:3000',
  }).verifyCode({ phone: '15550000000', code: '123456', expectedCode: '' })
}

test('accepts a code the server reports as verified', async (t) => {
  const result = await verifyAgainst(t, {
    body: { success: true, phone: '15550000000', verified: true },
  })

  assert.deepEqual(result, { verified: true })
})

test('rejects an error body sent with a success status', async (t) => {
  await assert.rejects(
    verifyAgainst(t, {
      body: { error: 'Invalid code. 2 attempts remaining.' },
    }),
    { message: 'Invalid code. 2 attempts remaining.' }
  )
})

for (const body of [null, {}, { verified: false }, { verified: 'true' }]) {
  test(`rejects a success response with body ${JSON.stringify(body)}`, async (t) => {
    await assert.rejects(verifyAgainst(t, { body }), {
      message: 'Invalid verification code',
    })
  })
}

test('rejects an error status even if the body says verified', async (t) => {
  await assert.rejects(
    verifyAgainst(t, { ok: false, body: { verified: true } }),
    { message: 'Invalid verification code' }
  )
})
