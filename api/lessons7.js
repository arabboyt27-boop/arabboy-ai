




const GROQ_MODEL = "openai/gpt-oss-120b";
const CACHE_VERSION = "v7";

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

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

    // Inglizcha testlarni aniqlash
    const englishWords =
      /\b(when|where|who|what|which|why|how|was|were|is|are|did|does|the|and|officially|proclaimed|established)\b/i;

    if (englishWords.test(q)) continue;

    // Ruscha kirill yozuvini aniqlash
    const russianLetters = /[А-Яа-яЁё]/;

    if (russianLetters.test(q)) continue;

    if (a.some(answer =>
      englishWords.test(answer) ||
      russianLetters.test(answer)
    )) continue;

    // O‘zbek lotin yozuviga xos belgilar yoki oddiy lotin
    if (!/[A-Za-zА-Яа-яЁё]/.test(q)) continue;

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

  if (lesson.tests.length !== 15) {
    throw new Error(
      `15 ta o‘zbekcha test o‘rniga ${lesson.tests.length} ta yaroqli test olindi.`
    );
  }

  return lesson;
}

// GROQ API
async function groqRequest(apiKey, messages, maxTokens = 3000) {
  const MAX_ATTEMPTS = 2;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      55000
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
          attempt < MAX_ATTEMPTS
        ) {
          let waitSeconds = 20;

          const match = responseText.match(
            /try again in ([\d.]+)s/i
          );

          if (match) {
            waitSeconds = Math.ceil(Number(match[1])) + 2;
          }

          if (waitSeconds > 35) {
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
        throw new Error("AI javobi uzunlik chegarasida uzildi.");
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
SEN FAQAT O‘ZBEK TILIDA YOZASAN.

Sinf: ${grade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘zbek tilida, lotin yozuvida, kamida 700 so‘zli
batafsil va tarixiy jihatdan ishonchli dars yoz.

Darsda tarixiy sharoit, sabablar, voqealar ketma-ketligi,
davlatlar, hukmdorlar, tarixiy shaxslar, muhim sanalar,
iqtisodiy va madaniy hayot, natijalar yoritilsin.

Sanalar va faktlarni to‘qib chiqarma.
Mavzuga aloqasiz ma’lumot qo‘shma.

FAQAT JSON qaytar:

{
  "title": "${title}",
  "text": "Batafsil o‘zbekcha dars",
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
          "Sen O‘zbekiston tarixi o‘qituvchisisan. Faqat o‘zbek tilida, lotin yozuvida javob ber."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    3000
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

// 15 TA O‘ZBEKCHA TEST YARATISH
async function generateTests(apiKey, title, grade, lessonText) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const prompt = `
SEN O‘ZBEKISTON TARIXI FANIDAN TEST TUZUVCHISAN.

ENG MUHIM QOIDA:
BARCHA SAVOLLAR VA JAVOBLAR FAQAT O‘ZBEK TILIDA,
LOTIN YOZUVIDA BO‘LISHI SHART.

INGLIZ TILIDA YOZISH TAQIQLANADI.
RUS TILIDA YOZISH TAQIQLANADI.

Noto‘g‘ri misol:
"When was the Turkestan General-Governorate officially proclaimed?"

To‘g‘ri misol:
"Turkiston general-gubernatorligi qachon rasman tashkil etilgan?"

Sinf: ${grade}
Mavzu: ${title}

DARS MATNI:
${lessonText.slice(0, 10000)}

AYNAN 15 TA TEST YARAT.

Har bir savolda:
- Savol o‘zbek tilida bo‘lsin.
- To‘rtta javob o‘zbek tilida bo‘lsin.
- c to‘g‘ri javob indeksi 0, 1, 2 yoki 3 bo‘lsin.
- Savollar takrorlanmasin.
- Tarixiy faktlar to‘g‘ri bo‘lsin.

Faqat quyidagi JSON shaklida javob ber:

{
  "tests": [
    {
      "q": "O‘zbek tilidagi savol",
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
            "Faqat o‘zbek tilida, lotin yozuvida test tuz. Inglizcha va ruscha so‘z ishlatma. JSON qaytar."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      2500
    );

    const tests = normalizeTests(data.tests);

    if (tests.length === 15) {
      return tests;
    }

    console.log(
      `O‘zbekcha testlar: ${tests.length}/15. Qayta urinish ${attempt}.`
    );
  }

  throw new Error(
    "AI 15 ta to‘liq o‘zbekcha test yaratolmadi. Keyinroq qayta urinib ko‘ring."
  );
}

// UMUMIY DARS YARATISH
async function generateLesson(apiKey, title, grade) {
  const lessonData = await generateLessonText(
    apiKey,
    title,
    grade
  );

  const tests = await generateTests(
    apiKey,
    title,
    grade,
    lessonData.text
  );

  return validateLesson(
    {
      ...lessonData,
      tests
    },
    title
  );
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

  const cacheKey =
    `arabboy_lesson:${CACHE_VERSION}:${safeGrade}:${safeTitle}`;

  if (redis) {
    try {
      const saved = await redis.get(cacheKey);

      if (saved) {
        const savedData =
          typeof saved === "string"
            ? JSON.parse(saved)
            : saved;

        return validateLesson(savedData, safeTitle);
      }
    } catch (error) {
      console.error("Kesh xatosi:", error.message);
    }
  }

  console.log("Yangi o‘zbekcha dars yaratilmoqda:", safeTitle);

  const lesson = await generateLesson(
    apiKey,
    safeTitle,
    safeGrade
  );

  if (redis) {
    try {
      await redis.set(
        cacheKey,
        JSON.stringify(lesson)
      );
    } catch (error) {
      console.error("Redis saqlash xatosi:", error.message);
    }
  }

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

// EKSPORT
module.exports = {
  getLesson7,
  formatLesson7
};
