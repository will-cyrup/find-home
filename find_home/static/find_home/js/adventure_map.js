document.addEventListener("DOMContentLoaded", () => {
    const billySpeech = document.getElementById("billySpeech");
    const allLinks = document.querySelectorAll("a");

    const messages = [
        {
            title: "Hi Explorer!",
            text: "Let’s plan our journey! We’ll go step by step and help me find my way home."
        },
        {
            title: "Billy says:",
            text: "Start with Stage 1. Learn the path, then unlock new places."
        },
        {
            title: "Coding tip:",
            text: "A big journey is easier when you solve one small step at a time."
        },
        {
            title: "Ready?",
            text: "Tap Start Stage when you are ready to begin Level 1."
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
        }, 4600);
    }

    function addStageGuidance() {
        const stageOne = document.querySelector(".active-stage");
        const startStage = document.querySelector(".stage-start");

        if (stageOne) {
            stageOne.addEventListener("mouseenter", () => {
                setBillySpeech({
                    title: "Start here!",
                    text: "Stage 1 teaches you how to plan the path from School to Home."
                });
            });

            stageOne.addEventListener("mouseleave", () => {
                setBillySpeech(messages[currentMessage]);
            });
        }

        if (startStage) {
            startStage.addEventListener("focus", () => {
                setBillySpeech({
                    title: "Press here!",
                    text: "This button starts your first coding stage."
                });
            });
        }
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
    addStageGuidance();
    addPageTransitions();
});
