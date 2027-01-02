

const GROQ_MODEL = "openai/gpt-oss-120b";
const CACHE_VERSION = "v8";

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

function parseSaved(value) {
  if (!value) return null;

  return typeof value === "string"
    ? JSON.parse(value)
    : value;
}

function cleanJson(content) {
  let value = String(content || "").trim();

  value = value
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(value);
  } catch (_) {
    const first = value.indexOf("{");
    const last = value.lastIndexOf("}");

    if (first < 0 || last <= first) {
      throw new Error("AI javobidan JSON olinmadi.");
    }

    return JSON.parse(value.slice(first, last + 1));
  }
}

// TESTLARNI TOZALASH VA TEKSHIRISH
function normalizeTests(rawTests) {
  if (!Array.isArray(rawTests)) return [];

  const result = [];
  const seen = new Set();

  const englishWords =
    /\b(when|where|who|what|which|why|how|was|were|is|are|did|does|the|and|officially|proclaimed|established|which of|according to)\b/i;

  const russianLetters = /[А-Яа-яЁё]/;

  for (const item of rawTests) {
    if (!item || typeof item !== "object") continue;

    const q = String(
      item.q || item.question || ""
    ).trim();

    const answers = Array.isArray(item.a)
      ? item.a
      : Array.isArray(item.options)
        ? item.options
        : [];

    const a = answers
      .slice(0, 4)
      .map(x => String(x || "").trim());

    let c = item.c ?? item.correct;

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

    if (
      englishWords.test(q) ||
      russianLetters.test(q)
    ) {
      continue;
    }

    if (
      a.some(answer =>
        englishWords.test(answer) ||
        russianLetters.test(answer)
      )
    ) {
      continue;
    }

    const key = q
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

    if (seen.has(key)) continue;

    seen.add(key);
    result.push({ q, a, c });
  }

  return result;
}

function mergeTests(first, second) {
  return normalizeTests([
    ...(first || []),
    ...(second || [])
  ]).slice(0, 15);
}

// DARSNI TEKSHIRISH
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

  if (lesson.tests.length !== 15) {
    throw new Error(
      `15 ta test o‘rniga ${lesson.tests.length} ta yaroqli test olindi.`
    );
  }

  return lesson;
}

// GROQ API SO‘ROVI
async function groqRequest(
  apiKey,
  messages,
  maxTokens = 1800
) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      45000
    );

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

            response_format: {
              type: "json_object"
            },

            temperature: 0.2,
            max_tokens: maxTokens
          }),

          signal: controller.signal
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        if (
          response.status === 429 &&
          attempt === 1
        ) {
          let waitSeconds = 15;

          const match = responseText.match(
            /try again in ([\d.]+)s/i
          );

          if (match) {
            waitSeconds =
              Math.ceil(Number(match[1])) + 2;
          }

          if (waitSeconds > 20) {
            throw new Error(
              `Groq limiti band. ${waitSeconds} soniyadan keyin qayta urinib ko‘ring.`
            );
          }

          console.log(
            `Groq limiti: ${waitSeconds} soniya kutilmoqda.`
          );

          await sleep(waitSeconds * 1000);
          continue;
        }

        throw new Error(
          `Groq API ${response.status}: ${responseText.slice(0, 400)}`
        );
      }

      const result = JSON.parse(responseText);
      const choice = result.choices?.[0];

      if (!choice?.message?.content) {
        throw new Error("Groq bo‘sh javob qaytardi.");
      }

      if (choice.finish_reason === "length") {
        throw new Error(
          "AI javobi uzildi. Keyinroq qayta urinib ko‘ring."
        );
      }

      return cleanJson(choice.message.content);

    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("AI javob berish vaqti tugadi.");
      }

      throw error;

    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error("Groq API bilan bog‘lanib bo‘lmadi.");
}

