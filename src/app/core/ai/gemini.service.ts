import { Injectable, inject } from '@angular/core';
import { DbService } from '../db/db.service';
import {
  ProgressPhoto, BODY_PART_LABELS_AR, DayPlan, Exercise, Muscle, MUSCLE_LABELS_AR,
} from '../models/models';
import { environment } from '../../../environments/environment';

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
type Content = { role: 'user' | 'model'; parts: Part[] };

export interface SuggestedMeals {
  breakfast: string[];
  lunch: string[];
  dinner: string[];
  snacks: string[];
}

export interface ChatMsg { role: 'user' | 'model'; text: string; }

@Injectable({ providedIn: 'root' })
export class GeminiService {
  private db = inject(DbService);

  /** المفتاح: مفتاح المستخدم في الملف الشخصي أولًا (override) ثم المفتاح المدمج. */
  private async resolveKey(): Promise<string> {
    const profile = await this.db.getProfile();
    const key = profile?.apiKey?.trim() || environment.geminiApiKey?.trim();
    if (!key) throw new Error('لا يوجد مفتاح Gemini API. أضف مفتاحًا في صفحة الملف أو في إعدادات التطبيق.');
    return key;
  }

  private async blobToBase64(blob: Blob): Promise<{ data: string; mediaType: string }> {
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return { data: btoa(bin), mediaType: blob.type || 'image/jpeg' };
  }

  /** نداء أساسي لـ Gemini — يرجّع نص الرد. asJson يفعّل وضع JSON المُهيكل. */
  private async callGemini(contents: Content[], opts: { maxTokens?: number; asJson?: boolean } = {}): Promise<string> {
    const key = await this.resolveKey();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${environment.geminiModel}:generateContent`;

    const body: any = {
      contents,
      generationConfig: {
        maxOutputTokens: opts.maxTokens ?? 2048,
        temperature: 0.7,
        // إيقاف وضع "التفكير" — بدونه يستهلك الموديل كل التوكنز ويرجّع رد فارغ
        thinkingConfig: { thinkingBudget: 0 },
      },
    };
    if (opts.asJson) body.generationConfig.responseMimeType = 'application/json';

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      if (res.status === 429) throw new Error('وصلت حد الاستخدام المسموح للذكاء الاصطناعي. استنى دقيقة وحاول تاني.');
      throw new Error(`خطأ من Gemini (${res.status}): ${err.slice(0, 200)}`);
    }
    const json = await res.json();
    const cand = json.candidates?.[0];
    const text = cand?.content?.parts?.map((p: any) => p.text).filter(Boolean).join('') ?? '';
    if (!text) {
      if (cand?.finishReason === 'MAX_TOKENS') throw new Error('الرد طويل جدًا. حاول تاني.');
      throw new Error('رد فارغ من الذكاء الاصطناعي. حاول مرة أخرى.');
    }
    return text;
  }

  /** استخراج أول بلوك JSON (كائن أو مصفوفة) من نص الرد. */
  private parseJson<T>(text: string): T {
    const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) throw new Error('فشل في قراءة رد الذكاء الاصطناعي');
    return JSON.parse(match[0]) as T;
  }

  private textContent(text: string): Content {
    return { role: 'user', parts: [{ text }] };
  }

  // ===== 1) تقييم التقدم من الصور =====
  async evaluateProgress(opts: {
    photos: ProgressPhoto[];
    monthYear: string;
    weight: number;
    homeFoods: string[];
    monthPlans: DayPlan[];
    previousWeight?: number;
  }): Promise<{ percentageGain: number; summary: string; suggestions: string[] }> {
    const profile = await this.db.getProfile();

    const imageParts: Part[] = await Promise.all(
      opts.photos.map(async (p) => {
        const { data, mediaType } = await this.blobToBase64(p.blob);
        return { inline_data: { mime_type: mediaType, data } } as Part;
      })
    );

    const mealsSummary = opts.monthPlans
      .slice(0, 14)
      .map(p => `${p.date}: ف=${p.breakfast.map(m => m.name).join('،')} | غ=${p.lunch.map(m => m.name).join('،')} | ع=${p.dinner.map(m => m.name).join('،')}`)
      .join('\n');

    const promptText = `أنت مدرب كمال أجسام خبير. مراجعة تقدم شهرية لمتدرب.

البيانات:
- الاسم: ${profile?.name ?? ''}
- العمر: ${profile?.age ?? ''}
- الطول: ${profile?.height ?? ''} سم
- الوزن الحالي: ${opts.weight} كجم${opts.previousWeight ? ` (السابق: ${opts.previousWeight} كجم)` : ''}
- الشهر: ${opts.monthYear}
- أكل البيت المتاح: ${opts.homeFoods.join('، ')}

ملخص الوجبات (آخر 14 يوم):
${mealsSummary || 'لا توجد بيانات'}

الصور المرفقة لأجزاء الجسم: ${opts.photos.map(p => BODY_PART_LABELS_AR[p.bodyPart]).join('، ')}

المطلوب: قيّم التقدم من الصور وبيانات الوزن، ثم قدم اقتراحات عملية بناءً على الأكل المصري المتاح في البيت فقط.

أعد الرد JSON فقط بهذا الشكل بالضبط:
{
  "percentageGain": <رقم بين 0 و 20 يمثل نسبة التحسن>,
  "summary": "<ملخص قصير للتقدم بالعربية، 2-3 جمل>",
  "suggestions": ["<اقتراح 1>", "<اقتراح 2>", "<اقتراح 3>", "<اقتراح 4>", "<اقتراح 5>"]
}`;

    const contents: Content[] = [{ role: 'user', parts: [...imageParts, { text: promptText }] }];
    const text = await this.callGemini(contents, { maxTokens: 1500, asJson: true });
    const parsed = this.parseJson<any>(text);
    return {
      percentageGain: Number(parsed.percentageGain) || 0,
      summary: String(parsed.summary || ''),
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : [],
    };
  }

  // ===== 2) اقتراح الوجبات =====
  async suggestMeals(opts: { homeFoods: string[]; muscle?: Muscle | null; weight?: number }): Promise<SuggestedMeals> {
    const muscleAr = opts.muscle ? MUSCLE_LABELS_AR[opts.muscle] : 'يوم راحة';
    const prompt = `أنت خبير تغذية لكمال الأجسام. اقترح خطة وجبات ليوم واحد لمتدرب مصري.

القيود:
- استخدم فقط الأكل المتاح في البيت: ${opts.homeFoods.length ? opts.homeFoods.join('، ') : 'أكل مصري شائع ورخيص'}
- العضلة المستهدفة اليوم: ${muscleAr}
${opts.weight ? `- وزن المتدرب: ${opts.weight} كجم` : ''}
- ركّز على البروتين الكافي لبناء العضل.

أعد الرد JSON فقط بهذا الشكل بالضبط (كل عنصر اسم وجبة قصير بالعربية مع الكمية):
{
  "breakfast": ["...", "..."],
  "lunch": ["...", "..."],
  "dinner": ["...", "..."],
  "snacks": ["...", "..."]
}`;
    const text = await this.callGemini([this.textContent(prompt)], { maxTokens: 1200, asJson: true });
    const p = this.parseJson<any>(text);
    const arr = (v: any) => (Array.isArray(v) ? v.map(String) : []);
    return { breakfast: arr(p.breakfast), lunch: arr(p.lunch), dinner: arr(p.dinner), snacks: arr(p.snacks) };
  }

  // ===== 3) اقتراح التمارين =====
  async suggestExercises(muscle: Muscle, count = 5): Promise<Omit<Exercise, 'id'>[]> {
    const prompt = `أنت مدرب كمال أجسام. اقترح ${count} تمارين فعّالة لعضلة "${MUSCLE_LABELS_AR[muscle]}".

أعد الرد JSON فقط: مصفوفة عناصر بهذا الشكل بالضبط:
[
  { "name": "<اسم التمرين بالعربية>", "sets": <عدد المجموعات رقم>, "reps": "<مدى العدات مثل 8-12>", "notes": "<ملاحظة قصيرة أو نصيحة أداء>" }
]`;
    const text = await this.callGemini([this.textContent(prompt)], { maxTokens: 1000, asJson: true });
    const list = this.parseJson<any[]>(text);
    if (!Array.isArray(list)) return [];
    return list.map(e => {
      const name = String(e.name || '').trim();
      return {
        muscle,
        name,
        sets: Number(e.sets) || 4,
        reps: String(e.reps || '8-12'),
        notes: String(e.notes || ''),
        link: this.youtubeSearchLink(name),
      };
    }).filter(e => e.name);
  }

  /** رابط بحث يوتيوب موثوق لشرح التمرين (لا يُختلق رابط مكسور). */
  private youtubeSearchLink(name: string): string {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' تمرين شرح')}`;
  }

