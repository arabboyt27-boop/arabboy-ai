



// ARABBOY AI — GROQ orqali 7–10-sinflar uchun tarix darslari
// Dars va 15 ta testni ishonchli tayyorlash

const GROQ_MODEL = "openai/gpt-oss-120b";

function cleanJson(content) {
  let result = String(content || "").trim();

  result = result.replace(/^```json\s*/i, "");
  result = result.replace(/^```\s*/i, "");
  result = result.replace(/\s*```$/i, "");

  const first = result.indexOf("{");
  const last = result.lastIndexOf("}");

  if (first === -1 || last === -1) {
    throw new Error("Groq javobida JSON topilmadi.");
  }

  return JSON.parse(result.slice(first, last + 1));
}

function normalizeTests(rawTests) {
  if (!Array.isArray(rawTests)) return [];

  const tests = [];
  const seen = new Set();

  for (const item of rawTests) {
    if (!item || typeof item !== "object") continue;

    const q = String(item.q || item.question || "").trim();

    const answers = Array.isArray(item.a)
      ? item.a
      : Array.isArray(item.options)
        ? item.options
        : [];

    const a = answers
      .slice(0, 4)
      .map(value => String(value || "").trim());

    let c = item.c;

    if (c === undefined) c = item.correct;
    if (typeof c === "string" && c.trim() !== "") {
      const parsed = Number(c);
      if (Number.isInteger(parsed)) c = parsed;
    }

    if (
      !q ||
      a.length !== 4 ||
      a.some(answer => !answer) ||
      !Number.isInteger(c) ||
      c < 0 ||
      c > 3
    ) {
      continue;
    }

    const key = q.toLowerCase().replace(/\s+/g, " ");

    if (seen.has(key)) continue;
    seen.add(key);

    tests.push({ q, a, c });
  }

  return tests.slice(0, 15);
}

function validateLesson(data, title) {
  if (!data || typeof data !== "object") {
    throw new Error("Dars ma’lumoti noto‘g‘ri formatda.");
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
    tests: normalizeTests(data.tests)
  };

  if (lesson.text.trim().length < 500) {
    throw new Error("Dars matni yetarlicha batafsil emas.");
  }

  return lesson;
}

async function groqRequest(apiKey, messages, maxTokens = 7000) {
  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        response_format: { type: "json_object" },
        temperature: 0.2,
        max_tokens: maxTokens
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    console.error(
      "Groq API xatosi:",
      response.status,
      errorText
    );

    throw new Error(
      "Groq API xatosi (" +
      response.status +
      "): " +
      errorText.slice(0, 400)
    );
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Groq bo‘sh javob qaytardi.");
  }

  return cleanJson(content);
}

// YETISHMAGAN TESTLARNI ALOHIDA YARATISH
async function generateMoreTests(apiKey, title, grade, lessonText) {
  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt = `
Sen ARABBOY AI tarix ta’lim platformasining test tuzuvchisisan.

Sinf: ${grade}
Mavzu: ${title}

Quyidagi dars matniga asoslanib AYNAN 15 TA test savoli tuz.

Talablar:
- O‘zbek tilida, lotin yozuvida yoz.
- Har bir savolda aynan 4 ta javob varianti bo‘lsin.
- c maydonida to‘g‘ri javob indeksi yozilsin: 0, 1, 2 yoki 3.
- Savollar bir-birini takrorlamasin.
- Savollar aynan shu mavzuga tegishli bo‘lsin.
- Barcha 15 ta savolni to‘liq qaytar.
- Hech qanday izoh yoki Markdown yozma.

DARS MATNI:
${lessonText.slice(0, 12000)}

Faqat quyidagi JSON shaklida javob ber:

{
  "tests": [
    {
      "q": "Savol matni",
      "a": ["Birinchi javob", "Ikkinchi javob", "Uchinchi javob", "To‘rtinchi javob"],
      "c": 0
    }
  ]
}
`;

      const data = await groqRequest(
        apiKey,
        [
          {
            role: "system",
            content: "Faqat to‘g‘ri JSON qaytar. Aynan 15 ta to‘liq test tuz."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        5000
      );

      const tests = normalizeTests(data.tests);

      if (tests.length === 15) {
        return tests;
      }

      lastError = new Error(
        `Qayta urinishda ${tests.length} ta yaroqli test olindi.`
      );

    } catch (error) {
      lastError = error;
      console.error(
        `Test yaratish urinish ${attempt}:`,
        error.message
      );
    }
  }

  throw new Error(
    "15 ta testni tayyorlash imkoni bo‘lmadi. " +
    (lastError?.message || "")
  );
}

async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY Vercel sozlamalarida topilmadi."
    );
  }

  const safeGrade = String(grade || "7-sinf");
  const cacheKey = `arabboy_lesson:${safeGrade}:${title}`;

  // AVVAL SAQLANGAN DARSNI TEKSHIRISH
  if (redis) {
    try {
      const saved = await redis.get(cacheKey);

      if (saved) {
        const savedData = typeof saved === "string"
          ? JSON.parse(saved)
          : saved;

        const cachedLesson = validateLesson(savedData, title);

        if (cachedLesson.tests.length === 15) {
          return cachedLesson;
        }

        console.log("Keshlangan darsda testlar yetarli emas. Qayta tayyorlanadi.");
      }
    } catch (error) {
      console.error(
        "Redis keshini tekshirish:",
        error.message
      );
    }
  }

  // DARSNI YARATISH
  const prompt = `
Sen ARABBOY AI tarix ta’lim platformasining professional tarix o‘qituvchisisan.

Sinf: ${safeGrade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘zbek tilida, lotin yozuvida, sinf darajasiga mos,
ilmiy asoslangan va kamida 700 so‘zli batafsil dars tayyorla.

Darsda quyidagilar bo‘lsin:
- Tarixiy sharoit
- Voqealarning sabablari
- Asosiy tarixiy voqealar
- Muhim shaxslar
- Natijalar va tarixiy ahamiyat
- Muhim tarixiy atamalar

Sanalarni to‘qib chiqarma.
Dars oxirida aynan shu mavzudan 15 ta takrorlanmas test tuz.
Har bir testda 4 ta javob varianti bo‘lsin.
c — to‘g‘ri javob indeksi, 0 dan 3 gacha.

Faqat JSON qaytar:

{
  "title": "${title}",
  "text": "Batafsil dars matni",
  "dates": ["Sana — voqea"],
  "people": ["Shaxs — tarixdagi o‘rni"],
  "tests": [
    {
      "q": "Savol",
      "a": ["A javob", "B javob", "C javob", "D javob"],
      "c": 0
    }
  ]
}
`;

  const data = await groqRequest(
    apiKey,
    [
      {
        role: "system",
        content: "Sen professional O‘zbekiston tarixi o‘qituvchisisan. Faqat to‘g‘ri JSON qaytar."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    7000
  );

  const lesson = validateLesson(data, title);

  // TESTLAR KAM BO‘LSA, ALOHIDA QAYTA YARATISH
  if (lesson.tests.length !== 15) {
    console.log(
      `Dastlab ${lesson.tests.length} ta test olindi. 15 taga to‘ldirilmoqda.`
    );

    lesson.tests = await generateMoreTests(
      apiKey,
      title,
      safeGrade,
      lesson.text
    );
  }

  if (lesson.tests.length !== 15) {
    throw new Error("15 ta test to‘liq tayyorlanmadi.");
  }

  // TAYYOR DARSNI KESHGA SAQLASH
  if (redis) {
    try {
      await redis.set(cacheKey, JSON.stringify(lesson));
    } catch (error) {
      console.error(
        "Redis saqlash xatosi:",
        error.message
      );
    }
  }

  return lesson;
}

function formatLesson7(lesson) {
  let text = `📖 ${lesson.title}\n\n${lesson.text}\n\n`;

  if (lesson.dates.length) {
    text += "📅 MUHIM SANALAR\n\n";
    text += lesson.dates
      .map(item => "• " + item)
      .join("\n") + "\n\n";
  }

  if (lesson.people.length) {
    text += "👤 TARIXIY SHAXSLAR\n\n";
    text += lesson.people
      .map(item => "• " + item)
      .join("\n") + "\n\n";
  }

  text += `📝 Dars yakunlandi. Testlar soni: ${lesson.tests.length} ta.`;

  return text;
}

module.exports = {
  getLesson7,
  formatLesson7
};
