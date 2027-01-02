



const GROQ_MODEL = "openai/gpt-oss-120b";
const CACHE_VERSION = "v5";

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
      `15 ta test o‘rniga ${lesson.tests.length} ta yaroqli test olindi.`
    );
  }

  return lesson;
}

// GROQ API SO‘ROVI VA 429 XATOSINI QAYTA URINISH
async function groqRequest(apiKey, messages) {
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
            max_tokens: 4500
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

          const retryAfter = Number(
            response.headers.get("retry-after")
          );

          if (
            Number.isFinite(retryAfter) &&
            retryAfter > 0
          ) {
            waitSeconds = Math.ceil(retryAfter) + 2;
          }

          if (waitSeconds > 35) {
            throw new Error(
              `Groq limiti band. ${waitSeconds} soniyadan keyin qayta urinib ko‘ring.`
            );
          }

          console.log(
            `Groq 429: ${waitSeconds} soniya kutilyapti.`
          );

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
        throw new Error(
          "AI javobi uzunlik chegarasida uzildi."
        );
      }

      return cleanJson(choice.message.content);

    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(
          "AI javob berishi uchun ajratilgan vaqt tugadi."
        );
      }

      throw error;

    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error("Groq API bilan bog‘lanib bo‘lmadi.");
}

// DARS VA 15 TA TEST YARATISH
async function generateLesson(apiKey, title, grade) {
  const prompt = `
Sen ARABBOY AI tarix platformasining professional tarix o‘qituvchisisan.

Sinf: ${grade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘zbek tilida, lotin yozuvida, kamida 700 so‘zli
batafsil, tushunarli va tarixiy jihatdan asoslangan dars yoz.

DARS TALABLARI:
1. Tarixiy sharoitni tushuntir.
2. Voqealarning sabablarini yorit.
3. Asosiy tarixiy voqealarni ketma-ket bayon qil.
4. Davlatlar va siyosiy jarayonlarni tushuntir.
5. Hukmdorlar va tarixiy shaxslarni yorit.
6. Hududiy o‘zgarishlarni tushuntir.
7. Iqtisodiy va madaniy hayotni yorit.
8. Natijalar va tarixiy ahamiyatini tushuntir.

Sanalarni, shaxslarni va voqealarni to‘qib chiqarma.
Noaniq ma’lumotni aniq fakt sifatida yozma.
Mavzuga aloqasiz ma’lumot qo‘shma.

TEST TALABLARI:
Aynan 15 ta test tuz.
Har bir savolda aynan 4 ta javob bo‘lsin.
c — to‘g‘ri javob indeksi: 0, 1, 2 yoki 3.

Testlar quyidagilarni qamrab olsin:
- Tarixiy voqealar va sabablar.
- Hukmdorlar va tarixiy shaxslar.
- Davlatlar va hududiy o‘zgarishlar.
- Muhim sanalar.
- Iqtisodiy va madaniy hayot.
- Tarixiy natijalar.

Savollar takrorlanmasin.
To‘g‘ri javoblar turli indekslarda bo‘lsin.
Barcha testlar darsdagi ma’lumotlarga asoslangan bo‘lsin.

FAQAT JSON qaytar:

{
  "title": "${title}",
  "text": "Kamida 700 so‘zli batafsil dars",
  "dates": [
    "Sana — tarixiy voqea"
  ],
  "people": [
    "Shaxs — tarixdagi o‘rni"
  ],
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

  const data = await groqRequest(apiKey, [
    {
      role: "system",
      content:
        "Sen professional tarix o‘qituvchisisan. Faqat to‘g‘ri JSON qaytar."
    },
    {
      role: "user",
      content: prompt
    }
  ]);

  return validateLesson(data, title);
}

// ASOSIY FUNKSIYA
async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY Vercel sozlamalarida topilmadi."
    );
  }

  const safeGrade = String(grade || "7-sinf");
  const safeTitle = String(title || "").trim();

  if (!safeTitle) {
    throw new Error("Dars mavzusi ko‘rsatilmagan.");
  }

  const cacheKey =
    `arabboy_lesson:${CACHE_VERSION}:${safeGrade}:${safeTitle}`;

  // AVVAL REDIS KESHINI TEKSHIRISH
  if (redis) {
    try {
      const saved = await redis.get(cacheKey);

      if (saved) {
        const savedData = typeof saved === "string"
          ? JSON.parse(saved)
          : saved;

        const cached = validateLesson(
          savedData,
          safeTitle
        );

        console.log("Dars Redis keshidan olindi.");
        return cached;
      }
    } catch (error) {
      console.error(
        "Keshni o‘qish xatosi:",
        error.message
      );
    }
  }

  console.log(
    "Yangi dars yaratilmoqda:",
    safeTitle
  );

  const lesson = await generateLesson(
    apiKey,
    safeTitle,
    safeGrade
  );

  // TAYYOR DARSNI REDISGA SAQLASH
  if (redis) {
    try {
      await redis.set(
        cacheKey,
        JSON.stringify(lesson)
      );

      console.log(
        "Dars va 15 ta test Redisga saqlandi."
      );
    } catch (error) {
      console.error(
        "Redis saqlash xatosi:",
        error.message
      );
    }
  }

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

// EKSPORT — API/INDEX.JS SHU FUNKSIYALARNI ISHLATADI
module.exports = {
  getLesson7,
  formatLesson7
};
