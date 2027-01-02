

const GROQ_MODEL = "openai/gpt-oss-120b";
const CACHE_VERSION = "v2";

function cleanJson(content) {
  let value = String(content || "").trim();

  value = value
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(value);
  } catch (_) {
    const first = value.indexOf("{");
    const last = value.lastIndexOf("}");

    if (first < 0 || last <= first) {
      throw new Error("Groq javobidan JSON olinmadi.");
    }

    return JSON.parse(value.slice(first, last + 1));
  }
}

function normalizeTests(rawTests) {
  if (!Array.isArray(rawTests)) return [];

  const result = [];
  const seen = new Set();

  for (const item of rawTests) {
    if (!item || typeof item !== "object") continue;

    const q = String(item.q || item.question || "").trim();

    const rawAnswers = Array.isArray(item.a)
      ? item.a
      : Array.isArray(item.options)
        ? item.options
        : [];

    const a = rawAnswers
      .slice(0, 4)
      .map(x => String(x || "").trim());

    let c = item.c;

    if (c === undefined) c = item.correct;

    if (typeof c === "string") {
      c = Number(c);
    }

    if (
      !q ||
      a.length !== 4 ||
      a.some(x => !x) ||
      !Number.isInteger(c) ||
      c < 0 ||
      c > 3
    ) {
      continue;
    }

    const key = q.toLowerCase().replace(/\s+/g, " ");

    if (seen.has(key)) continue;

    seen.add(key);
    result.push({ q, a, c });
  }

  return result;
}

function validateLesson(data, title) {
  if (!data || typeof data !== "object") {
    throw new Error("Dars ma’lumoti noto‘g‘ri.");
  }

  const lesson = {
    title: String(data.title || title),
    text: String(data.text || "").trim(),
    dates: Array.isArray(data.dates)
      ? data.dates.map(String)
      : [],
    people: Array.isArray(data.people)
      ? data.people.map(String)
      : [],
    tests: normalizeTests(data.tests)
  };

  if (lesson.text.length < 500) {
    throw new Error("Dars matni juda qisqa.");
  }

  return lesson;
}

// GROQ SO‘ROVI VA QAYTA URINISH
async function groqRequest(apiKey, messages, maxTokens = 6000) {
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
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

        throw new Error(
          `Groq API ${response.status}: ${errorText.slice(0, 350)}`
        );
      }

      const result = await response.json();
      const choice = result.choices?.[0];

      if (!choice?.message?.content) {
        throw new Error("Groq bo‘sh javob qaytardi.");
      }

      if (choice.finish_reason === "length") {
        throw new Error("Groq javobi uzunlik chegarasida uzildi.");
      }

      return cleanJson(choice.message.content);

    } catch (error) {
      lastError = error;

      console.error(
        `Groq so‘rovi ${attempt}/3:`,
        error.message
      );

      if (attempt < 3) {
        await new Promise(resolve =>
          setTimeout(resolve, attempt * 1500)
        );
      }
    }
  }

  throw lastError || new Error("Groq so‘rovi bajarilmadi.");
}

// DARSNI ALOHIDA YARATISH
async function generateLesson(apiKey, title, grade) {
  const prompt = `
Sen ARABBOY AI tarix ta'lim platformasining professional o‘qituvchisisan.

Sinf: ${grade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘zbek tilida, lotin yozuvida, sinf darajasiga mos,
ilmiy asoslangan va batafsil dars yoz.

Dars kamida 700 so‘zdan iborat bo‘lsin.

Dars mazmunida:
1. Tarixiy sharoit.
2. Voqealarning kelib chiqish sabablari.
3. Asosiy tarixiy voqealar.
4. Davlatlar va siyosiy jarayonlar.
5. Muhim tarixiy shaxslar.
6. Iqtisodiy va madaniy hayot.
7. Voqealarning natijalari.
8. Tarixiy ahamiyati.

Aniq tarixiy ma'lumotlardan foydalan.
Sanalarni to‘qib chiqarma.
Mavzuga aloqasiz ma'lumotlarni qo‘shma.

Muhim sanalarni dates massiviga yoz.
Tarixiy shaxslarni people massiviga yoz.

Bu bosqichda test yaratma.
Faqat quyidagi JSON formatida javob ber:

{
  "title": "${title}",
  "text": "Batafsil dars matni",
  "dates": [
    "Sana — voqea"
  ],
  "people": [
    "Shaxs — tarixdagi o‘rni"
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

  return validateLesson(data, title);
}

// 5 TADAN TEST YARATISH
async function generateTestBatch(
  apiKey,
  title,
  grade,
  lessonText,
  batchNumber,
  previousQuestions
) {
  const sections = [
    "Tarixiy voqealar, sabablar va sharoitlar",
    "Tarixiy shaxslar, davlatlar va siyosiy jarayonlar",
    "Natijalar, sanalar, madaniyat va tarixiy ahamiyat"
  ];

  const focus = sections[batchNumber - 1];

  let lastError;

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const previous = previousQuestions.length
        ? previousQuestions.map(q => "- " + q).join("\n")
        : "Hozircha savollar yo‘q.";

      const prompt = `
Sen ARABBOY AI tarixiy test tuzuvchisisan.

Sinf: ${grade}
Mavzu: ${title}

Quyidagi dars asosida AYNAN 5 TA yangi test tuz.

Bu bosqichning yo‘nalishi:
${focus}

TALABLAR:
- O‘zbek tilida, lotin yozuvida.
- Har bir savolda 4 ta javob bo‘lsin.
- c maydoni 0, 1, 2 yoki 3 bo‘lsin.
- c to‘g‘ri javob indeksini bildiradi.
- Savollar bir-birini takrorlamasin.
- Oldingi savollarni qaytarmagin.
- Faqat darsdagi tarixiy ma'lumotlardan foydalan.
- Barcha 5 ta savolni to‘liq yoz.

OLDINGI SAVOLLAR:
${previous}

DARS:
${lessonText.slice(0, 10000)}

Faqat quyidagi JSON formatida javob ber:

{
  "tests": [
    {
      "q": "Savol",
      "a": [
        "Birinchi javob",
        "Ikkinchi javob",
        "Uchinchi javob",
        "To‘rtinchi javob"
      ],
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
            content: "Faqat JSON qaytar. Aynan 5 ta to‘liq va takrorlanmas test yarat."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        3000
      );

      const tests = normalizeTests(data.tests);

      const existing = new Set(
        previousQuestions.map(q =>
          q.toLowerCase().replace(/\s+/g, " ")
        )
      );

      const unique = tests.filter(test => {
        const key = test.q.toLowerCase().replace(/\s+/g, " ");

        if (existing.has(key)) return false;

        existing.add(key);
        return true;
      });

      if (unique.length >= 5) {
        return unique.slice(0, 5);
      }

      lastError = new Error(
        `Faqat ${unique.length} ta yangi yaroqli test olindi.`
      );

    } catch (error) {
      lastError = error;
    }

    console.error(
      `Test bloki ${batchNumber}, urinish ${attempt}:`,
      lastError?.message
    );
  }

  throw new Error(
    `Testlarning ${batchNumber}-qismi yaratilmadi: ` +
    (lastError?.message || "Noma'lum xato")
  );
}

