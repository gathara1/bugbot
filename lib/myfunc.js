
// ZERØX Utility Module
// Original base by DGXeon.
// Original attribution retained.
// Updated: ZERØX

'use strict';

const {
    proto,
    getContentType
} = require('@whiskeysockets/baileys');

const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const Crypto = require('crypto');
const axios = require('axios');
const moment = require('moment-timezone');
const { sizeFormatter } = require('human-readable');
const util = require('util');
const Jimp = require('jimp');

const BOT_TIMEZONE = process.env.BOT_TIMEZONE || 'Africa/Nairobi';

const unixTimestampSeconds = (date = new Date()) =>
    Math.floor(date.getTime() / 1000);

exports.unixTimestampSeconds = unixTimestampSeconds;

exports.generateMessageTag = (epoch) => {
    let tag = unixTimestampSeconds().toString();
    if (epoch) tag += '.--' + epoch;
    return tag;
};

exports.processTime = (timestamp, now = Date.now()) =>
    moment.duration(now - moment(timestamp * 1000)).asSeconds();

exports.getRandom = (ext = '') =>
    `${Crypto.randomBytes(8).toString('hex')}${ext}`;

exports.getBuffer = async (url, options = {}) => {
    try {
        const response = await axios({
            method: 'GET',
            url,
            headers: {
                DNT: '1',
                'Upgrade-Insecure-Requests': '1'
            },
            ...options,
            responseType: 'arraybuffer'
        });

        return Buffer.from(response.data);
    } catch (error) {
        throw new Error(`Failed to get buffer: ${error.message}`);
    }
};

exports.getImg = async (url, options = {}) =>
    exports.getBuffer(url, options);

exports.fetchJson = async (url, options = {}) => {
    try {
        const response = await axios({
            method: 'GET',
            url,
            headers: {
                'User-Agent': 'ZERØX WhatsApp Bot'
            },
            ...options
        });

        return response.data;
    } catch (error) {
        throw new Error(`Failed to fetch JSON: ${error.message}`);
    }
};

exports.runtime = (seconds) => {
    seconds = Math.max(0, Number(seconds) || 0);

    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    const parts = [];

    if (days) parts.push(`${days} day${days === 1 ? '' : 's'}`);
    if (hours) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
    if (minutes) parts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
    if (secs || parts.length === 0) {
        parts.push(`${secs} second${secs === 1 ? '' : 's'}`);
    }

    return parts.join(', ');
};

exports.clockString = (ms) => {
    const value = Number(ms);

    if (!Number.isFinite(value)) return '--:--:--';

    const totalSeconds = Math.floor(Math.max(0, value) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds]
        .map(value => String(value).padStart(2, '0'))
        .join(':');
};

exports.sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, Math.max(0, ms)));

exports.isUrl = (url = '') => {
    if (typeof url !== 'string') return null;

    return url.match(
        /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)/gi
    );
};

exports.getTime = (format, date) => {
    const value = date ? moment(date) : moment();

    return value
        .tz(BOT_TIMEZONE)
        .locale('en')
        .format(format);
};

exports.formatDate = (value, locale = 'en-KE') => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Invalid date';

    return date.toLocaleString(locale, {
        timeZone: BOT_TIMEZONE,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric'
    });
};

exports.tanggal = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Invalid date';

    const months = [
        'Januari', 'Februari', 'Maret', 'April',
        'Mei', 'Juni', 'Juli', 'Agustus',
        'September', 'Oktober', 'November', 'Desember'
    ];

    const days = [
        'Minggu', 'Senin', 'Selasa', 'Rabu',
        'Kamis', 'Jumat', 'Sabtu'
    ];

    return `${days[date.getDay()]}, ${date.getDate()} - ${months[date.getMonth()]} - ${date.getFullYear()}`;
};

exports.jam = (numer = new Date(), options = {}) => {
    const format = options.format || 'HH:mm';
    const timezone = options.timeZone || BOT_TIMEZONE;

    return moment(numer).tz(timezone).format(format);
};

exports.formatp = sizeFormatter({
    std: 'JEDEC',
    decimalPlaces: 2,
    keepTrailingZeroes: false,
    render: (literal, symbol) => `${literal} ${symbol}B`
});