  // ===== 4) تحليل المكملات =====
  async analyzeSupplement(name: string): Promise<{ benefits: string; harms: string }> {
    const prompt = `أنت خبير مكملات غذائية رياضية. حلّل المكمل التالي: "${name}".

أعد الرد JSON فقط بهذا الشكل بالضبط (نص عربي مختصر ومفيد):
{
  "benefits": "<أهم الفوائد في 2-3 جمل>",
  "harms": "<الأضرار أو الآثار الجانبية أو محاذير الاستخدام في 2-3 جمل>"
}`;
    const text = await this.callGemini([this.textContent(prompt)], { maxTokens: 800, asJson: true });
    const p = this.parseJson<any>(text);
    return { benefits: String(p.benefits || ''), harms: String(p.harms || '') };
  }

  // ===== 5) شات المدرب الذكي =====
  async chat(history: ChatMsg[]): Promise<string> {
    const profile = await this.db.getProfile();
    const ctx = profile
      ? `سياق المتدرب — الاسم: ${profile.name}، العمر: ${profile.age}، الوزن: ${profile.weight} كجم، الطول: ${profile.height} سم، أكل البيت المتاح: ${profile.homeFoods.join('، ') || 'غير محدد'}.`
      : 'لا يوجد ملف شخصي بعد.';

    const systemPreamble = `أنت مدرب كمال أجسام وخبير تغذية مصري. ترد بالعربية بأسلوب عملي ومختصر ومحفّز. ${ctx}`;

    const contents: Content[] = [
      { role: 'user', parts: [{ text: systemPreamble }] },
      { role: 'model', parts: [{ text: 'تمام، جاهز أساعدك في التمرين والتغذية. اسأل أي حاجة.' }] },
      ...history.map(m => ({ role: m.role, parts: [{ text: m.text }] } as Content)),
    ];
    return this.callGemini(contents, { maxTokens: 1200 });
  }
}
