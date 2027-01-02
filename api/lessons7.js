


async function groqRequest(apiKey, messages) {
  const MAX_ATTEMPTS = 2;

  const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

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
            max_tokens: 4500
          }),
          signal: controller.signal
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        // Faqat 429 bo‘lsa qayta urinadi
        if (response.status === 429 && attempt < MAX_ATTEMPTS) {
          let waitSeconds = 20;

          // Groq javobidagi kutish vaqtini aniqlash
          const match = responseText.match(
            /try again in ([\d.]+)s/i
          );

          if (match) {
            waitSeconds = Math.ceil(Number(match[1])) + 2;
          }

          // Retry-After sarlavhasi bo‘lsa, undan foydalanish
          const retryAfter = Number(
            response.headers.get("retry-after")
          );

          if (Number.isFinite(retryAfter) && retryAfter > 0) {
            waitSeconds = Math.ceil(retryAfter) + 2;
          }

          // Juda uzoq kutish o‘rniga tushunarli xabar
          if (waitSeconds > 28) {
            throw new Error(
              `Groq limiti band. ${waitSeconds} soniyadan keyin qayta urinib ko‘ring.`
            );
          }

          console.log(
            `Groq 429. ${waitSeconds} soniya kutib qayta uriniladi.`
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