exports.json = (value) =>
    JSON.stringify(value, null, 2);

function format(...args) {
    return util.format(...args);
}

exports.logic = (check, inp, out) => {
    if (!Array.isArray(inp) || !Array.isArray(out)) {
        throw new TypeError('Input and Output must be arrays');
    }

    if (inp.length !== out.length) {
        throw new Error('Input and Output must have same length');
    }

    for (let i = 0; i < inp.length; i++) {
        if (util.isDeepStrictEqual(check, inp[i])) {
            return out[i];
        }
    }

    return null;
};

exports.generateProfilePicture = async (buffer) => {
    const image = await Jimp.read(buffer);

    const width = image.getWidth();
    const height = image.getHeight();
    const side = Math.min(width, height);

    image.crop(
        Math.floor((width - side) / 2),
        Math.floor((height - side) / 2),
        side,
        side
    );

    const output = await image
        .scaleToFit(720, 720)
        .getBufferAsync(Jimp.MIME_JPEG);

    return {
        img: output,
        preview: output
    };
};

exports.bytesToSize = (bytes, decimals = 2) => {
    const value = Number(bytes);

    if (!Number.isFinite(value) || value < 0) return 'Invalid size';
    if (value === 0) return '0 Bytes';

    const k = 1024;
    const sizes = [
        'Bytes', 'KB', 'MB', 'GB', 'TB',
        'PB', 'EB', 'ZB', 'YB'
    ];

    const index = Math.min(
        Math.floor(Math.log(value) / Math.log(k)),
        sizes.length - 1
    );

    const precision = Math.max(0, decimals);

    return `${parseFloat((value / Math.pow(k, index)).toFixed(precision))} ${sizes[index]}`;
};

exports.getSizeMedia = async (input) => {
    let length;

    if (Buffer.isBuffer(input)) {
        length = input.length;
    } else if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
        const response = await axios.head(input, {
            timeout: 15000,
            maxRedirects: 5
        });

        length = Number(response.headers['content-length']);
    } else {
        throw new TypeError('Expected a URL or Buffer');
    }

    if (!Number.isFinite(length) || length < 0) {
        throw new Error('Media size is unavailable');
    }

    return exports.bytesToSize(length, 3);
};

exports.parseMention = (text = '') => {
    return [
        ...String(text).matchAll(/@([0-9]{5,16}|0)/g)
    ].map(match => `${match[1]}@s.whatsapp.net`);
};

exports.getGroupAdmins = (participants = []) => {
    return participants
        .filter(user =>
            user.admin === 'superadmin' || user.admin === 'admin'
        )
        .map(user => user.id);
};

/**
 * Serialize WhatsApp messages.
 * Original base by DGXeon.
 */
