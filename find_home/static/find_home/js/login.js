document.addEventListener("DOMContentLoaded", () => {
    const billySpeech = document.getElementById("billySpeech");
    const loginForm = document.getElementById("loginForm");
    const loginButton = document.getElementById("loginButton");
    const allLinks = document.querySelectorAll("a");

    const messages = [
        {
            title: "Welcome back!",
            text: "Let’s continue your adventure."
        },
        {
            title: "Billy says:",
            text: "I’m happy to see you again, Explorer!"
        },
        {
            title: "Ready?",
            text: "Log in and we’ll keep helping your explorer find home."
        },
        {
            title: "Coding time!",
            text: "Small steps can lead to big wins."
        }
    ];

    let currentMessage = 0;

    function setBillySpeech(message) {
        if (!billySpeech || !message) {
            return;
        }

        billySpeech.classList.add("speech-changing");

        setTimeout(() => {
            billySpeech.innerHTML = `
                <strong>${message.title}</strong>
                <span>${message.text}</span>
            `;

            billySpeech.classList.remove("speech-changing");
        }, 180);
    }

    function rotateBillySpeech() {
        if (!billySpeech) {
            return;
        }

        setInterval(() => {
            currentMessage = (currentMessage + 1) % messages.length;
            setBillySpeech(messages[currentMessage]);
        }, 4300);
    }

    function addFormFeedback() {
        if (!loginForm || !loginButton) {
            return;
        }

        loginForm.addEventListener("submit", () => {
            loginButton.classList.add("is-loading");

            loginButton.innerHTML = `
                <span class="btn-icon">🚀</span>
                <span class="btn-text">Loading your adventure...</span>
            `;

            setBillySpeech({
                title: "Let’s go!",
                text: "I’m getting your adventure ready."
            });
        });
    }

    function addInputGuidance() {
        const inputs = document.querySelectorAll(".form-group input");

        inputs.forEach((input) => {
            input.addEventListener("focus", () => {
                const label = input.closest(".form-group")?.querySelector("label")?.textContent?.trim() || "";

                if (label.toLowerCase().includes("password")) {
                    setBillySpeech({
                        title: "Almost there!",
                        text: "Type your secret password to continue."
                    });
                } else {
                    setBillySpeech({
                        title: "Hi Explorer!",
                        text: "Type your explorer name here."
                    });
                }
            });

            input.addEventListener("blur", () => {
                setBillySpeech(messages[currentMessage]);
            });
        });
    }

    function addPageTransitions() {
        allLinks.forEach((link) => {
            link.addEventListener("click", () => {
                const href = link.getAttribute("href");

                if (!href || href === "#" || href.startsWith("#")) {
                    return;
                }

                document.body.classList.add("page-leaving");
            });
        });
    }

    rotateBillySpeech();
    addFormFeedback();
    addInputGuidance();
    addPageTransitions();
});
