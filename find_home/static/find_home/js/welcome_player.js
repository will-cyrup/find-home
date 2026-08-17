document.addEventListener("DOMContentLoaded", () => {
    const billySpeech = document.getElementById("billySpeech");
    const startButton = document.getElementById("startAdventureBtn");
    const allLinks = document.querySelectorAll("a");
    const messages = [
        { title: "Billy says:", text: "Great job! I’ll help when the path gets tricky." },
        { title: "Ready?", text: "Start on the Adventure Map and choose your first stage." },
        { title: "Coding tip:", text: "Plan your steps before your explorer moves." },
        { title: "You can do it!", text: "Every small step is a big win." }
    ];
    let currentMessage = 0;
    function setBillySpeech(message) {
        if (!billySpeech || !message) return;
        billySpeech.classList.add("speech-changing");
        setTimeout(() => {
            billySpeech.innerHTML = `<strong>${message.title}</strong><span>${message.text}</span>`;
            billySpeech.classList.remove("speech-changing");
        }, 180);
    }
    if (billySpeech) {
        setInterval(() => {
            currentMessage = (currentMessage + 1) % messages.length;
            setBillySpeech(messages[currentMessage]);
        }, 4300);
    }
    if (startButton) {
        startButton.addEventListener("mouseenter", () => {
            setBillySpeech({ title: "Let’s go!", text: "Press here to open your Adventure Map." });
        });
        startButton.addEventListener("mouseleave", () => setBillySpeech(messages[currentMessage]));
    }
    allLinks.forEach((link) => {
        link.addEventListener("click", () => {
            const href = link.getAttribute("href");
            if (!href || href === "#" || href.startsWith("#")) return;
            document.body.classList.add("page-leaving");
        });
    });
});
