


// ARABBOY AI — GROQ orqali 7–10-sinflar uchun tarix darslari

const GROQ_MODEL = "llama-3.3-70b-versatile";

function cleanJson(text) {
  let result = String(text || "").trim();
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

function validateLesson(data, title) {
  const lesson = {
    title: String(data.title || title),
    text: String(data.text || ""),
    dates: Array.isArray(data.dates) ? data.dates.map(String) : [],
    people: Array.isArray(data.people) ? data.people.map(String) : [],
    tests: Array.isArray(data.tests)
      ? data.tests.slice(0, 15).map(item => ({
          q: String(item.q || ""),
          a: Array.isArray(item.a) ? item.a.slice(0, 4).map(String) : [],
          c: Number(item.c)
        })).filter(item =>
          item.q && item.a.length === 4 &&
          Number.isInteger(item.c) && item.c >= 0 && item.c <= 3
        )
      : []
  };

  if (lesson.text.length < 500) {
    throw new Error("Dars matni yetarlicha batafsil emas.");
  }
  if (lesson.tests.length !== 15) {
    throw new Error("15 ta test to‘liq tayyorlanmadi.");
  }
  return lesson;
}

async function getLesson7(title, grade, redis) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY Vercel sozlamalarida topilmadi.");

  const safeGrade = String(grade || "7-sinf");
  const cacheKey = `arabboy_lesson:${safeGrade}:${title}`;

  if (redis) {
    try {
      const saved = await redis.get(cacheKey);
      if (saved) return typeof saved === "string" ? JSON.parse(saved) : saved;
    } catch (error) {
      console.error("Redis o‘qish xatosi:", error.message);
    }
  }

  const prompt = `
Sen ARABBOY AI tarix ta'lim platformasining professional tarix o‘qituvchisisan.
Sinf: ${safeGrade}
Fan: O‘zbekiston tarixi
Mavzu: ${title}

O‘zbek tilida, lotin yozuvida, sinf darajasiga mos, ilmiy asoslangan,
kamida 700 so‘zli batafsil dars tayyorla. Tarixiy sharoit, sabablar,
voqealar, natijalar, ahamiyat, shaxslar va atamalarni tushuntir.
Sanalarni to‘qib chiqarma. Oxirida aynan shu mavzudan 15 ta takrorlanmas
test tuz. Har birida 4 ta javob bo‘lsin. c — to‘g‘ri javob indeksi (0–3).
Faqat quyidagi JSON shaklini qaytar:

{
 "title":"Mavzu",
 "text":"Batafsil dars",
 "dates":["Sana — voqea"],
 "people":["Shaxs — tarixdagi o‘rni"],
 "tests":[
  {"q":"Savol","a":["A","B","C","D"],"c":0}
 ]
}
`;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: "system",
          content: "Sen professional O‘zbekiston tarixi o‘qituvchisisan. Faqat to‘g‘ri JSON qaytar."
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 7000
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Groq API xatosi:", response.status, errorText);
    throw new Error("Groq API xatosi (" + response.status + "): " + errorText.slice(0, 500));
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) throw new Error("Groq dars matnini qaytarmadi.");

  const lesson = validateLesson(cleanJson(content), title);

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
  let text = `📖 ${lesson.title}\n\n${lesson.text}\n\n`;
  if (lesson.dates.length) {
    text += "📅 MUHIM SANALAR\n\n";
    text += lesson.dates.map(item => "• " + item).join("\n") + "\n\n";
  }
  if (lesson.people.length) {
    text += "👤 TARIXIY SHAXSLAR\n\n";
    text += lesson.people.map(item => "• " + item).join("\n") + "\n\n";
  }
  text += `📝 Dars yakunlandi. Testlar soni: ${lesson.tests.length} ta.`;
  return text;
}

module.exports = { getLesson7, formatLesson7 };
