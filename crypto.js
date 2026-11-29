/* ==========================================================================
   Secret Message Lock — Browser Web Crypto Engine (AES-256-GCM + PBKDF2)
   ========================================================================== */

(function (global) {
    "use strict";

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    function assertCryptoAvailable() {
        if (!global.crypto || !global.crypto.getRandomValues) {
            throw new Error("Secure random generator is unavailable in this browser.");
        }
        if (!global.crypto.subtle) {
            throw new Error(
                "Web Crypto requires HTTPS (such as GitHub Pages) or localhost. Please open this site over HTTPS or localhost."
            );
        }
    }

    function toBase64Url(bytes) {
        let binary = "";
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    function fromBase64Url(str) {
        const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
        const binary = atob(padded);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    function randomBytes(length) {
        const buf = new Uint8Array(length);
        global.crypto.getRandomValues(buf);
        return buf;
    }

    function bytesToHexUpper(bytes) {
        return Array.from(bytes, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
    }

    function generateSecureKey() {
        const p1 = bytesToHexUpper(randomBytes(2));
        const p2 = bytesToHexUpper(randomBytes(2));
        const p3 = bytesToHexUpper(randomBytes(2));
        return `SEC-${p1}-${p2}-${p3}`;
    }

    function generateId() {
        return toBase64Url(randomBytes(12));
    }

    async function deriveAesKey(secretText, saltBytes, iterations) {
        assertCryptoAvailable();
        const baseKey = await global.crypto.subtle.importKey(
            "raw",
            encoder.encode(secretText),
            "PBKDF2",
            false,
            ["deriveKey"]
        );
        return global.crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: saltBytes,
                iterations: iterations,
                hash: "SHA-256"
            },
            baseKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"]
        );
    }

    async function hashPassword(password, existingSaltB64) {
        assertCryptoAvailable();
        const saltBytes = existingSaltB64 ? fromBase64Url(existingSaltB64) : randomBytes(16);
        const baseKey = await global.crypto.subtle.importKey(
            "raw",
            encoder.encode(password),
            "PBKDF2",
            false,
            ["deriveBits"]
        );
        const bits = await global.crypto.subtle.deriveBits(
            {
                name: "PBKDF2",
                salt: saltBytes,
                iterations: 100000,
                hash: "SHA-256"
            },
            baseKey,
            256
        );
        return {
            salt: toBase64Url(saltBytes),
            hash: toBase64Url(new Uint8Array(bits))
        };
    }

    function constantTimeEqual(a, b) {
        if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
            return false;
        }
        let diff = 0;
        for (let i = 0; i < a.length; i++) {
            diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
        }
        return diff === 0;
    }

    async function encryptMessage(plaintext, secretKey, expiryMinutes) {
        assertCryptoAvailable();
        const id = generateId();
        const createdAt = Date.now();
        const mins = Number(expiryMinutes) || 0;
        const expiresAt = mins > 0 ? createdAt + Math.min(mins, 10080) * 60000 : 0;

        const meta = { v: 1, id: id, c: createdAt, e: expiresAt };
        const metaB64 = toBase64Url(encoder.encode(JSON.stringify(meta)));

        const salt = randomBytes(16);
        const iv = randomBytes(12);
        const aesKey = await deriveAesKey(secretKey, salt, 120000);

        const payloadBytes = encoder.encode(JSON.stringify({ msg: plaintext }));
        const cipherBuffer = await global.crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv: iv,
                additionalData: encoder.encode(metaB64)
            },
            aesKey,
            payloadBytes
        );

        const cipherBytes = new Uint8Array(cipherBuffer);
        const packed = new Uint8Array(salt.length + iv.length + cipherBytes.length);
        packed.set(salt, 0);
        packed.set(iv, salt.length);
        packed.set(cipherBytes, salt.length + iv.length);

        const token = `${metaB64}.${toBase64Url(packed)}`;
        return {
            id: id,
            createdAt: createdAt,
            expiresAt: expiresAt,
            token: token
        };
    }

    function parseTokenMeta(token) {
        if (!token || typeof token !== "string") return null;
        const clean = token.replace(/^#/, "").trim();
        const dotIdx = clean.indexOf(".");
        if (dotIdx <= 0) return null;

        const metaB64 = clean.slice(0, dotIdx);
        const cipherB64 = clean.slice(dotIdx + 1);
        if (!cipherB64) return null;

        try {
            const metaJson = decoder.decode(fromBase64Url(metaB64));
            const meta = JSON.parse(metaJson);
            if (!meta || meta.v !== 1 || typeof meta.id !== "string") return null;
            return {
                id: meta.id,
                createdAt: Number(meta.c) || 0,
                expiresAt: Number(meta.e) || 0,
                metaB64: metaB64,
                cipherB64: cipherB64
            };
        } catch (_err) {
            return null;
        }
    }

    async function decryptToken(token, secretKey) {
        assertCryptoAvailable();
        const parsed = parseTokenMeta(token);
        if (!parsed) {
            throw new Error("Invalid or corrupted secret link.");
        }

        if (parsed.expiresAt > 0 && Date.now() > parsed.expiresAt) {
            const err = new Error("This secret link has expired.");
            err.code = "EXPIRED";
            throw err;
        }

        const packed = fromBase64Url(parsed.cipherB64);
        if (packed.length <= 28) {
            throw new Error("Invalid encrypted payload.");
        }

        const salt = packed.slice(0, 16);
        const iv = packed.slice(16, 28);
        const cipherBytes = packed.slice(28);
        const aesKey = await deriveAesKey(secretKey, salt, 120000);

        let plainBuffer;
        try {
            plainBuffer = await global.crypto.subtle.decrypt(
                {
                    name: "AES-GCM",
                    iv: iv,
                    additionalData: encoder.encode(parsed.metaB64)
                },
                aesKey,
                cipherBytes
            );
        } catch (_err) {
            const err = new Error("Wrong key! Access denied. Please check your secret key and try again.");
            err.code = "WRONG_KEY";
            throw err;
        }

        const decoded = JSON.parse(decoder.decode(new Uint8Array(plainBuffer)));
        return {
            id: parsed.id,
            message: decoded.msg,
            createdAt: parsed.createdAt,
            expiresAt: parsed.expiresAt
        };
    }

    global.SecretCrypto = {
        generateSecureKey,
        hashPassword,
        constantTimeEqual,
        encryptMessage,
        parseTokenMeta,
        decryptToken
    };
})(window);
