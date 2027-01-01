
const TOKEN = process.env.BOT_TOKEN;

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(200).send('ARABBOY AI ishlayapti!');
  }

  try {
    const message = req.body.message;

    if (message && message.chat) {
      const chatId = message.chat.id;
      const text = message.text || '';

      let answer = '';

      if (text === '/start') {
        answer = '🚀 ARABBOY AI ga xush kelibsiz!\n\nMen sizning universal AI yordamchingizman!';
      } else {
        answer = '🤖 ARABBOY AI: Sizning xabaringiz qabul qilindi!';
      }

      await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          chat_id: chatId,
          text: answer
        })
      });
    }

    return res.status(200).send('OK');
  } catch (error) {
    return res.status(500).send('Server xatosi');
  }
};
