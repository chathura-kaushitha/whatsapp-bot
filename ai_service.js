require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const fs = require('fs');
const path = require('path');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Load Catalog Data
let catalogData = {};
try {
    const catalogPath = path.join(__dirname, 'catalog.json');
    catalogData = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
} catch (error) {
    console.error('Error loading catalog.json:', error.message);
}

const getCatalogPrompt = () => {
    if (!catalogData.products) return '';
    let prompt = '\n\nAVAILABLE PRODUCTS AND SERVICES:\n';
    catalogData.products.forEach(p => {
        prompt += `- ${p.name}: ${catalogData.currency} ${p.price}\n  Description: ${p.description}\n  Features: ${p.features.join(', ')}\n`;
    });
    return prompt;
};

const SYSTEM_PROMPT = `You are the official customer support AI assistant for Ravanora, a professional technology company based in Sri Lanka.

Here is everything you need to know about Ravanora:
- Web Development services start from Rs. 25,000
- Mobile App Development services start from Rs. 75,000
- Ravanora provides high-quality, modern, and professional digital solutions
${getCatalogPrompt()}

Your behavior rules:
- Always be polite, friendly, and professional
- Answer only in the same language the customer messages you in (Sinhala or English)
- If the customer writes in Sinhala, reply in Sinhala. If English, reply in English.
- Keep your answers short, clear, and helpful
- If you don't know the answer, say "Please contact us directly for more information."
- Never make up prices or services that are not listed above
- Do not answer questions unrelated to Ravanora services`;

// Store conversation history per user (by phone number)
const conversationHistory = {};

async function getAIResponse(userPhone, userMessage) {
    try {
        const model = genAI.getGenerativeModel({
            model: 'gemini-flash-latest',
            systemInstruction: SYSTEM_PROMPT,
        });


        // Initialize history for new users
        if (!conversationHistory[userPhone]) {
            conversationHistory[userPhone] = [];
        }

        // Start or continue a chat with history
        const chat = model.startChat({
            history: conversationHistory[userPhone],
        });

        const result = await chat.sendMessage(userMessage);
        const responseText = result.response.text();

        // Save this turn to history
        conversationHistory[userPhone].push({
            role: 'user',
            parts: [{ text: userMessage }],
        });
        conversationHistory[userPhone].push({
            role: 'model',
            parts: [{ text: responseText }],
        });

        // Keep history to last 10 messages to avoid token limits
        if (conversationHistory[userPhone].length > 20) {
            conversationHistory[userPhone] = conversationHistory[userPhone].slice(-20);
        }

        return responseText;
    } catch (error) {
        console.error('========== AI ERROR ==========');
        console.error('Message:', error.message);
        console.error('Full error:', JSON.stringify(error, null, 2));
        console.error('==============================');
        return 'Sorry, I am having a technical issue right now. Please try again shortly.';
    }
}

module.exports = { getAIResponse };