// JAMI 15 TA TEST YARATISH
async function generateAllTests(apiKey, title, grade, lessonText) {
  const allTests = [];

  for (let batch = 1; batch <= 3; batch++) {
    console.log(`Testlar: ${batch}/3-qism yaratilmoqda...`);

    const questions = allTests.map(test => test.q);

    const newTests = await generateTestBatch(
      apiKey,
      title,
      grade,
      lessonText,
      batch,
      questions
    );

    allTests.push(...newTests);
  }

  if (allTests.length !== 15) {
    throw new Error(
      `Testlar soni 15 emas. Hozir: ${allTests.length}`
    );
  }

  return allTests;
}

// ASOSIY DARS FUNKSIYASI
async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY Vercel sozlamalarida topilmadi.");
  }

  const safeGrade = String(grade || "7-sinf");
  const safeTitle = String(title || "").trim();

  if (!safeTitle) {
    throw new Error("Dars mavzusi ko‘rsatilmagan.");
  }

  const cacheKey =
    `arabboy_lesson:${CACHE_VERSION}:${safeGrade}:${safeTitle}`;

  // KESHNI TEKSHIRISH
  if (redis) {
    try {
      const saved = await redis.get(cacheKey);

      if (saved) {
        const savedData = typeof saved === "string"
          ? JSON.parse(saved)
          : saved;

        const cached = validateLesson(savedData, safeTitle);
        const cachedTests = normalizeTests(savedData.tests);

        if (cachedTests.length === 15) {
          cached.tests = cachedTests;
          console.log("Dars Redis keshidan olindi.");
          return cached;
        }
      }
    } catch (error) {
      console.error("Keshni o‘qish xatosi:", error.message);
    }
  }

  console.log("Yangi dars yaratilmoqda:", safeTitle);

  // 1. DARS
  const lesson = await generateLesson(
    apiKey,
    safeTitle,
    safeGrade
  );

  console.log("Dars tayyor. Endi 15 ta test yaratilmoqda.");

  // 2. TESTLAR
  lesson.tests = await generateAllTests(
    apiKey,
    safeTitle,
    safeGrade,
    lesson.text
  );

  // 3. YAKUNIY TEKSHIRUV
  if (lesson.tests.length !== 15) {
    throw new Error("15 ta test to‘liq tayyorlanmadi.");
  }

  // 4. REDISGA SAQLASH
  if (redis) {
    try {
      await redis.set(
        cacheKey,
        JSON.stringify(lesson)
      );

      console.log("Dars va testlar Redisga saqlandi.");

    } catch (error) {
      console.error(
        "Redis saqlash xatosi:",
        error.message
      );
    }
  }

  return lesson;
}

// TELEGRAM UCHUN DARSNI FORMATLASH
function formatLesson7(lesson) {
  let text = `📖 ${lesson.title}\n\n`;
  text += `${lesson.text}\n\n`;

  if (lesson.dates && lesson.dates.length) {
    text += "📅 MUHIM SANALAR\n\n";

    text += lesson.dates
      .map(item => "• " + item)
      .join("\n");

    text += "\n\n";
  }

  if (lesson.people && lesson.people.length) {
    text += "👤 TARIXIY SHAXSLAR\n\n";

    text += lesson.people
      .map(item => "• " + item)
      .join("\n");

    text += "\n\n";
  }

  text += `📝 Dars yakunlandi.\n`;
  text += `Testlar soni: ${lesson.tests.length} ta.`;

  return text;
}

module.exports = {
  getLesson7,
  formatLesson7
};



