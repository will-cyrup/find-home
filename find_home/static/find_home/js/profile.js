document.addEventListener("DOMContentLoaded", () => {
    const billySpeech = document.getElementById("billySpeech");
    const allLinks = document.querySelectorAll("a");

    const messages = [
        {
            title: "Billy says:",
            text: "Keep going! Every plan you build helps your brain grow."
        },
        {
            title: "Great work!",
            text: "Your profile remembers your stars, badges, and learning journey."
        },
        {
            title: "Coding power!",
            text: "Sequencing means putting your steps in the right order."
        },
        {
            title: "Ready?",
            text: "Continue your adventure when you are ready to play."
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
    addPageTransitions();
});
