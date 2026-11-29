/* ==========================================================================
   Secret Message Lock — Shared UI Utilities & Web Audio Sound Effects
   ========================================================================== */

(function (global) {
    "use strict";

    function showToast(message) {
        const toast = document.getElementById("toast");
        if (!toast) return;
        toast.textContent = message;
        toast.classList.remove("hidden");
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => {
            toast.classList.add("hidden");
        }, 2600);
    }

    function flashButtonLabel(btn, tempLabel) {
        if (!btn) return;
        if (!btn.dataset.origText) {
            btn.dataset.origText = btn.textContent;
        }
        btn.textContent = tempLabel;
        clearTimeout(btn._flashTimer);
        btn._flashTimer = setTimeout(() => {
            btn.textContent = btn.dataset.origText;
        }, 1400);
    }

    async function copyToClipboard(text, label, triggerBtn) {
        if (!text) {
            showToast("Nothing to copy yet.");
            return false;
        }
        let copied = false;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                copied = true;
            } else {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.setAttribute("readonly", "");
                ta.style.position = "fixed";
                ta.style.top = "0";
                ta.style.left = "-9999px";
                ta.style.fontSize = "16px";
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                ta.setSelectionRange(0, text.length);
                copied = document.execCommand("copy");
                ta.remove();
            }
        } catch (_err) {
            copied = false;
        }

        if (copied) {
            flashButtonLabel(triggerBtn, "Copied ✓");
            showToast((label || "Text") + " copied to clipboard.");
        } else {
            showToast("Unable to copy automatically. Please select and copy.");
        }
        return copied;
    }

    function formatDateTime(ts) {
        if (!ts) return "Never";
        const dt = new Date(ts);
        if (Number.isNaN(dt.getTime())) return String(ts);
        return dt.toLocaleString(undefined, {
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function formatRemaining(expiresAt) {
        if (!expiresAt) return "No expiration";
        const diffMs = expiresAt - Date.now();
        if (diffMs <= 0) return "Expired";
        const mins = Math.ceil(diffMs / 60000);
        if (mins < 60) return `Expires in ${mins}m`;
        const hrs = Math.floor(mins / 60);
        const remMins = mins % 60;
        if (hrs < 24) return remMins ? `Expires in ${hrs}h ${remMins}m` : `Expires in ${hrs}h`;
        const days = Math.floor(hrs / 24);
        return `Expires in ${days}d`;
    }

    const SoundFX = {
        _ctx: null,

        getContext() {
            const AudioCtx = global.AudioContext || global.webkitAudioContext;
            if (!AudioCtx) return null;
            if (!this._ctx) {
                this._ctx = new AudioCtx();
            }
            if (this._ctx.state === "suspended") {
                this._ctx.resume().catch(() => {});
            }
            return this._ctx;
        },

        unlockAudioContext() {
            this.getContext();
        },

        playFile(url, fallbackFn) {
            try {
                const audio = new Audio(url);
                audio.volume = 0.65;
                let fellBack = false;
                const triggerFallback = () => {
                    if (fellBack) return;
                    fellBack = true;
                    fallbackFn();
                };
                audio.addEventListener("error", triggerFallback, { once: true });
                const playPromise = audio.play();
                if (playPromise && typeof playPromise.catch === "function") {
                    playPromise.catch(triggerFallback);
                }
            } catch (_err) {
                fallbackFn();
            }
        },

        synthUnlockChime() {
            const ctx = this.getContext();
            if (!ctx) return;
            const now = ctx.currentTime;
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, now + idx * 0.08);
                gain.gain.setValueAtTime(0.001, now + idx * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.08 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.42);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.08);
                osc.stop(now + idx * 0.08 + 0.45);
            });
        },

        synthErrorBuzzer() {
            const ctx = this.getContext();
            if (!ctx) return;
            const now = ctx.currentTime;
            [0, 0.2].forEach((offset) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(175, now + offset);
                osc.frequency.linearRampToValueAtTime(125, now + offset + 0.14);
                gain.gain.setValueAtTime(0.16, now + offset);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + offset);
                osc.stop(now + offset + 0.17);
            });
        },

        playUnlock() {
            this.playFile("sounds/unlock.wav", () => this.synthUnlockChime());
        },

        playError() {
            this.playFile("sounds/error.wav", () => this.synthErrorBuzzer());
        }
    };

    global.SecretCommon = {
        showToast,
        flashButtonLabel,
        copyToClipboard,
        formatDateTime,
        formatRemaining,
        SoundFX
    };
})(window);
