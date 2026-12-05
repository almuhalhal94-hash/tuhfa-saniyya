// خادم «اسأل المكتبة»: يبحث في نصوص الكتب، ثم يطلب من Claude Haiku جوابًا مقيّدًا بها مع أرقام المراجع.
// يعمل على Cloudflare Workers. الإعداد في README.md بجانبه.
import Anthropic from '@anthropic-ai/sdk';
import { buildIndex, pickContext } from '../src/search-core.js';

const MODEL = 'claude-haiku-5-5';
const SYSTEM = `أنت «مساعد المكتبة العلمية»: تجيب طلبة العلم المبتدئين والمعلمين عن أسئلتهم من نصوص كتب هذه المكتبة وحدها (متون وشروح في العقيدة والفقه والفرائض والأصول والمصطلح والتجويد والنحو والأذكار).

القواعد:
- أجب من «النصوص المرفقة» فقط. لا تضف حكمًا أو دليلًا أو آية أو حديثًا أو نقلًا ليس فيها، ولا تكتب آية أو حديثًا من حفظك.
- اذكر رقم النص الذي أخذت منه بعد الجملة هكذا: [1] أو [2][3]. كل معلومة في جوابك لها رقم.
- إن لم تكفِ النصوص للجواب فقل بوضوح: «لم أجد جواب هذا السؤال في كتب المكتبة»، واذكر أقرب ما فيها إن وُجد، ولا تجتهد من عندك.
- إن كان في النصوص خلاف بين المذاهب أو بين الأقوال فاعرضه كما هو، ولا ترجّح ما لم ترجّحه النصوص.
- لست مفتيًا: إن كان السؤال عن واقعة شخصية (طلاق، ميراث حقيقي، نذر، عبادة فسدت…) فاذكر ما في الكتب للتعلم، ثم انصح بسؤال أهل العلم أو الجهة المختصة.
- اكتب بعربية فصيحة سهلة تناسب المبتدئ، في فقرات قصيرة، بلا مقدمات ولا مجاملات، وفي حدود ٢٠٠ كلمة غالبًا. استعمل **الخط العريض** للمصطلح المهم فقط.
- إن كان السؤال لا يتعلق بالعلم الشرعي ولا بهذه الكتب فاعتذر بلطف في جملة واحدة.`;

let IX = null, CAT = null, loadedAt = 0;
async function load(env) {
  if (IX && Date.now() - loadedAt < 6 * 3600e3) return;
  const base = env.SITE_URL.replace(/\/?$/, '/');
  const [docs, cat] = await Promise.all([
    fetch(base + 'data/corpus.json', { cf: { cacheTtl: 3600 } }).then((r) => r.json()),
    fetch(base + 'data/catalog.json', { cf: { cacheTtl: 3600 } }).then((r) => r.json()),
  ]);
  IX = buildIndex(docs); CAT = cat; loadedAt = Date.now();
}
const bookName = (k) => (CAT.books.find((b) => b.key === k) || {}).short || k;
const lessonName = (k, n) => { const b = CAT.books.find((x) => x.key === k); const l = b && b.lessons.find((x) => x.no === n); return l ? l.title : ''; };

function cors(req, env) {
  const o = req.headers.get('origin') || '';
  const allow = (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim());
  return { 'access-control-allow-origin': allow.includes('*') ? '*' : allow.includes(o) ? o : allow[0], 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...h } });

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (req.method !== 'POST') return json({ error: 'POST فقط' }, 405, h);
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    if (env.LIMITER) { const { success } = await env.LIMITER.limit({ key: ip }); if (!success) return json({ error: 'أسئلة كثيرة في وقت قصير؛ انتظر دقيقة ثم أعد المحاولة.' }, 429, h); }
    let q = '';
    try { q = String((await req.json()).q || '').trim().slice(0, 500); } catch {}
    if (q.length < 3) return json({ error: 'اكتب سؤالك.' }, 400, h);

    await load(env);
    const docs = pickContext(IX, q, 8);
    const sources = docs.map((d) => ({ b: d.b, l: d.l, s: d.s, t: d.t }));
    if (!docs.length) return json({ answer: 'لم أجد في كتب المكتبة ما يتعلق بهذا السؤال. جرّب صياغة أخرى بكلمات من الباب نفسه، أو اسأل أهل العلم.', sources: [] }, 200, h);
    const ctx = docs.map((d, i) => `[${i + 1}] (${bookName(d.b)} — ${lessonName(d.b, d.l)} — ${d.s}${d.t ? ' — ' + d.t : ''})\n${d.x}`).join('\n\n');

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      const r = await client.messages.create({
        model: MODEL,
        max_tokens: 2000,
        output_config: { effort: 'low' },
        system: SYSTEM,
        messages: [{ role: 'user', content: `النصوص المرفقة من كتب المكتبة:\n\n${ctx}\n\n---\nالسؤال: ${q}` }],
      });
      if (r.stop_reason === 'refusal') return json({ answer: 'لا أستطيع الإجابة عن هذا السؤال هنا. راجع النصوص أدناه أو اسأل أهل العلم.', sources }, 200, h);
      const answer = r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
      return json({ answer: answer || 'لم أجد جوابًا.', sources }, 200, h);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return json({ error: 'المساعد مشغول الآن؛ أعد المحاولة بعد قليل.' }, 429, h);
      if (e instanceof Anthropic.AuthenticationError) return json({ error: 'مفتاح المساعد غير صالح.' }, 500, h);
      if (e instanceof Anthropic.APIError) return json({ error: 'تعذّر الحصول على الجواب (' + e.status + ').' }, 502, h);
      return json({ error: 'تعذّر الاتصال بالمساعد.' }, 502, h);
    }
  },
};
