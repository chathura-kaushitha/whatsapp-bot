require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { getAIResponse } = require('./ai_service');

// Create the WhatsApp client with local session storage
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-gpu',
            '--disable-dev-shm-usage',
            '--no-first-run',
            '--no-zygote',
            '--single-process'
        ],
    },
});

// Show QR code in terminal for scanning
client.on('qr', (qr) => {
    console.log('\n========================================');
    console.log('  SCAN THIS QR CODE WITH WHATSAPP APP  ');
    console.log('========================================\n');
    qrcode.generate(qr, { small: true });
});

// Bot is ready
client.on('ready', () => {
    console.log('\n✅ Ravanora WhatsApp Bot is READY and listening for messages!\n');
});

// Handle authentication failure
client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
});

// Handle disconnection
client.on('disconnected', (reason) => {
    console.log('⚠️  Bot disconnected:', reason);
});

// Handle incoming messages
client.on('message', async (message) => {
    // Ignore group messages and non-text messages
    if (message.isGroupMsg || !message.body) return;

    const sender = message.from;
    const userText = message.body.trim();

    console.log(`📩 Message from ${sender}: ${userText}`);

    // Show "typing..." indicator
    const chat = await message.getChat();
    await chat.sendStateTyping();

    try {
        // Get AI response
        const aiReply = await getAIResponse(sender, userText);

        // Send the reply
        await message.reply(aiReply);
        console.log(`✉️  Replied to ${sender}: ${aiReply}\n`);
    } catch (error) {
        console.error('Error sending message:', error);
        await message.reply('Sorry, something went wrong. Please try again.');
    }
});

// Start the bot
console.log('🚀 Starting Ravanora WhatsApp Bot...');
client.initialize();


