/* ==========================================================================
   Secret Message Lock — Auth & Sender Dashboard Controller
   ========================================================================== */

(function () {
    "use strict";

    function buildReceiveUrl(token) {
        const url = new URL("receive.html", window.location.href);
        url.hash = token;
        return url.toString();
    }

    function initIndexPage() {
        const { showToast, copyToClipboard, formatDateTime } = window.SecretCommon;

        const authView = document.getElementById("authView");
        const dashboardView = document.getElementById("dashboardView");

        // Auth elements
        const authTabs = document.querySelectorAll("[data-auth-tab]");
        const loginPanel = document.getElementById("loginPanel");
        const registerPanel = document.getElementById("registerPanel");
        const loginForm = document.getElementById("loginForm");
        const loginUsername = document.getElementById("loginUsername");
        const loginPassword = document.getElementById("loginPassword");
        const loginError = document.getElementById("loginError");
        const loginSubmitBtn = document.getElementById("loginSubmitBtn");

        const registerForm = document.getElementById("registerForm");
        const regUsername = document.getElementById("regUsername");
        const regPassword = document.getElementById("regPassword");
        const regConfirm = document.getElementById("regConfirmPassword");
        const registerError = document.getElementById("registerError");
        const registerSubmitBtn = document.getElementById("registerSubmitBtn");

        // Dashboard elements
        const currentUserBadge = document.getElementById("currentUserBadge");
        const logoutBtn = document.getElementById("logoutBtn");
        const messageInput = document.getElementById("messageInput");
        const charCounter = document.getElementById("charCounter");
        const keyInput = document.getElementById("keyInput");
        const generateKeyBtn = document.getElementById("generateKeyBtn");
        const copyKeyBtn = document.getElementById("copyKeyBtn");
        const expirySelect = document.getElementById("expirySelect");
        const createForm = document.getElementById("createMessageForm");
        const createBtn = document.getElementById("createMessageBtn");
        const createErrorBanner = document.getElementById("createErrorBanner");

        const createdResult = document.getElementById("createdResult");
        const createdMessageId = document.getElementById("createdMessageId");
        const createdReceiveUrl = document.getElementById("createdReceiveUrl");
        const copyLinkBtn = document.getElementById("copyLinkBtn");
        const openCreatedLinkBtn = document.getElementById("openCreatedLinkBtn");
        const createdSecretKey = document.getElementById("createdSecretKey");
        const copyCreatedKeyBtn = document.getElementById("copyCreatedKeyBtn");
        const copyBothBtn = document.getElementById("copyBothBtn");
        const shareCreatedBtn = document.getElementById("shareCreatedBtn");

        const refreshMessagesBtn = document.getElementById("refreshMessagesBtn");
        const messagesList = document.getElementById("messagesList");
        const filterButtons = document.querySelectorAll("[data-filter]");

        const statTotal = document.getElementById("statTotalMessages");
        const statActive = document.getElementById("statActiveMessages");
        const statOpened = document.getElementById("statOpenedMessages");
        const statExpired = document.getElementById("statExpiredMessages");

        let activeFilter = "all";
        let currentUsername = null;
        let lastRenderedSignature = "";

        function showAuthMode(mode) {
            authTabs.forEach((tab) => {
                const isActive = tab.dataset.authTab === mode;
                tab.classList.toggle("active", isActive);
                tab.setAttribute("aria-selected", isActive ? "true" : "false");
            });
            if (loginPanel) loginPanel.classList.toggle("hidden", mode !== "login");
            if (registerPanel) registerPanel.classList.toggle("hidden", mode !== "register");
            if (mode === "login" && loginUsername) loginUsername.focus();
            if (mode === "register" && regUsername) regUsername.focus();
        }

        function enterDashboard(username) {
            currentUsername = username;
            if (currentUserBadge) currentUserBadge.textContent = "👤 " + username;
            if (authView) authView.classList.add("hidden");
            if (dashboardView) dashboardView.classList.remove("hidden");
            lastRenderedSignature = "";
            renderDashboardList(true);
        }

        function exitToAuth() {
            currentUsername = null;
            window.SecretStorage.clearSession();
            if (dashboardView) dashboardView.classList.add("hidden");
            if (authView) authView.classList.remove("hidden");
            if (createdResult) createdResult.classList.add("hidden");
            if (loginPassword) loginPassword.value = "";
            if (loginError) loginError.classList.add("hidden");
            if (registerError) registerError.classList.add("hidden");
            showAuthMode("login");
        }

        authTabs.forEach((tab) => {
            tab.addEventListener("click", () => {
                showAuthMode(tab.dataset.authTab);
            });
        });

        document.querySelectorAll("[data-toggle-password]").forEach((toggleBtn) => {
            toggleBtn.addEventListener("click", () => {
                const input = document.getElementById(toggleBtn.dataset.togglePassword);
                if (!input) return;
                const isHidden = input.type === "password";
                input.type = isHidden ? "text" : "password";
                toggleBtn.textContent = isHidden ? "Hide" : "Show";
                toggleBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
            });
        });

        if (loginForm) {
            loginForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                if (loginError) loginError.classList.add("hidden");
                if (loginSubmitBtn) {
                    loginSubmitBtn.disabled = true;
                    loginSubmitBtn.textContent = "Signing In...";
                }
                try {
                    const user = await window.SecretStorage.authenticateAccount(
                        loginUsername ? loginUsername.value : "",
                        loginPassword ? loginPassword.value : ""
                    );
                    enterDashboard(user);
                    showToast(`Welcome back, ${user}!`);
                } catch (err) {
                    if (loginError) {
                        loginError.textContent = err.message || "Sign in failed.";
                        loginError.classList.remove("hidden");
                    }
                } finally {
                    if (loginSubmitBtn) {
                        loginSubmitBtn.disabled = false;
                        loginSubmitBtn.textContent = "Sign In";
                    }
                }
            });
        }

        if (registerForm) {
            registerForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                if (registerError) registerError.classList.add("hidden");

                const uname = regUsername ? regUsername.value.trim() : "";
                const pass = regPassword ? regPassword.value : "";
                const confirm = regConfirm ? regConfirm.value : "";

                if (pass !== confirm) {
                    if (registerError) {
                        registerError.textContent = "Passwords do not match.";
                        registerError.classList.remove("hidden");
                    }
                    return;
                }

                if (registerSubmitBtn) {
                    registerSubmitBtn.disabled = true;
                    registerSubmitBtn.textContent = "Creating Account...";
                }
                try {
                    const user = await window.SecretStorage.registerAccount(uname, pass);
                    enterDashboard(user);
                    showToast(`Account created! Signed in as ${user}.`);
                } catch (err) {
                    if (registerError) {
                        registerError.textContent = err.message || "Could not create account.";
                        registerError.classList.remove("hidden");
                    }
                } finally {
                    if (registerSubmitBtn) {
                        registerSubmitBtn.disabled = false;
                        registerSubmitBtn.textContent = "Create Account & Continue";
                    }
                }
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
                exitToAuth();
                showToast("Signed out.");
            });
        }

        if (messageInput && charCounter) {
            messageInput.addEventListener("input", () => {
                charCounter.textContent = `${messageInput.value.length.toLocaleString()} / 10,000`;
            });
        }

        if (generateKeyBtn) {
            generateKeyBtn.addEventListener("click", () => {
                const newKey = window.SecretCrypto.generateSecureKey();
                if (keyInput) keyInput.value = newKey;
                showToast("New secret key generated.");
            });
        }

        if (copyKeyBtn && keyInput) {
            copyKeyBtn.addEventListener("click", () => {
                const val = keyInput.value.trim();
                if (!val) {
                    showToast("Generate or enter a key first.");
                    return;
                }
                copyToClipboard(val, "Secret key", copyKeyBtn);
            });
        }

        if (copyLinkBtn && createdReceiveUrl) {
            copyLinkBtn.addEventListener("click", () => {
                copyToClipboard(createdReceiveUrl.value, "Receiver link", copyLinkBtn);
            });
        }

        if (copyCreatedKeyBtn && createdSecretKey) {
            copyCreatedKeyBtn.addEventListener("click", () => {
                copyToClipboard(createdSecretKey.value, "Secret key", copyCreatedKeyBtn);
            });
        }

        if (copyBothBtn && createdReceiveUrl && createdSecretKey) {
            copyBothBtn.addEventListener("click", () => {
                const bundle = `Secret Link: ${createdReceiveUrl.value}\nSecret Key: ${createdSecretKey.value}`;
                copyToClipboard(bundle, "Link and key", copyBothBtn);
            });
        }

        if (shareCreatedBtn && navigator.share && createdReceiveUrl && createdSecretKey) {
            shareCreatedBtn.classList.remove("hidden");
            shareCreatedBtn.addEventListener("click", async () => {
                try {
                    await navigator.share({
                        title: "Secret Message Lock",
                        text: `Open the secret link and enter this key: ${createdSecretKey.value}`,
                        url: createdReceiveUrl.value
                    });
                } catch (_err) {
                    // User cancelled share sheet
                }
            });
        }

        if (createForm) {
            createForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                if (!currentUsername) return;
                if (createErrorBanner) createErrorBanner.classList.add("hidden");

                const messageText = messageInput ? messageInput.value.trim() : "";
                let secretKey = keyInput ? keyInput.value.trim() : "";
                const expiryMinutes = expirySelect ? parseInt(expirySelect.value, 10) : 60;

                if (!messageText) {
                    if (createErrorBanner) {
                        createErrorBanner.textContent = "Please enter a secret message.";
                        createErrorBanner.classList.remove("hidden");
                    }
                    return;
                }

                if (!secretKey) {
                    secretKey = window.SecretCrypto.generateSecureKey();
                    if (keyInput) keyInput.value = secretKey;
                }

                if (createBtn) {
                    createBtn.disabled = true;
                    createBtn.textContent = "Encrypting...";
                }

                try {
                    const encrypted = await window.SecretCrypto.encryptMessage(
                        messageText,
                        secretKey,
                        expiryMinutes
                    );
                    const receiveUrl = buildReceiveUrl(encrypted.token);

                    window.SecretStorage.saveUserMessage(currentUsername, {
                        id: encrypted.id,
                        receiveUrl: receiveUrl,
                        key: secretKey,
                        createdAt: encrypted.createdAt,
                        expiresAt: encrypted.expiresAt
                    });

                    if (createdMessageId) createdMessageId.textContent = `ID: ${encrypted.id}`;
                    if (createdReceiveUrl) createdReceiveUrl.value = receiveUrl;
                    if (openCreatedLinkBtn) openCreatedLinkBtn.href = receiveUrl;
                    if (createdSecretKey) createdSecretKey.value = secretKey;
                    if (keyInput) keyInput.value = secretKey;
                    if (createdResult) createdResult.classList.remove("hidden");

                    if (messageInput) messageInput.value = "";
                    if (charCounter) charCounter.textContent = "0 / 10,000";

                    showToast("Encrypted link and key ready!");
                    renderDashboardList(true);
                } catch (err) {
                    if (createErrorBanner) {
                        createErrorBanner.textContent = err.message || "Encryption failed.";
                        createErrorBanner.classList.remove("hidden");
                    }
                } finally {
                    if (createBtn) {
                        createBtn.disabled = false;
                        createBtn.textContent = "🔒 Lock & Create Link";
                    }
                }
            });
        }

        function computeItemStatus(item) {
            const state = window.SecretStorage.getLinkState(item.id);
            const isExpired = item.expiresAt > 0 && Date.now() > item.expiresAt;
            if (state.status === "used") {
                return { status: "used", label: "Opened", tagClass: "tag tag-green", state: state };
            }
            if (isExpired) {
                return { status: "expired", label: "Expired", tagClass: "tag tag-red", state: state };
            }
            return { status: "active", label: "Active", tagClass: "tag tag-cyan", state: state };
        }

        function buildMessageCard(item, statusInfo) {
            const card = document.createElement("article");
            card.className = "msg-card";

            const top = document.createElement("div");
            top.className = "msg-card-top";

            const idGroup = document.createElement("div");
            idGroup.className = "msg-id-group";

            const idCode = document.createElement("span");
            idCode.className = "msg-id-code";
            idCode.textContent = item.id;

            const badge = document.createElement("span");
            badge.className = statusInfo.tagClass;
            badge.textContent = statusInfo.label;

            idGroup.appendChild(idCode);
            idGroup.appendChild(badge);

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "btn btn-outline btn-sm";
            removeBtn.textContent = "Delete";
            removeBtn.addEventListener("click", () => {
                window.SecretStorage.deleteUserMessage(currentUsername, item.id);
                renderDashboardList(true);
                showToast("Link removed from history.");
            });

            top.appendChild(idGroup);
            top.appendChild(removeBtn);
            card.appendChild(top);

            const urlRow = document.createElement("div");
            urlRow.className = "msg-url-row";

            const urlInput = document.createElement("input");
            urlInput.type = "text";
            urlInput.readOnly = true;
            urlInput.className = "cyber-input mono-input msg-url-input";
            urlInput.value = item.receiveUrl;

            const copyUrlBtn = document.createElement("button");
            copyUrlBtn.type = "button";
            copyUrlBtn.className = "btn btn-outline btn-sm";
            copyUrlBtn.textContent = "Copy Link";
            copyUrlBtn.addEventListener("click", () => {
                copyToClipboard(item.receiveUrl, "Receiver link", copyUrlBtn);
            });

            const openLink = document.createElement("a");
            openLink.href = item.receiveUrl;
            openLink.target = "_blank";
            openLink.rel = "noopener noreferrer";
            openLink.className = "btn btn-outline btn-sm";
            openLink.textContent = "Open";

            urlRow.appendChild(urlInput);
            urlRow.appendChild(copyUrlBtn);
            urlRow.appendChild(openLink);
            card.appendChild(urlRow);

            if (statusInfo.status === "active" && item.key) {
                const keyBox = document.createElement("div");
                keyBox.className = "active-key-box";

                const left = document.createElement("div");
                const lbl = document.createElement("span");
                lbl.className = "helper-text";
                lbl.textContent = "Key: ";
                const code = document.createElement("code");
                code.className = "key-display-code";
                code.textContent = item.key;
                left.appendChild(lbl);
                left.appendChild(code);

                const copyItemKeyBtn = document.createElement("button");
                copyItemKeyBtn.type = "button";
                copyItemKeyBtn.className = "btn btn-secondary btn-sm";
                copyItemKeyBtn.textContent = "Copy Key";
                copyItemKeyBtn.addEventListener("click", () => {
                    copyToClipboard(item.key, "Secret key", copyItemKeyBtn);
                });

                keyBox.appendChild(left);
                keyBox.appendChild(copyItemKeyBtn);
                card.appendChild(keyBox);
            }

            const meta = document.createElement("div");
            meta.className = "msg-meta";
            const createdSpan = document.createElement("span");
            createdSpan.textContent = `Created: ${formatDateTime(item.createdAt)}`;
            const expirySpan = document.createElement("span");
            expirySpan.textContent = item.expiresAt ? `Expires: ${formatDateTime(item.expiresAt)}` : "Expires: Never";
            meta.appendChild(createdSpan);
            meta.appendChild(expirySpan);

            const attempts = statusInfo.state.attempts || [];
            const wrongCount = attempts.filter((a) => !a.wasSuccessful).length;
            if (wrongCount > 0) {
                const errSpan = document.createElement("span");
                errSpan.textContent = `Local wrong attempts: ${wrongCount}`;
                meta.appendChild(errSpan);
            }
            card.appendChild(meta);

            return card;
        }

        function renderDashboardList(force) {
            if (!currentUsername || !messagesList) return;
            const rawItems = window.SecretStorage.getUserMessages(currentUsername);
            const enriched = rawItems.map((item) => ({
                item: item,
                info: computeItemStatus(item)
            }));

            const activeCount = enriched.filter((e) => e.info.status === "active").length;
            const openedCount = enriched.filter((e) => e.info.status === "used").length;
            const expiredCount = enriched.filter((e) => e.info.status === "expired").length;

            if (statTotal) statTotal.textContent = String(enriched.length);
            if (statActive) statActive.textContent = String(activeCount);
            if (statOpened) statOpened.textContent = String(openedCount);
            if (statExpired) statExpired.textContent = String(expiredCount);

            const filtered = activeFilter === "all"
                ? enriched
                : enriched.filter((e) => e.info.status === activeFilter);

            const signature = activeFilter + "|" + JSON.stringify(filtered.map((e) => ({
                id: e.item.id,
                st: e.info.status,
                att: (e.info.state.attempts || []).length
            })));

            if (!force && signature === lastRenderedSignature) {
                return;
            }
            lastRenderedSignature = signature;
            messagesList.replaceChildren();

            if (filtered.length === 0) {
                const empty = document.createElement("div");
                empty.className = "empty-state";
                empty.textContent = enriched.length === 0
                    ? "No secret links yet. Write a message on the left to create one."
                    : "No secret links match this filter.";
                messagesList.appendChild(empty);
                return;
            }

            filtered.forEach(({ item, info }) => {
                messagesList.appendChild(buildMessageCard(item, info));
            });
        }

        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                activeFilter = btn.dataset.filter || "all";
                filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
                renderDashboardList(true);
            });
        });

        if (refreshMessagesBtn) {
            refreshMessagesBtn.addEventListener("click", () => {
                renderDashboardList(true);
                showToast("Links refreshed.");
            });
        }

        window.addEventListener("storage", () => {
            if (currentUsername) renderDashboardList(false);
        });
        setInterval(() => {
            if (currentUsername) renderDashboardList(false);
        }, 2500);

        const existingSession = window.SecretStorage.getSession();
        if (existingSession) {
            enterDashboard(existingSession.username);
        } else {
            showAuthMode("login");
        }
    }

    document.addEventListener("DOMContentLoaded", initIndexPage);
})();
