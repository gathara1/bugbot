
'use strict';

// ZERØX Media & Network Utilities
// Original base by DGXeon.
// Original attribution retained.

const axios = require('axios');
const cheerio = require('cheerio');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const BodyForm = require('form-data');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { unlink, mkdir, readFile, writeFile } = require('fs').promises;

const execFileAsync = promisify(execFile);

const TEMP_DIR = path.join(__dirname, 'GlobalMedia', 'trash');
const MAX_DOWNLOAD_SIZE = 50 * 1024 * 1024;
const REQUEST_TIMEOUT = 20000;

const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

exports.sleep = sleep;

const request = async (url, options = {}) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
        throw new TypeError('A valid HTTP or HTTPS URL is required');
    }

    return axios({
        url,
        method: 'GET',
        timeout: REQUEST_TIMEOUT,
        maxRedirects: 5,
        maxContentLength: MAX_DOWNLOAD_SIZE,
        maxBodyLength: MAX_DOWNLOAD_SIZE,
        headers: {
            'User-Agent': 'ZERØX WhatsApp Bot',
            ...options.headers
        },
        ...options
    });
};

exports.fetchJson = async (url, options = {}) => {
    try {
        const response = await request(url, options);
        return response.data;
    } catch (error) {
        throw new Error(`ZERØX fetchJson: ${error.message}`);
    }
};

exports.fetchBuffer = async (url, options = {}) => {
    try {
        const response = await request(url, {
            ...options,
            responseType: 'arraybuffer'
        });

        return Buffer.from(response.data);
    } catch (error) {
        throw new Error(`ZERØX fetchBuffer: ${error.message}`);
    }
};

exports.fetchUrl = async (url, options = {}) => {
    try {
        const response = await request(url, options);
        return response.data;
    } catch (error) {
        throw new Error(`ZERØX fetchUrl: ${error.message}`);
    }
};

// Converts an animated WebP file using the local FFmpeg installation.
// This avoids depending on a third-party conversion website.
exports.webp2mp4File = async (inputPath) => {
    if (!fs.existsSync(inputPath)) {
        throw new Error('Input file not found');
    }

    await mkdir(TEMP_DIR, { recursive: true });

    const outputPath = path.join(
        TEMP_DIR,
        `${crypto.randomBytes(8).toString('hex')}.mp4`
    );

    try {
        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-movflags', 'faststart',
            '-pix_fmt', 'yuv420p',
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            outputPath
        ], {
            timeout: 60000,
            maxBuffer: 5 * 1024 * 1024
        });

        const result = await readFile(outputPath);

        return {
            status: true,
            message: 'Converted successfully by ZERØX',
            result
        };
    } catch (error) {
        throw new Error(`WebP conversion failed: ${error.message}`);
    } finally {
        await unlink(outputPath).catch(() => {});
    }
};

exports.WAVersion = async () => {
    try {
        const data = await exports.fetchUrl(
            'https://web.whatsapp.com/check-update?version=1&platform=web'
        );

        if (!data?.currentVersion) {
            throw new Error('WhatsApp version information unavailable');
        }

        return [
            data.currentVersion.replace(/\./g, ', ')
        ];
    } catch (error) {
        throw new Error(`WhatsApp version check failed: ${error.message}`);
    }
};

exports.getRandom = (ext = '') => {
    return `${crypto.randomBytes(8).toString('hex')}${ext}`;
};

exports.isUrl = (url = '') => {
    if (typeof url !== 'string') return null;

    return url.match(
        /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)/gi
    );
};

exports.isNumber = (number) => {
    if (
        typeof number !== 'number' &&
        typeof number !== 'string'
    ) {
        return false;
    }

    if (String(number).trim() === '') return false;

    return Number.isFinite(Number(number));
};

// Upload a local file to Telegra.ph.
// Only upload files you own or have permission to share.
exports.TelegraPh = async (filePath) => {
    if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
    }

    const form = new BodyForm();

    form.append('file', fs.createReadStream(filePath));

    try {
        const response = await axios.post(
            'https://telegra.ph/upload',
            form,
            {
                headers: form.getHeaders(),
                timeout: REQUEST_TIMEOUT,
                maxContentLength: MAX_DOWNLOAD_SIZE,
                maxBodyLength: MAX_DOWNLOAD_SIZE
            }
        );

        const uploadedFile = response.data?.[0]?.src;

        if (!uploadedFile) {
            throw new Error('Upload response was invalid');
        }

        return `https://telegra.ph${uploadedFile}`;
    } catch (error) {
        throw new Error(`Telegra.ph upload failed: ${error.message}`);
    }
};

// Convert a GIF buffer to MP4 using local FFmpeg.
exports.buffergif = async (image) => {
    if (!Buffer.isBuffer(image)) {
        throw new TypeError('Expected a GIF Buffer');
    }

    await mkdir(TEMP_DIR, { recursive: true });

    const filename = crypto.randomBytes(8).toString('hex');

    const inputPath = path.join(TEMP_DIR, `${filename}.gif`);
    const outputPath = path.join(TEMP_DIR, `${filename}.mp4`);

    try {
        await writeFile(inputPath, image);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-movflags', 'faststart',
            '-pix_fmt', 'yuv420p',
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            outputPath
        ], {
            timeout: 60000,
            maxBuffer: 5 * 1024 * 1024
        });

        return await readFile(outputPath);
    } catch (error) {
        throw new Error(`GIF conversion failed: ${error.message}`);
    } finally {
        await Promise.all([
            unlink(inputPath).catch(() => {}),
            unlink(outputPath).catch(() => {})
        ]);
    }
};
