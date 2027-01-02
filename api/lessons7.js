

// ARABBOY AI — OpenAI orqali 7–10-sinflar uchun tarix darslari

const OPENAI_MODEL = "gpt-4o-mini";

function cleanJson(text) {
  let result = String(text || "").trim();
  result = result.replace(/^```json\s*/i, "");
  result = result.replace(/^```\s*/i, "");
  result = result.replace(/\s*```$/i, "");

  const first = result.indexOf("{");
  const last = result.lastIndexOf("}");

  if (first === -1 || last === -1) {
    throw new Error("OpenAI javobida JSON topilmadi.");
  }

  return JSON.parse(result.slice(first, last + 1));
}

function validateLesson(data, title) {
  if (!data || typeof data !== "object") {
    throw new Error("Dars ma'lumotlari noto'g'ri.");
  }

  const lesson = {
    title: String(data.title || title),
    text: String(data.text || ""),
    dates: Array.isArray(data.dates)
      ? data.dates.map(String)
      : [],
    people: Array.isArray(data.people)
      ? data.people.map(String)
      : [],
    tests: Array.isArray(data.tests)
      ? data.tests.slice(0, 15).map(item => ({
          q: String(item.q || ""),
          a: Array.isArray(item.a)
            ? item.a.slice(0, 4).map(String)
            : [],
          c: Number(item.c)
        })).filter(item =>
          item.q &&
          item.a.length === 4 &&
          Number.isInteger(item.c) &&
          item.c >= 0 &&
          item.c <= 3
        )
      : []
  };

  if (lesson.text.length < 500) {
    throw new Error("Dars matni yetarlicha batafsil emas.");
  }

  if (lesson.tests.length !== 15) {
    throw new Error("15 ta test to'liq tayyorlanmadi.");
  }

  return lesson;
}

async function getLesson7(title, grade, redis) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY Vercel sozlamalarida topilmadi.");
  }

  const safeGrade = String(grade || "7-sinf");
  const cacheKey = `arabboy_lesson:${safeGrade}:${title}`;

  // Redis'dan oldin tayyorlangan darsni olish
  if (redis) {
    try {
      const saved = await redis.get(cacheKey);

      if (saved) {
        return typeof saved === "string"
          ? JSON.parse(saved)
          : saved;
      }
    } catch (error) {
      console.error("Redis o'qish xatosi:", error.message);
    }
  }

  const prompt = `
Sen ARABBOY AI tarix ta'lim platformasining professional tarix o'qituvchisisan.

Sinf: ${safeGrade}
Fan: O'zbekiston tarixi
Mavzu: ${title}

O'quvchi uchun sifatli, batafsil va tushunarli dars tayyorla.

TALABLAR:
1. O'zbekiston tarixini yorit.
2. O'zbek tilida, lotin yozuvida yoz.
3. Sinf darajasiga mos, mazmunan boy va ilmiy asoslangan bo'lsin.
4. Tarixiy sharoit, sabablar, voqealar rivoji, natijalar va ahamiyatni tushuntir.
5. Tarixiy shaxslar, davlatlar, sulolalar va atamalarni izohla.
6. Muhim sanalarni aniq yoz, sana to'qib chiqarma.
7. Dars matni kamida 700 so'z bo'lsin.
8. Aynan shu mavzu bo'yicha 15 ta test tuz.
9. Har bir testda 4 ta javob varianti bo'lsin.
10. c maydonida to'g'ri javob indeksini 0 dan 3 gacha ko'rsat.
11. Savollar takrorlanmasin.
12. Javobni faqat JSON shaklida qaytar.

JSON tuzilishi:
{
  "title": "Mavzu nomi",
  "text": "Batafsil dars matni",
  "dates": ["Sana — tarixiy voqea"],
  "people": ["Shaxs — tarixdagi o'rni"],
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
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "Sen professional O'zbekiston tarixi o'qituvchisisan. Faqat to'g'ri JSON qaytar."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: {
          type: "json_object"
        },
        temperature: 0.3,
        max_tokens: 7000
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenAI API xatosi:", response.status, errorText);

    let message = "OpenAI API xatolik berdi.";

    try {
      const errorData = JSON.parse(errorText);
      message = errorData.error?.message || message;
    } catch (_) {}

    throw new Error(message);
  }

  const result = await response.json();

  const choice = result.choices?.[0];

  if (!choice || !choice.message?.content) {
    throw new Error("OpenAI dars matnini qaytarmadi.");
  }

  if (choice.finish_reason === "length") {
    throw new Error("Dars javobi uzunligi chekloviga yetdi. Qayta urinib ko'ring.");
  }

  const lesson = validateLesson(
    cleanJson(choice.message.content),
    title
  );

  // Tayyor darsni Redis'ga saqlash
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

