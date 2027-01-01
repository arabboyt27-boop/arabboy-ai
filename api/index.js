const TOKEN = process.env.BOT_TOKEN;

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
    const text = message.text || '';

    let answer;

    if (text === '/start') {
      answer = `🚀 ARABBOY AI ga xush kelibsiz!

Men sizning universal sun'iy intellekt yordamchingizman.

🤖 AI yordamchi
🌐 Tarjimon
📚 Ta'lim
💻 Dasturlash`;
    } else {
      answer = `🤖 ARABBOY AI

Xabaringiz qabul qilindi:
${text}

Tez orada yangi xizmatlar ishga tushadi!`;
    }

    const response = await fetch(
      `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: answer
        })
      }
    );

    const result = await response.json();

    if (!result.ok) {
      console.error('Telegram xatosi:', result);
    }

    return res.status(200).send('OK');

  } catch (error) {
    console.error('Server xatosi:', error);
    return res.status(200).send('OK');
  }
};
