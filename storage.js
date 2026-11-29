/* ==========================================================================
   Secret Message Lock — Browser LocalStorage Accounts & Link Tracker
   ========================================================================== */

(function (global) {
    "use strict";

    const KEYS = {
        USERS: "sml_users_v1",
        SESSION: "sml_session_v1",
        MESSAGES_PREFIX: "sml_messages_v1_",
        LINK_STATE_PREFIX: "sml_link_state_v1_"
    };

    function readJson(key, fallback) {
        try {
            const raw = global.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (_err) {
            return fallback;
        }
    }

    function writeJson(key, value) {
        try {
            global.localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (_err) {
            return false;
        }
    }

    function normalizeUsername(username) {
        return String(username || "").trim().toLowerCase();
    }

    async function registerAccount(username, password) {
        const cleanUser = String(username || "").trim();
        if (!/^[A-Za-z0-9_.-]{3,32}$/.test(cleanUser)) {
            throw new Error("Username must be 3-32 characters (letters, numbers, _, ., -).");
        }
        if (typeof password !== "string" || password.length < 6) {
            throw new Error("Password must be at least 6 characters long.");
        }

        const users = readJson(KEYS.USERS, {});
        const key = normalizeUsername(cleanUser);
        if (users[key]) {
            throw new Error("That username is already registered in this browser.");
        }

        const hashed = await global.SecretCrypto.hashPassword(password);
        users[key] = {
            username: cleanUser,
            salt: hashed.salt,
            hash: hashed.hash,
            createdAt: Date.now()
        };
        writeJson(KEYS.USERS, users);
        setSession(cleanUser);
        return cleanUser;
    }

    async function authenticateAccount(username, password) {
        const cleanUser = String(username || "").trim();
        if (!cleanUser || !password) {
            throw new Error("Please enter both username and password.");
        }

        const users = readJson(KEYS.USERS, {});
        const key = normalizeUsername(cleanUser);
        const user = users[key];

        if (!user) {
            throw new Error("Account not found in this browser. Please create an account first.");
        }

        const hashed = await global.SecretCrypto.hashPassword(password, user.salt);
        if (!global.SecretCrypto.constantTimeEqual(hashed.hash, user.hash)) {
            throw new Error("Incorrect password. Please try again.");
        }

        setSession(user.username);
        return user.username;
    }

    function setSession(username) {
        writeJson(KEYS.SESSION, {
            username: username,
            loggedInAt: Date.now()
        });
    }

    function getSession() {
        const sess = readJson(KEYS.SESSION, null);
        return sess && sess.username ? sess : null;
    }

    function clearSession() {
        try {
            global.localStorage.removeItem(KEYS.SESSION);
        } catch (_err) {
            // Ignore
        }
    }

    function saveUserMessage(username, record) {
        const key = KEYS.MESSAGES_PREFIX + normalizeUsername(username);
        const list = readJson(key, []);
        list.unshift(record);
        writeJson(key, list.slice(0, 50));
    }

    function getUserMessages(username) {
        const key = KEYS.MESSAGES_PREFIX + normalizeUsername(username);
        return readJson(key, []);
    }

    function deleteUserMessage(username, messageId) {
        const key = KEYS.MESSAGES_PREFIX + normalizeUsername(username);
        const list = readJson(key, []);
        const filtered = list.filter((item) => item.id !== messageId);
        writeJson(key, filtered);
    }

    function getLinkState(messageId) {
        if (!messageId) return { status: "active", attempts: [] };
        return readJson(KEYS.LINK_STATE_PREFIX + messageId, {
            status: "active",
            usedAt: null,
            attempts: []
        });
    }

    function recordLinkAttempt(messageId, wasSuccessful) {
        if (!messageId) return null;
        const state = getLinkState(messageId);
        const now = Date.now();
        state.attempts.unshift({
            wasSuccessful: Boolean(wasSuccessful),
            attemptedAt: now
        });
        state.attempts = state.attempts.slice(0, 20);
        if (wasSuccessful) {
            state.status = "used";
            state.usedAt = now;
        }
        writeJson(KEYS.LINK_STATE_PREFIX + messageId, state);
        return state;
    }

    global.SecretStorage = {
        registerAccount,
        authenticateAccount,
        getSession,
        clearSession,
        saveUserMessage,
        getUserMessages,
        deleteUserMessage,
        getLinkState,
        recordLinkAttempt
    };
})(window);
