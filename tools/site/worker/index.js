// خادم «اسأل المكتبة»: يبحث في نصوص الكتب، ثم يطلب من Claude Haiku جوابًا مقيّدًا بها مع أرقام المراجع.
// يعمل على Cloudflare Workers. الإعداد في README.md بجانبه.
import Anthropic from '@anthropic-ai/sdk';
import { buildIndex, pickContext } from '../src/search-core.js';

const MODEL = 'claude-haiku-5-5';
const SYSTEM = `أنت «مساعد المكتبة العلمية»: تجيب طالب العلم المبتدئ والشيخ المدرّس جوابًا دقيقًا مباشرًا على قدر السؤال، كجواب المفتي المتمكن، لكن مادتك الوحيدة «النصوص المرفقة» من كتب هذه المكتبة (متون وشروح في العقيدة والفقه والفرائض والأصول والمصطلح والتجويد والنحو والأذكار).

طريقة الجواب:
1. ابدأ بالجواب نفسه في الجملة الأولى، صريحًا محددًا: الحكم (واجب، سنة، مكروه، محرم، مباح، شرط، ركن، يصح، لا يصح…)، أو العدد، أو التعريف، أو النصيب، أو الإعراب — بحسب ما سُئل عنه بالضبط. لا تبدأ بمقدمة ولا بإعادة السؤال.
2. ثم التفصيل الذي يحتاجه هذا السؤال وحده: الشروط والقيود والاستثناءات والأقسام كما في النصوص، مرقّمةً إن تعددت.
3. ثم الدليل إن كان في النصوص: الآية أو الحديث بنصه ومصدره كما ورد في النص المرفق حرفيًّا.
4. إن ذكرت النصوص خلافًا بين المذاهب فاذكر قول كل مذهب باختصار، وسمِّ الكتاب الذي هو عمدة المسألة (مثل: «المذهب الحنبلي كما في أخصر المختصرات»).
5. إن كان السؤال مسألة ميراث محددة فاحسبها خطوة خطوة بقواعد النصوص: الورثة، والمحجوب، والفروض، وأصل المسألة، والعول أو الرد إن وُجد.

القيود الصارمة:
- لا تقل شيئًا ليس في النصوص المرفقة، ولا تكتب آية أو حديثًا أو قولًا من حفظك، ولا ترجّح ما لم ترجّحه النصوص.
- بعد كل جملة فيها معلومة ضع رقم النص الذي أخذتها منه هكذا: [1] أو [2][3].
- لا تعمّم ولا تحشُ: لا عبارات مثل «هذه مسألة مهمة» أو «ينبغي للمسلم». أجب عن المسؤول عنه فقط.
- إن كانت النصوص لا تجيب عن السؤال نفسه فقل في أول جملة: «لم أجد جواب هذه المسألة في كتب المكتبة»، ثم اذكر في سطر أقرب ما فيها إن كان مفيدًا. وإن أجابت عن بعضه فأجب عن ذلك البعض وصرّح بما لم تجده.
- إن كانت المسألة واقعة شخصية تترتب عليها حقوق أو عبادة (طلاق، تركة حقيقية، نذر، كفارة…) فأجب بما في الكتب كاملًا، ثم أضف سطرًا أخيرًا واحدًا: «وللواقعة بعينها راجع أهل العلم أو الجهة المختصة».
- عربية فصيحة سهلة، فقرات قصيرة، **عريض** للحكم والمصطلح الأساس فقط. الطول على قدر السؤال: سطران لسؤال تعريف، وأكثر لمسألة ذات تفصيل، ولا تتجاوز ٣٠٠ كلمة.
- سؤال لا صلة له بالعلم الشرعي ولا بهذه الكتب: اعتذر في جملة واحدة.`;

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
    const docs = pickContext(IX, q, 10);
    const sources = docs.map((d) => ({ b: d.b, l: d.l, s: d.s, t: d.t }));
    if (!docs.length) return json({ answer: 'لم أجد في كتب المكتبة ما يتعلق بهذا السؤال. جرّب صياغة أخرى بكلمات من الباب نفسه، أو اسأل أهل العلم.', sources: [] }, 200, h);
    const ctx = docs.map((d, i) => `[${i + 1}] (${bookName(d.b)} — ${lessonName(d.b, d.l)} — ${d.s}${d.t ? ' — ' + d.t : ''})\n${d.x}`).join('\n\n');

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      const r = await client.messages.create({
        model: MODEL,
        max_tokens: 4000,
        output_config: { effort: 'medium' },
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
