const axios = require('axios');

// Your API Key
const API_KEY = 'AQ.Ab8RN6Ka6RP9zJUEwh3TZDsL51ti_VF3H04flx1dGs7ZhSgDJA';
const API_URL = 'https://api.notrack.ai/v1/chat/completions'; // Using NoTrack's standard endpoint structure as per instructions

async function solveHomework(questionText) {
    try {
        const response = await axios.post(API_URL, {
            model: 'notrack-uncensored',
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful math tutor. Solve the following problem step-by-step. Return only the final answer and the steps clearly.'
                },
                {
                    role: 'user',
                    content: questionText
                }
            ],
            api_key: API_KEY
        });

        // Adjust based on actual API response structure. 
        // Assuming standard OpenAI-compatible format:
        return response.data.choices[0].message.content;

    } catch (error) {
        console.error('❌ API Error:', error.response?.data || error.message);
        return 'Error solving problem.';
    }
}

module.exports = { solveHomework };