exports.smsg = (XeonBotInc, m, store) => {
    if (!m) return m;

    const M = proto.WebMessageInfo;

    if (m.key) {
        m.id = m.key.id || '';
        m.isBaileys = m.id.startsWith('BAE5') && m.id.length === 16;
        m.chat = m.key.remoteJid || '';
        m.fromMe = Boolean(m.key.fromMe);
        m.isGroup = m.chat.endsWith('@g.us');

        m.sender = XeonBotInc.decodeJid(
            (m.fromMe && XeonBotInc.user?.id) ||
            m.participant ||
            m.key.participant ||
            m.chat
        );

        if (m.isGroup) {
            m.participant = XeonBotInc.decodeJid(
                m.key.participant || ''
            );
        }
    }

    if (m.message) {
        m.mtype = getContentType(m.message);

        if (!m.mtype) return m;

        let messageContent = m.message[m.mtype];

        if (m.mtype === 'viewOnceMessage' ||
            m.mtype === 'viewOnceMessageV2') {
            const innerMessage = messageContent?.message;

            if (innerMessage) {
                m.mtype = getContentType(innerMessage);
                messageContent = innerMessage[m.mtype];
            }
        }

        m.msg = messageContent || {};

        m.body =
            m.message.conversation ||
            m.msg.caption ||
            m.msg.text ||
            m.msg.contentText ||
            m.msg.selectedDisplayText ||
            '';

        const contextInfo = m.msg.contextInfo || {};

        m.quoted = contextInfo.quotedMessage || null;
        m.mentionedJid = contextInfo.mentionedJid || [];

        if (m.quoted) {
            let type = getContentType(m.quoted);

            let quoted = m.quoted[type];

            if (type === 'productMessage') {
                type = getContentType(quoted);
                quoted = quoted?.[type];
            }

            if (typeof quoted === 'string') {
                quoted = { text: quoted };
            }

            m.quoted = quoted || {};
            m.quoted.mtype = type;
            m.quoted.id = contextInfo.stanzaId;
            m.quoted.chat = contextInfo.remoteJid || m.chat;

            m.quoted.isBaileys = m.quoted.id
                ? m.quoted.id.startsWith('BAE5') &&
                  m.quoted.id.length === 16
                : false;

            m.quoted.sender = XeonBotInc.decodeJid(
                contextInfo.participant || ''
            );

            m.quoted.fromMe =
                m.quoted.sender === XeonBotInc.user?.id;

            m.quoted.text =
                m.quoted.text ||
                m.quoted.caption ||
                m.quoted.conversation ||
                m.quoted.contentText ||
                m.quoted.selectedDisplayText ||
                m.quoted.title ||
                '';

            m.quoted.mentionedJid =
                contextInfo.mentionedJid || [];

            m.getQuotedObj = m.getQuotedMessage = async () => {
                if (!m.quoted.id || !store?.loadMessage) return false;

                const quotedMessage = await store.loadMessage(
                    m.chat,
                    m.quoted.id,
                    XeonBotInc
                );

                return exports.smsg(
                    XeonBotInc,
                    quotedMessage,
                    store
                );
            };

            const fakeObj = M.fromObject({
                key: {
                    remoteJid: m.quoted.chat,
                    fromMe: m.quoted.fromMe,
                    id: m.quoted.id
                },
                message: contextInfo.quotedMessage,
                ...(m.isGroup ? {
                    participant: m.quoted.sender
                } : {})
            });

            m.quoted.fakeObj = fakeObj;

            m.quoted.delete = () =>
                XeonBotInc.sendMessage(m.quoted.chat, {
                    delete: fakeObj.key
                });

            m.quoted.copyNForward = (
                jid,
                forceForward = false,
                options = {}
            ) => XeonBotInc.copyNForward(
                jid,
                fakeObj,
                forceForward,
                options
            );

            m.quoted.download = () =>
                XeonBotInc.downloadMediaMessage(m.quoted);
        }
    }

    m.text =
        m.body ||
        m.msg?.text ||
        m.msg?.caption ||
        m.msg?.contentText ||
        m.msg?.selectedDisplayText ||
        m.msg?.title ||
        '';

    if (m.msg?.url) {
        m.download = () =>
            XeonBotInc.downloadMediaMessage(m.msg);
    }

    /**
     * Reply to this message.
     */
    m.reply = (text, chatId = m.chat, options = {}) => {
        if (Buffer.isBuffer(text)) {
            return XeonBotInc.sendMedia(
                chatId,
                text,
                'file',
                '',
                m,
                options
            );
        }

        return XeonBotInc.sendText(
            chatId,
            String(text),
            m,
            options
        );
    };

    m.copy = () =>
        exports.smsg(
            XeonBotInc,
            M.fromObject(M.toObject(m)),
            store
        );

    m.copyNForward = (
        jid = m.chat,
        forceForward = false,
        options = {}
    ) => XeonBotInc.copyNForward(
        jid,
        m,
        forceForward,
        options
    );

    return m;
};

exports.reSize = async (buffer, width, height) => {
    const image = await Jimp.read(buffer);

    return image
        .resize(width, height)
        .getBufferAsync(Jimp.MIME_JPEG);
};

// Hot reload during development.
const file = require.resolve(__filename);

fs.watchFile(file, () => {
    fs.unwatchFile(file);
    console.log(chalk.redBright(`ZERØX utility updated: ${path.basename(file)}`));

    delete require.cache[file];
    require(file);
});