// DARS MATNINI YARATISH
async function generateLessonText(
  apiKey,
  title,
  grade
) {
  const prompt = `
Sinf: ${grade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

Faqat o‘zbek tilida, lotin yozuvida yoz.

Mavzu bo‘yicha taxminan 650-700 so‘zli,
mazmunli va batafsil tarix darsi tayyorla.

Quyidagilarni yorit:
- tarixiy sharoit va sabablar;
- voqealar ketma-ketligi;
- davlatlar va hukmdorlar;
- tarixiy shaxslar;
- muhim sanalar;
- iqtisodiy va madaniy hayot;
- tarixiy natijalar va ahamiyati.

Tarixiy faktlarni to‘qib chiqarma.
Mavzuga aloqasiz ma’lumot qo‘shma.
Juda qisqa javob yozma.

FAQAT JSON qaytar:

{
  "title": "Dars mavzusi",
  "text": "Darsning to‘liq matni",
  "dates": [
    "Sana — tarixiy voqea"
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
        content:
          "Sen tajribali O‘zbekiston tarixi o‘qituvchisisan. Faqat o‘zbek tilida, lotin yozuvida yoz. Faqat JSON qaytar."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    2200
  );

  const text = String(data.text || "").trim();

  if (text.length < 500) {
    throw new Error("Dars matni juda qisqa.");
  }

  return {
    title: String(data.title || title),
    text,

    dates: Array.isArray(data.dates)
      ? data.dates.map(String)
      : [],

    people: Array.isArray(data.people)
      ? data.people.map(String)
      : []
  };
}

// TESTLARNI YARATISH
async function generateTests(
  apiKey,
  title,
  grade,
  lessonText
) {
  let tests = [];

  // BIRINCHI SO‘ROV: 15 TA TEST
  const prompt = `
Sen O‘zbekiston tarixi fanidan test tuzuvchisan.

Sinf: ${grade}
Mavzu: ${title}

DARS MAZMUNI:
${lessonText.slice(0, 5500)}

FAQAT O‘ZBEK TILIDA, LOTIN YOZUVIDA YOZ.

Aynan 15 ta turli test tuz.

Har bir testda:
- Savol o‘zbek tilida bo‘lsin.
- 4 ta javob varianti bo‘lsin.
- Faqat bitta javob to‘g‘ri bo‘lsin.
- c to‘g‘ri javobning 0 dan 3 gacha indeksi bo‘lsin.
- Savollar dars mazmuniga asoslangan bo‘lsin.
- Inglizcha va ruscha so‘z ishlatma.
- Savollar bir-birini takrorlamasin.

Faqat JSON qaytar:

{
  "tests": [
    {
      "q": "Savol matni",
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
        content:
          "Faqat o‘zbek tilida, lotin yozuvida 15 ta tarix testi tuz. Inglizcha yoki ruscha yozma. Faqat JSON qaytar."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    1800
  );

  tests = normalizeTests(data.tests);

  console.log(
    `Birinchi urinish: ${tests.length}/15 ta test.`
  );

  // FAQAT YETISHMAGAN TESTLARNI QAYTA SO‘RASH
  if (tests.length < 15) {
    const missing = 15 - tests.length;

    const existingQuestions = tests
      .map((item, index) =>
        `${index + 1}. ${item.q}`
      )
      .join("\n");

    const repairPrompt = `
Sen O‘zbekiston tarixi test tuzuvchisisan.

Mavzu: ${title}
Sinf: ${grade}

DARS MAZMUNI:
${lessonText.slice(0, 3500)}

Quyidagi savollar allaqachon mavjud:
${existingQuestions}

Endi faqat ${missing} ta YANGI test yarat.

Mavjud savollarni takrorlama.
Faqat o‘zbek tilida, lotin yozuvida yoz.
Har bir savolda 4 ta javob bo‘lsin.
c to‘g‘ri javob indeksi 0, 1, 2 yoki 3 bo‘lsin.
Tarixiy faktlarni to‘qib chiqarma.

Faqat JSON qaytar:

{
  "tests": [
    {
      "q": "Savol",
      "a": [
        "Javob 1",
        "Javob 2",
        "Javob 3",
        "Javob 4"
      ],
      "c": 0
    }
  ]
}
`;

    const extraData = await groqRequest(
      apiKey,
      [
        {
          role: "system",
          content:
            "Faqat o‘zbek tilida, lotin yozuvida test tuz. Faqat JSON qaytar."
        },
        {
          role: "user",
          content: repairPrompt
        }
      ],
      1000
    );

    tests = mergeTests(
      tests,
      normalizeTests(extraData.tests)
    );
  }

  if (tests.length !== 15) {
    throw new Error(
      `15 ta test o‘rniga ${tests.length} ta yaroqli test olindi. Birozdan keyin qayta urinib ko‘ring.`
    );
  }

  return tests;
}

// REDISDAN MA’LUMOT OLISH
async function readCache(redis, key) {
  if (!redis) return null;

  try {
    return parseSaved(await redis.get(key));
  } catch (error) {
    console.error(
      "Redis o‘qish xatosi:",
      error.message
    );

    return null;
  }
}

// REDISGA MA’LUMOT SAQLASH
async function saveCache(redis, key, value) {
  if (!redis) return;

  try {
    await redis.set(
      key,
      JSON.stringify(value)
    );
  } catch (error) {
    console.error(
      "Redis saqlash xatosi:",
      error.message
    );
  }
}

// ASOSIY DARS FUNKSIYASI
async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY topilmadi.");
  }

  const safeGrade = String(grade || "7-sinf");
  const safeTitle = String(title || "").trim();

  if (!safeTitle) {
    throw new Error("Dars mavzusi ko‘rsatilmagan.");
  }

  const baseKey =
    `arabboy_lesson:${CACHE_VERSION}:${safeGrade}:${safeTitle}`;

  const lessonKey = `${baseKey}:lesson`;
  const testsKey = `${baseKey}:tests`;
  const finalKey = `${baseKey}:complete`;

  // 1. TAYYOR DARSNI TEKSHIRISH
  const savedFinal = await readCache(
    redis,
    finalKey
  );

  if (savedFinal) {
    try {
      console.log("Tayyor dars Redis keshidan olindi.");
      return validateLesson(savedFinal, safeTitle);
    } catch (_) {
      console.log("Tayyor kesh yaroqsiz, qayta yaratiladi.");
    }
  }

  // 2. DARS MATNINI KESHIDAN OLISH
  let lessonData = await readCache(
    redis,
    lessonKey
  );

  if (
    !lessonData ||
    !lessonData.text ||
    String(lessonData.text).length < 500
  ) {
    console.log(
      "Yangi dars yaratilmoqda:",
      safeTitle
    );

    lessonData = await generateLessonText(
      apiKey,
      safeTitle,
      safeGrade
    );

    // TESTLARDA XATO BO‘LSA HAM DARS SAQLANIB QOLADI
    await saveCache(
      redis,
      lessonKey,
      lessonData
    );
  } else {
    console.log("Dars matni Redis keshidan olindi.");
  }

  // 3. TESTLARNI KESHIDAN OLISH
  let tests = await readCache(
    redis,
    testsKey
  );

  tests = normalizeTests(tests);

  // 4. TESTLAR BO‘LMASA YARATISH
  if (tests.length !== 15) {
    console.log(
      "15 ta test yaratilmoqda:",
      safeTitle
    );

    tests = await generateTests(
      apiKey,
      safeTitle,
      safeGrade,
      lessonData.text
    );

    await saveCache(
      redis,
      testsKey,
      tests
    );
  } else {
    console.log("Testlar Redis keshidan olindi.");
  }

  // 5. YAKUNIY DARSNI YIG‘ISH
  const lesson = validateLesson(
    {
      ...lessonData,
      tests
    },
    safeTitle
  );

  // 6. TO‘LIQ DARSNI KESHGA SAQLASH
  await saveCache(
    redis,
    finalKey,
    lesson
  );

  console.log(
    "Dars to‘liq tayyor va Redisga saqlandi:",
    safeTitle
  );

  return lesson;
}

// TELEGRAM UCHUN FORMAT
function formatLesson7(lesson) {
  let text = `📖 ${lesson.title}\n\n`;

  text += `${lesson.text}\n\n`;

  if (lesson.dates?.length) {
    text += "📅 MUHIM SANALAR\n\n";

    text += lesson.dates
      .map(item => "• " + item)
      .join("\n");

    text += "\n\n";
  }

  if (lesson.people?.length) {
    text += "👤 TARIXIY SHAXSLAR\n\n";

    text += lesson.people
      .map(item => "• " + item)
      .join("\n");

    text += "\n\n";
  }

  text += "📝 Dars yakunlandi.\n";
  text += `Testlar soni: ${lesson.tests.length} ta.`;

  return text;
}

// EKSPORT
module.exports = {
  getLesson7,
  formatLesson7
};




