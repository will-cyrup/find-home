document.addEventListener("DOMContentLoaded", () => {
    const billySpeech = document.getElementById("billySpeech");
    const startAdventureBtn = document.getElementById("startAdventureBtn");
    const allLinks = document.querySelectorAll("a");

    const messages = [
        {
            title: "Hi Explorer!",
            text: "I’m Billy! I’ll be your friend and helper on this adventure!"
        },
        {
            title: "Billy says:",
            text: "Build a plan, test it, and learn one step at a time."
        },
        {
            title: "Ready to code?",
            text: "Start with Stage 1 and help your explorer find Home."
        },
        {
            title: "Coding tip:",
            text: "A good plan is made from small clear steps."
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
        }, 4500);
    }

    function addButtonGuidance() {
        if (!startAdventureBtn) {
            return;
        }

        startAdventureBtn.addEventListener("mouseenter", () => {
            setBillySpeech({
                title: "Great choice!",
                text: "Press here to begin your coding adventure."
            });
        });

        startAdventureBtn.addEventListener("mouseleave", () => {
            setBillySpeech(messages[currentMessage]);
        });

        startAdventureBtn.addEventListener("focus", () => {
            setBillySpeech({
                title: "Start here!",
                text: "Billy is ready to guide you."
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
    addButtonGuidance();
    addPageTransitions();
});
