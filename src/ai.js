/* One question to the AI service, for the coach and for the suggestions. Without a schema the answer is text; with one it is data in that shape.
   The model may think before it answers, and its thinking counts in the limit of the answer, so the limit leaves room for it. */
import { cfg } from './config.js';
import { Oops, limit } from './http.js';

const ROOM = 6000;
export async function ask(system, content, { schema, effort = 'low' } = {}) {
  const signal = AbortSignal.timeout(schema ? 60000 : 40000); let text;
  if (cfg.ai.claude) {
    const r = await fetch(`${cfg.ai.claudeUrl}/v1/messages`, { method: 'POST', signal, headers: { 'x-api-key': cfg.ai.claude, 'anthropic-version': '2026-10-21', 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.ai.model || 'claude-haiku-5-5', max_tokens: ROOM, system, messages: [{ role: 'user', content }], output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) } }) });
    const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`claude ${r.status} ${x.error?.message || ''}`);
    if (x.stop_reason && x.stop_reason !== 'end_turn') throw new Error(`claude stopped early: ${x.stop_reason}`);
    text = (x.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  } else {
    const r = await fetch(`${cfg.ai.openaiUrl}/v1/chat/completions`, { method: 'POST', signal, headers: { Authorization: `Bearer ${cfg.ai.openai}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.ai.model, max_completion_tokens: ROOM, messages: [{ role: 'system', content: system }, { role: 'user', content }], ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'suggestions', strict: true, schema } } } : {}) }) });
    const x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`openai ${r.status} ${x.error?.message || ''}`); text = x.choices?.[0]?.message?.content || '';
  }
  text = text.trim(); if (!text) throw new Error('empty answer'); if (!schema) return text;
  try { return JSON.parse(text); } catch { throw new Error('the answer is not in the shape we asked for'); }      /* the log must not quote it: it is about a person */
}
/* How much one person, all the trials together and everybody may ask in a day */
export function allow(me) {
  limit(`coach ${me.user}`, me.sandbox ? 6 : cfg.ai.perPerson, 1440);
  if ((me.sandbox && !limit('coach trials', Math.ceil(cfg.ai.total / 5), 1440, true)) || !limit('coach everyone', cfg.ai.total, 1440, true)) throw new Oops(429, 'Το AI απάντησε σε πολλές ερωτήσεις σήμερα. Δοκίμασε ξανά αύριο.', 'The AI has answered many questions today. Try again tomorrow.', 'slow');
}
