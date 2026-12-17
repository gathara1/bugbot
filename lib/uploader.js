
'use strict';

/*
 * ZERØX MEDIA UPLOADER
 *
 * Original base by DGXeon.
 * Original credits:
 * YouTube: @GlobalTechInfo
 * Telegram: https://t.me/GlobalTechInc
 * GitHub: @GlobalTechInfo
 *
 * Maintained and optimized for ZERØX.
 */

const axios = require('axios');
const BodyForm = require('form-data');
const { fromBuffer } = require('file-type');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const crypto = require('crypto');

const CONFIG = {
    timeout: 60000,
    maxFileSize: 50 * 1024 * 1024,
    userAgent: 'Mozilla/5.0 (compatible; ZEROXBot/1.0)'
};

function validateFile(filePath) {
    if (typeof filePath !== 'string' || !filePath.trim()) {
        throw new TypeError('A valid file path is required.');
    }

    if (!fs.existsSync(filePath)) {
        throw new Error('File not found.');
    }

    const stats = fs.statSync(filePath);

    if (!stats.isFile()) {
        throw new Error('The supplied path is not a file.');
    }

    if (stats.size > CONFIG.maxFileSize) {
        throw new Error('File exceeds the 50 MB upload limit.');
    }

    return stats;
}

function createFormHeaders(form) {
    return {
        ...form.getHeaders(),
        'User-Agent': CONFIG.userAgent
    };
}

/**
 * Upload a file to Telegraph.
 */
async function TelegraPh(filePath) {
    validateFile(filePath);

    const form = new BodyForm();

    form.append('file', fs.createReadStream(filePath));

    try {
        const response = await axios.post(
            'https://telegra.ph/upload',
            form,
            {
                headers: createFormHeaders(form),
                timeout: CONFIG.timeout,
                maxBodyLength: CONFIG.maxFileSize,
                maxContentLength: CONFIG.maxFileSize
            }
        );

        const uploadedPath = response.data?.[0]?.src;

        if (
            typeof uploadedPath !== 'string' ||
            !uploadedPath.startsWith('/')
        ) {
            throw new Error('Invalid Telegraph upload response.');
        }

        return `https://telegra.ph${uploadedPath}`;

    } catch (error) {
        throw new Error(`Telegraph upload failed: ${error.message}`);
    }
}

/**
 * Upload a file to Uguu.
 */
async function UploadFileUgu(filePath) {
    validateFile(filePath);

    const form = new BodyForm();

    form.append('files[]', fs.createReadStream(filePath));

    try {
        const response = await axios.post(
            'https://uguu.se/upload.php',
            form,
            {
                headers: createFormHeaders(form),
                timeout: CONFIG.timeout,
                maxBodyLength: CONFIG.maxFileSize,
                maxContentLength: CONFIG.maxFileSize
            }
        );

        const uploadedFile = response.data?.files?.[0];

        if (!uploadedFile) {
            throw new Error('Invalid Uguu upload response.');
        }

        return uploadedFile;

    } catch (error) {
        throw new Error(`Uguu upload failed: ${error.message}`);
    }
}

/**
 * Convert an animated WebP file to MP4 using EZGIF.
 */
async function webp2mp4File(filePath) {
    validateFile(filePath);

    const uploadForm = new BodyForm();

    uploadForm.append('new-image-url', '');
    uploadForm.append(
        'new-image',
        fs.createReadStream(filePath)
    );

    try {
        const uploadResponse = await axios.post(
            'https://s6.ezgif.com/webp-to-mp4',
            uploadForm,
            {
                headers: createFormHeaders(uploadForm),
                timeout: CONFIG.timeout,
                maxBodyLength: CONFIG.maxFileSize
            }
        );

        const $upload = cheerio.load(uploadResponse.data);
        const fileId = $upload('input[name="file"]').attr('value');

        if (!fileId) {
            throw new Error('EZGIF did not provide a conversion ID.');
        }

        const convertForm = new BodyForm();

        convertForm.append('file', fileId);
        convertForm.append('convert', 'Convert WebP to MP4!');

        const convertResponse = await axios.post(
            `https://ezgif.com/webp-to-mp4/${encodeURIComponent(fileId)}`,
            convertForm,
            {
                headers: createFormHeaders(convertForm),
                timeout: CONFIG.timeout,
                maxBodyLength: CONFIG.maxFileSize
            }
        );

        const $result = cheerio.load(convertResponse.data);

        const source = $result(
            'div#output > p.outfile > video > source'
        ).attr('src');

        if (!source) {
            throw new Error('EZGIF conversion did not return an MP4.');
        }

        const resultUrl = new URL(source, 'https://ezgif.com').href;

        if (resultUrl.startsWith('https://ezgif.com/')) {
            return {
                status: true,
                message: 'Created by ZERØX',
                result: resultUrl
            };
        }

        throw new Error('Unexpected conversion result URL.');

    } catch (error) {
        throw new Error(`WebP conversion failed: ${error.message}`);
    }
}

/**
 * Upload a buffer to FloNime.
 */
async function floNime(buffer, options = {}) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new TypeError('A valid non-empty Buffer is required.');
    }

    if (buffer.length > CONFIG.maxFileSize) {
        throw new Error('Buffer exceeds the 50 MB upload limit.');
    }

    const detected = await fromBuffer(buffer);
    const ext = detected?.ext || options.ext;

    if (
        typeof ext !== 'string' ||
        !/^[a-z0-9]{1,10}$/i.test(ext)
    ) {
        throw new Error('Could not determine a valid file extension.');
    }

    const filename = `zerox-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const form = new BodyForm();

    form.append('file', buffer, {
        filename,
        contentType: detected?.mime || 'application/octet-stream'
    });

    try {
        const response = await fetch(
            'https://flonime.my.id/upload',
            {
                method: 'POST',
                body: form,
                headers: form.getHeaders(),
                timeout: CONFIG.timeout,
                size: CONFIG.maxFileSize
            }
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (!result || typeof result !== 'object') {
            throw new Error('Invalid FloNime response.');
        }

        return result;

    } catch (error) {
        throw new Error(`FloNime upload failed: ${error.message}`);
    }
}

module.exports = {
    TelegraPh,
    UploadFileUgu,
    webp2mp4File,
    floNime
};
