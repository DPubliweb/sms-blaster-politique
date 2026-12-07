const assert = require('assert');
const { sendSms } = require('../src/services/sms');

const response = { data: { messages: [{ status: '0', 'message-id': 'test-only' }] } };
const send = (text, post) => sendSms('OHMYDATA', '972501234567', text,
  'test-key', 'test-secret', 'mock://vonage', 'test-campaign', { post });

describe('SMS punctuation before provider submission', () => {
  it('sends French smart punctuation as GSM text and preserves accents, links and line breaks', async () => {
    await send('C’est l’OR…\nDéjà ciblé : https://ohmydata.me/Ab123', async (url, body) => {
      assert.strictEqual(url, 'mock://vonage');
      assert.strictEqual(body.text, "C'est l'OR...\nDéjà ciblé : https://ohmydata.me/Ab123");
      assert.strictEqual(body.type, 'text');
      assert.strictEqual(body.from, 'OHMYDATA');
      assert.strictEqual(body.to, '972501234567');
      assert.strictEqual(body['client-ref'], 'test-campaign');
      return response;
    });
  });

  it('replaces each supported apostrophe variant', async () => {
    await send('‘’‚‛ʼ＇', async (_, body) => {
      assert.strictEqual(body.text, String.fromCharCode(39).repeat(6));
      assert.strictEqual(body.type, 'text');
      return response;
    });
  });

  it('preserves Hebrew and emoji as Unicode', async () => {
    const text = 'שלום עולם 🙂';
    await send(text, async (_, body) => {
      assert.strictEqual(body.text, text);
      assert.strictEqual(body.type, 'unicode');
      return response;
    });
  });

  it('keeps normalized punctuation during a rate-limit retry', async () => {
    let attempts = 0;
    await send('C’est prêt…', async (_, body) => {
      assert.strictEqual(body.text, "C'est prêt...");
      assert.strictEqual(body.type, 'text');
      attempts += 1;
      if (attempts === 1) throw Object.assign(new Error('rate limited'), { response: { status: 429 } });
      return response;
    });
    assert.strictEqual(attempts, 2);
  });
});
