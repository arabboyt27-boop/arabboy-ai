
// ARABBOY AI — 7–10-sinflar uchun avtomatik tarix darslari

let cachedModel = null;

async function getGeminiModel(apiKey) {
  if (cachedModel) return cachedModel;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
  );

  if (!response.ok) {
    throw new Error("Gemini modellari ro‘yxatini olishda xatolik.");
  }

  const data = await response.json();
  const models = (data.models || []).filter(model =>
    (model.supportedGenerationMethods || []).includes("generateContent")
  );

  const preferred =
    models.find(model => model.name === "models/gemini-flash-latest") ||
    models.find(model => /flash/i.test(model.name)) ||
    models[0];

  if (!preferred) {
    throw new Error("Gemini API uchun mos model topilmadi.");
  }

  cachedModel = preferred.name.replace(/^models\//, "");
  return cachedModel;
}

function cleanJson(text) {
  let result = String(text || "").trim();
  result = result.replace(/^```json\s*/i, "");
  result = result.replace(/^```\s*/i, "");
  result = result.replace(/\s*```$/i, "");

  const first = result.indexOf("{");
  const last = result.lastIndexOf("}");

  if (first === -1 || last === -1) {
    throw new Error("Gemini javobida JSON topilmadi.");
  }

  return JSON.parse(result.slice(first, last + 1));
}

function validateLesson(data, title) {
  if (!data || typeof data !== "object") {
    throw new Error("Dars ma’lumotlari noto‘g‘ri.");
  }

  const lesson = {
    title: String(data.title || title),
    text: String(data.text || ""),
    dates: Array.isArray(data.dates) ? data.dates : [],
    people: Array.isArray(data.people) ? data.people : [],
    tests: Array.isArray(data.tests) ? data.tests : []
  };

  lesson.tests = lesson.tests.slice(0, 15).map(item => ({
    q: String(item.q || ""),
    a: Array.isArray(item.a) ? item.a.slice(0, 4).map(String) : [],
    c: Number(item.c)
  })).filter(item =>
    item.q &&
    item.a.length === 4 &&
    Number.isInteger(item.c) &&
    item.c >= 0 &&
    item.c <= 3
  );

  if (lesson.text.length < 500) {
    throw new Error("Dars matni yetarlicha batafsil tayyorlanmadi.");
  }

  if (lesson.tests.length !== 15) {
    throw new Error("15 ta test to‘liq tayyorlanmadi.");
  }

  return lesson;
}

async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY Vercel sozlamalarida topilmadi.");
  }

  const safeGrade = String(grade || "7-sinf");
  const cacheKey = `arabboy_lesson:${safeGrade}:${title}`;

  // Oldin tayyorlangan darsni Redis'dan olish
  if (redis) {
    try {
      const saved = await redis.get(cacheKey);
      if (saved) {
        return typeof saved === "string" ? JSON.parse(saved) : saved;
      }
    } catch (error) {
      console.error("Redis o‘qish xatosi:", error.message);
    }
  }

  const model = await getGeminiModel(apiKey);

  const prompt = `
Sen ARABBOY AI tarix ta'lim platformasining professional tarix o‘qituvchisisan.

Sinf: ${safeGrade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘quvchi uchun ushbu mavzuda sifatli, batafsil va tushunarli dars tayyorla.

TALABLAR:
1. Faqat O‘zbekiston tarixi va mavzuga bevosita aloqador tarixiy jarayonlarni yorit.
2. Darsni o‘zbek tilida, lotin yozuvida yoz.
3. Sinf darajasiga mos, lekin mazmunan boy va ilmiy asoslangan bo‘lsin.
4. Darsda tarixiy sharoit, sabablar, voqealar rivoji, natijalar va tarixiy ahamiyat yoritilsin.
5. Muhim shaxslar, davlatlar, sulolalar va tarixiy atamalar izohlansin.
6. Muhim sanalarni aniq yoz. Ishonchli aniqlik bo‘lmasa, sana to‘qib chiqarma.
7. Dars kamida 700 so‘z bo‘lsin.
8. Oxirida 15 ta test tuz. Har bir testda 4 ta javob varianti bo‘lsin.
9. To‘g‘ri javobning indeksini c maydonida 0 dan 3 gacha ko‘rsat.
10. Savollar aynan shu mavzuga tegishli bo‘lsin, takrorlanmasin.
11. Javobni faqat quyidagi JSON shaklida qaytar. Markdown va izoh qo‘shma.

JSON shakli:
{
  "title": "Mavzu nomi",
  "text": "Batafsil dars matni",
  "dates": [
    "Sana — tarixiy voqea"
  ],
  "people": [
    "Shaxs — uning tarixdagi o‘rni"
  ],
  "tests": [
    {
      "q": "Savol",
      "a": ["A javob", "B javob", "C javob", "D javob"],
      "c": 0
    }
  ]
}
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json"
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gemini xatosi:", errorText);
    throw new Error("Darsni yaratishda Gemini API xatolik berdi.");
  }

  const result = await response.json();
  const generatedText =
    result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

  if (!generatedText) {
    throw new Error("Gemini dars matnini qaytarmadi.");
  }

  const lesson = validateLesson(cleanJson(generatedText), title);

  // Tayyor darsni saqlash
  if (redis) {
    try {
      await redis.set(cacheKey, JSON.stringify(lesson));
    } catch (error) {
      console.error("Redis saqlash xatosi:", error.message);
    }
  }

  return lesson;
}

function formatLesson7(lesson) {
  let text = `📖 ${lesson.title}\n\n`;
  text += `${lesson.text}\n\n`;

  if (lesson.dates.length) {
    text += "📅 MUHIM SANALAR\n\n";
    text += lesson.dates.map(item => "• " + item).join("\n");
    text += "\n\n";
  }

  if (lesson.people.length) {
    text += "👤 TARIXIY SHAXSLAR\n\n";
    text += lesson.people.map(item => "• " + item).join("\n");
    text += "\n\n";
  }

  text += `📝 Dars yakunlandi. Testlar soni: ${lesson.tests.length} ta.`;
  return text;
}

module.exports = {
  getLesson7,
  formatLesson7
};
