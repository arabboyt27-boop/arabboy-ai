


const GROQ_MODEL = "openai/gpt-oss-120b";
const CACHE_VERSION = "v9";

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

function parseSaved(value) {
  if (!value) return null;
  return typeof value === "string" ? JSON.parse(value) : value;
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

// TESTLARNI TEKSHIRISH
function normalizeTests(rawTests) {
  if (!Array.isArray(rawTests)) return [];

  const result = [];
  const seen = new Set();

  const englishWords =
    /\b(when|where|who|what|which|why|how|was|were|is|are|did|does|the|and|officially|proclaimed|established)\b/i;

  const russianLetters = /[А-Яа-яЁё]/;

  for (const item of rawTests) {
    if (!item || typeof item !== "object") continue;

    const q = String(item.q || item.question || "").trim();

    const answers = Array.isArray(item.a)
      ? item.a
      : Array.isArray(item.options)
        ? item.options
        : [];

    const a = answers.slice(0, 4).map(x =>
      String(x || "").trim()
    );

    let c = item.c ?? item.correct;

    if (typeof c === "string") c = Number(c);

    if (
      !q ||
      a.length !== 4 ||
      a.some(x => !x) ||
      !Number.isInteger(c) ||
      c < 0 ||
      c > 3
    ) continue;

    if (
      englishWords.test(q) ||
      russianLetters.test(q)
    ) continue;

    if (a.some(answer =>
      englishWords.test(answer) ||
      russianLetters.test(answer)
    )) continue;

    const key = q.toLowerCase().replace(/\s+/g, " ").trim();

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

// GROQ API
async function groqRequest(apiKey, messages, maxCompletionTokens = 3500) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      55000
    );

    try {
      const tokenLimit = attempt === 1
        ? maxCompletionTokens
        : Math.ceil(maxCompletionTokens * 1.5);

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

            reasoning_effort: "low",
            reasoning_format: "hidden",
            temperature: 0.2,
            max_completion_tokens: tokenLimit
          }),

          signal: controller.signal
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        const isJsonLimitError =
          response.status === 400 &&
          /json_validate_failed|max completion tokens reached/i.test(
            responseText
          );

        if (isJsonLimitError && attempt === 1) {
          console.log(
            "JSON javobi uzildi. Kattaroq token limiti bilan qayta urinilmoqda."
          );
          continue;
        }

        if (response.status === 429 && attempt === 1) {
          let waitSeconds = 15;

          const match = responseText.match(
            /try again in ([\d.]+)s/i
          );

          if (match) {
            waitSeconds = Math.ceil(Number(match[1])) + 2;
          }

          if (waitSeconds > 20) {
            throw new Error(
              `Groq limiti band. ${waitSeconds} soniyadan keyin qayta urinib ko‘ring.`
            );
          }

          await sleep(waitSeconds * 1000);
          continue;
        }

        throw new Error(
          `Groq API ${response.status}: ${responseText.slice(0, 500)}`
        );
      }

      const result = JSON.parse(responseText);
      const choice = result.choices?.[0];

      if (!choice?.message?.content) {
        throw new Error("Groq bo‘sh javob qaytardi.");
      }

      if (choice.finish_reason === "length") {
        if (attempt === 1) {
          console.log(
            "AI javobi token chegarasiga yetdi. Qayta urinilmoqda."
          );
          continue;
        }

        throw new Error(
          "AI javobi ikki urinishda ham uzildi. Keyinroq qayta urinib ko‘ring."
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

// DARS YARATISH
async function generateLessonText(apiKey, title, grade) {
  const prompt = `
Sen O‘zbekiston tarixi fanidan tajribali o‘qituvchisan.

Sinf: ${grade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

Faqat o‘zbek tilida, lotin yozuvida yoz.

Mavzu bo‘yicha taxminan 650-700 so‘zli,
batafsil va mazmunli dars tayyorla.

Quyidagilarni yorit:
- tarixiy sharoit va sabablar;
- voqealar ketma-ketligi;
- davlatlar va hukmdorlar;
- tarixiy shaxslar;
- muhim sanalar;
- iqtisodiy va madaniy hayot;
- tarixiy natijalar va ahamiyati.

Faktlarni to‘qib chiqarma.
Mavzuga aloqasiz ma’lumot qo‘shma.
Javobni JSON ichida to‘liq ber.

Faqat quyidagi JSON shaklida javob ber:

{
  "title": "Dars mavzusi",
  "text": "Darsning to‘liq matni",
  "dates": ["Sana — tarixiy voqea"],
  "people": ["Shaxs — tarixdagi o‘rni"]
}
`;

  const data = await groqRequest(
    apiKey,
    [
      {
        role: "system",
        content:
          "Faqat o‘zbek tilida, lotin yozuvida tarixiy dars yoz. Faqat JSON qaytar."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    4000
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

// 15 TA TEST YARATISH
async function generateTests(apiKey, title, grade, lessonText) {
  const prompt = `
Sen O‘zbekiston tarixi fanidan test tuzuvchisan.

Sinf: ${grade}
Mavzu: ${title}

DARS MATNI:
${lessonText.slice(0, 5500)}

Aynan 15 ta test yarat.

Barcha savollar va javoblar:
- faqat o‘zbek tilida;
- lotin yozuvida;
- tarixiy jihatdan to‘g‘ri bo‘lsin.

Har bir testda:
- bitta savol;
- to‘rtta javob varianti;
- bitta to‘g‘ri javob;
- c maydoni to‘g‘ri javob indeksi: 0, 1, 2 yoki 3.

Savollar takrorlanmasin.
Inglizcha va ruscha yozma.
Javobni to‘liq JSON shaklida ber.

Faqat quyidagi JSON shaklida javob ber:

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
          "Faqat o‘zbek tilida, lotin yozuvida 15 ta tarix testi tuz. Faqat JSON qaytar."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    3500
  );

  let tests = normalizeTests(data.tests);

  console.log(`Birinchi urinish: ${tests.length}/15 test.`);

  // YETISHMAGAN TESTLARNI TO‘LDIRISH
  if (tests.length < 15) {
    const missing = 15 - tests.length;

    const existingQuestions = tests
      .map((item, index) => `${index + 1}. ${item.q}`)
      .join("\n");

    const repairPrompt = `
Mavzu: ${title}
Sinf: ${grade}

DARS MATNI:
${lessonText.slice(0, 3500)}

Quyidagi testlar allaqachon mavjud:
${existingQuestions}

Endi faqat ${missing} ta yangi test yarat.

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
      1800
    );

    tests = mergeTests(
      tests,
      normalizeTests(extraData.tests)
    );
  }

  if (tests.length !== 15) {
    throw new Error(
      `15 ta test o‘rniga ${tests.length} ta yaroqli test olindi.`
    );
  }

  return tests;
}

// REDIS KESH
async function readCache(redis, key) {
  if (!redis) return null;

  try {
    return parseSaved(await redis.get(key));
  } catch (error) {
    console.error("Redis o‘qish xatosi:", error.message);
    return null;
  }
}

async function saveCache(redis, key, value) {
  if (!redis) return;

  try {
    await redis.set(key, JSON.stringify(value));
  } catch (error) {
    console.error("Redis saqlash xatosi:", error.message);
  }
}

// ASOSIY FUNKSIYA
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

  // TAYYOR DARSNI TEKSHIRISH
  const savedFinal = await readCache(redis, finalKey);

  if (savedFinal) {
    try {
      return validateLesson(savedFinal, safeTitle);
    } catch (error) {
      console.log("Tayyor kesh yaroqsiz:", error.message);
    }
  }

  // DARS MATNINI KESHIDAN OLISH
  let lessonData = await readCache(redis, lessonKey);

  if (
    !lessonData ||
    !lessonData.text ||
    String(lessonData.text).length < 500
  ) {
    console.log("Yangi dars yaratilmoqda:", safeTitle);

    lessonData = await generateLessonText(
      apiKey,
      safeTitle,
      safeGrade
    );

    await saveCache(redis, lessonKey, lessonData);
  } else {
    console.log("Dars matni keshdan olindi.");
  }

  // TESTLARNI KESHIDAN OLISH
  let tests = normalizeTests(
    await readCache(redis, testsKey)
  );

  if (tests.length !== 15) {
    console.log("Testlar yaratilmoqda:", safeTitle);

    tests = await generateTests(
      apiKey,
      safeTitle,
      safeGrade,
      lessonData.text
    );

    await saveCache(redis, testsKey, tests);
  } else {
    console.log("Testlar keshdan olindi.");
  }

  const lesson = validateLesson(
    {
      ...lessonData,
      tests
    },
    safeTitle
  );

  await saveCache(redis, finalKey, lesson);

  console.log("Dars to‘liq tayyor:", safeTitle);

  return lesson;
}

// TELEGRAM FORMAT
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

module.exports = {
  getLesson7,
  formatLesson7
};




