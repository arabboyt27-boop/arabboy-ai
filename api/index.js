const TOKEN = process.env.BOT_TOKEN;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const { Redis } = require('@upstash/redis');
const redis = Redis.fromEnv();
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(200).send('ARABBOY AI ishlayapti!');
  }

  try {
    const message = req.body?.message;

    if (!message || !message.chat) {
      return res.status(200).send('OK');
    }

    const chatId = message.chat.id;
    const userText = message.text || '';

        let answer = '';

   if (userText === '🌐 Tarjimon') {
  answer = '🌐 TARJIMON\n\nTarjima qilinadigan tilni tanlang:';
} else if (userText === '/start') {
      answer = `🚀 ARABBOY AI ga xush kelibsiz!

Quyidagi xizmatlardan birini tanlang:

📚 Tarix va ta'lim
🌐 Tarjimon
🧮 Matematika
💻 Dasturlash
✍️ Referat va taqdimot

Istalgan savolingizni yozing!`;

    } else if (
      userText === '📚 Tarix va ta’lim' ||
      userText === 'Tarix va ta’lim'
    ) {
      answer = `📚 TARIX VA TA'LIM

Men sizga quyidagilarda yordam beraman:

1. Tarixiy mavzular
2. Referat va mustaqil ish
3. Test savollari
4. Darslarni tushuntirish
5. Taqdimot materiallari

Qaysi mavzu kerak? Yozib yuboring.`;

    } else if (!userText) {
      answer = 'Hozircha menga matnli xabar yuboring 😊';
    } else if (!GEMINI_KEY) {
      answer = 'AI kaliti topilmadi. Administrator sozlamalarni tekshirsin.';
    } else {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendChatAction`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: chatId,
    action: 'typing'
  })
});  const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: 'Sen ARABBOY AI nomli foydali, bilimdon va xushmuomala yordamchisan. Foydalanuvchiga o‘zbek tilida javob ber. Boshqa tilda so‘ralsa, o‘sha tilda javob ber.'
              }]
            },
           contents: [{
  parts: [{ text: userText }]
}],
generationConfig: {
  thinkingConfig: {
    thinkingLevel: "LOW"
  }
}
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Gemini xatosi:', data);
        answer = 'Kechirasiz, AI xizmatida vaqtinchalik xatolik yuz berdi.';
      } else {
        answer =
          data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || '')
            .join('')
            .trim() || 'Javob tayyorlashda xatolik yuz berdi.';
      }
    }

    const chunks = answer.match(/[\s\S]{1,4000}/g) || ['Javob yo‘q'];

    for (const chunk of chunks) {
      await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: chunk,
         reply_markup: userText === '/start' ? {
  keyboard: [
    ['📚 Tarix va ta’lim'],
    ['🌐 Tarjimon', '🧮 Matematika'],
    ['💻 Dasturlash'],
    ['✍️ Referat va taqdimot']
  ],
  resize_keyboard: true
} : userText === '🌐 Tarjimon' ? {
  keyboard: [
    ['🇺🇿 O‘zbekcha', '🇷🇺 Ruscha'],
    ['🇬🇧 Inglizcha', '🇰🇷 Koreyscha'],
    ['🇹🇷 Turkcha', '🇸🇦 Arabcha'],
    ['⬅️ Bosh menyu']
  ],
  resize_keyboard: true
} : undefined
        })
      });
    }

    return res.status(200).send('OK');

  } catch (error) {
    console.error('Server xatosi:', error);
    return res.status(200).send('OK');
  }
};
