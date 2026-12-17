
'use strict';

/*
 * ZERØX QUOTE GENERATOR
 * Original implementation credit: AdrianTzy.
 * Maintained for the ZERØX WhatsApp Bot.
 */

const axios = require('axios');

const CONFIG = {
    api: 'https://quote-api.bokov68872.repl.co/generate',
    timeout: 30000,
    maxImageSize: 10 * 1024 * 1024,
    width: 512,
    height: 768,
    scale: 2,
    backgroundColor: '#FFFFFF'
};

/**
 * Validate quote input.
 */
function validateInput(text, name, avatarUrl) {
    if (typeof text !== 'string' || !text.trim()) {
        throw new TypeError('Quote text cannot be empty.');
    }

    if (typeof name !== 'string' || !name.trim()) {
        throw new TypeError('Display name cannot be empty.');
    }

    if (
        typeof avatarUrl !== 'string' ||
        !/^https?:\/\//i.test(avatarUrl)
    ) {
        throw new TypeError('A valid avatar URL is required.');
    }

    return {
        text: text.trim(),
        name: name.trim(),
        avatarUrl
    };
}

/**
 * Build quote API payload.
 */
function createPayload(text, name, avatarUrl) {
    return {
        type: 'quote',
        format: 'png',
        backgroundColor: CONFIG.backgroundColor,
        width: CONFIG.width,
        height: CONFIG.height,
        scale: CONFIG.scale,
        messages: [
            {
                entities: [],
                avatar: true,
                from: {
                    id: 1,
                    name,
                    photo: {
                        url: avatarUrl
                    }
                },
                text,
                replyMessage: {}
            }
        ]
    };
}

/**
 * Generate a WhatsApp quote image.
 *
 * @param {string} text Message content.
 * @param {string} name Display name.
 * @param {string} avatarUrl Profile image URL.
 * @returns {Promise<{status: string, creator: string, result: Buffer}>}
 */
async function quote(text, name, avatarUrl) {
    const input = validateInput(text, name, avatarUrl);
    const payload = createPayload(
        input.text,
        input.name,
        input.avatarUrl
    );

    try {
        const response = await axios.post(
            CONFIG.api,
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'ZERØX-WhatsApp-Bot'
                },
                timeout: CONFIG.timeout,
                maxContentLength: CONFIG.maxImageSize,
                maxBodyLength: CONFIG.maxImageSize
            }
        );

        const imageBase64 = response.data?.result?.image;

        if (
            typeof imageBase64 !== 'string' ||
            !imageBase64.trim()
        ) {
            throw new Error('API returned an invalid image response.');
        }

        const image = Buffer.from(imageBase64, 'base64');

        if (
            !image.length ||
            image.length > CONFIG.maxImageSize ||
            image.toString('hex', 0, 8) !== '89504e470d0a1a0a'
        ) {
            throw new Error('API did not return a valid PNG image.');
        }

        return {
            status: '200',
            creator: 'AdrianTzy',
            result: image
        };

    } catch (error) {
        console.error('[ZERØX QUOTE ERROR]', error.message);

        throw new Error(
            `Quote generation failed: ${error.message}`
        );
    }
}

/**
 * Export module.
 */
module.exports = {
    quote
};
