/* ==========================================================================
   Secret Message Lock — Receiver Lock Box & Decryption Controller
   ========================================================================== */

(function () {
    "use strict";

    function initReceiverPage() {
        const { copyToClipboard, formatDateTime, formatRemaining, SoundFX } = window.SecretCommon;

        window.addEventListener("hashchange", () => window.location.reload());

        const lockBox = document.getElementById("lockBox");
        const vaultEmblem = document.getElementById("vaultEmblem");
        const subtitle = document.getElementById("receiverSubtitle");
        const expiryBadgeWrap = document.getElementById("expiryBadgeWrap");
        const expiryBadgeText = document.getElementById("expiryBadgeText");
        const unlockSection = document.getElementById("unlockSection");
        const unlockForm = document.getElementById("unlockForm");
        const keyInput = document.getElementById("receiverKeyInput");
        const unlockBtn = document.getElementById("unlockBtn");
        const errorBox = document.getElementById("receiverError");
        const revealedCard = document.getElementById("revealedCard");
        const revealedMessage = document.getElementById("revealedMessage");
        const unlockedTimestamp = document.getElementById("unlockedTimestamp");
        const copySecretBtn = document.getElementById("copySecretBtn");
        const terminalCard = document.getElementById("terminalStateCard");
        const terminalTitle = document.getElementById("terminalTitle");
        const terminalDesc = document.getElementById("terminalDesc");

        function showTerminalState(title, desc, emblem) {
            if (unlockSection) unlockSection.classList.add("hidden");
            if (expiryBadgeWrap) expiryBadgeWrap.classList.add("hidden");
            if (terminalTitle) terminalTitle.textContent = title;
            if (terminalDesc) terminalDesc.textContent = desc;
            if (terminalCard) terminalCard.classList.remove("hidden");
            if (lockBox) lockBox.classList.add("lockbox-disabled");
            if (vaultEmblem && emblem) vaultEmblem.textContent = emblem;
            if (subtitle) subtitle.textContent = title;
        }

        function triggerBoxShake() {
            if (!lockBox) return;
            lockBox.classList.remove("error-shake");
            void lockBox.offsetWidth;
            lockBox.classList.add("error-shake");
            setTimeout(() => {
                lockBox.classList.remove("error-shake");
            }, 650);
        }

        const rawHash = window.location.hash || "";
        const token = rawHash.replace(/^#/, "").trim();
        const meta = window.SecretCrypto.parseTokenMeta(token);

        if (!meta) {
            showTerminalState(
                "Invalid Secret Link",
                "This secret link is missing its encrypted payload or has been corrupted.",
                "⛔"
            );
            return;
        }

        if (meta.expiresAt > 0 && Date.now() > meta.expiresAt) {
            showTerminalState(
                "Secret Link Expired",
                "The expiration lifetime set by the sender has elapsed.",
                "⛔"
            );
            return;
        }

        const localState = window.SecretStorage.getLinkState(meta.id);
        if (localState.status === "used") {
            showTerminalState(
                "Message Already Opened",
                "This secret message was already unlocked in this browser.",
                "🔥"
            );
            return;
        }

        // Active waiting state
        if (unlockSection) unlockSection.classList.remove("hidden");
        if (meta.expiresAt > 0 && expiryBadgeWrap && expiryBadgeText) {
            expiryBadgeText.textContent = formatRemaining(meta.expiresAt);
            expiryBadgeWrap.classList.remove("hidden");
        }

        if (copySecretBtn) {
            copySecretBtn.addEventListener("click", () => {
                copyToClipboard(
                    revealedMessage ? revealedMessage.textContent : "",
                    "Secret message",
                    copySecretBtn
                );
            });
        }

        if (unlockForm) {
            unlockForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                SoundFX.unlockAudioContext();

                const submittedKey = keyInput ? keyInput.value.trim() : "";
                if (!submittedKey) {
                    if (errorBox) {
                        errorBox.textContent = "Please enter the secret key.";
                        errorBox.classList.remove("hidden");
                    }
                    triggerBoxShake();
                    SoundFX.playError();
                    return;
                }

                if (errorBox) errorBox.classList.add("hidden");
                if (unlockBtn) {
                    unlockBtn.disabled = true;
                    unlockBtn.textContent = "Decrypting...";
                }

                try {
                    const result = await window.SecretCrypto.decryptToken(token, submittedKey);
                    window.SecretStorage.recordLinkAttempt(meta.id, true);

                    SoundFX.playUnlock();
                    if (lockBox) lockBox.classList.add("unlocked");
                    if (vaultEmblem) vaultEmblem.textContent = "🔓";
                    if (subtitle) subtitle.textContent = "Message decrypted successfully";
                    if (expiryBadgeWrap) expiryBadgeWrap.classList.add("hidden");
                    if (unlockSection) unlockSection.classList.add("hidden");
                    if (revealedMessage) revealedMessage.textContent = result.message;
                    if (unlockedTimestamp) unlockedTimestamp.textContent = formatDateTime(Date.now());
                    if (revealedCard) revealedCard.classList.remove("hidden");
                } catch (err) {
                    SoundFX.playError();
                    triggerBoxShake();

                    if (err && err.code === "EXPIRED") {
                        showTerminalState(
                            "Secret Link Expired",
                            "The expiration lifetime set by the sender has elapsed.",
                            "⛔"
                        );
                        return;
                    }

                    window.SecretStorage.recordLinkAttempt(meta.id, false);
                    if (errorBox) {
                        errorBox.textContent = (err && err.message) || "Wrong key! Access denied.";
                        errorBox.classList.remove("hidden");
                    }
                    if (keyInput) {
                        keyInput.value = "";
                        keyInput.focus();
                    }
                } finally {
                    if (unlockBtn) {
                        unlockBtn.disabled = false;
                        unlockBtn.textContent = "Unlock Message";
                    }
                }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", initReceiverPage);
})();
