document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("onboardingForm");
    const saveButton = document.getElementById("saveButton");
    const displayNameInput = document.getElementById("displayNameInput");
    const previewName = document.getElementById("previewName");
    const previewAvatar = document.getElementById("previewAvatar");
    const billyMessage = document.getElementById("billyMessage");
    const avatarCards = document.querySelectorAll("[data-avatar-card]");
    const skinCards = document.querySelectorAll(".skin-card");
    const allLinks = document.querySelectorAll("a");

    function setBillyMessage(text) {
        if (billyMessage) {
            billyMessage.textContent = text;
        }
    }

    function updatePreviewName() {
        if (!displayNameInput || !previewName) return;

        const name = displayNameInput.value.trim();

        if (name.length > 0) {
            previewName.textContent = `Hello ${name}!`;
            setBillyMessage(`Hi ${name}! I will remember your explorer choice for the adventure.`);
        } else {
            previewName.textContent = "Hello Explorer!";
            setBillyMessage("Type your name so Billy can greet you during your adventure.");
        }
    }

    function updateAvatarPreview(avatarType) {
        if (!previewAvatar) return;

        if (avatarType === "boy") {
            previewAvatar.src = previewAvatar.dataset.boySrc;
            setBillyMessage("Boy Explorer selected. Ready to code!");
        } else {
            previewAvatar.src = previewAvatar.dataset.girlSrc;
            setBillyMessage("Girl Explorer selected. Ready to explore!");
        }
    }

    avatarCards.forEach((card) => {
        const input = card.querySelector("input");
        if (!input) return;

        card.addEventListener("click", () => {
            avatarCards.forEach((item) => item.classList.remove("selected"));
            card.classList.add("selected");
            input.checked = true;
            updateAvatarPreview(input.value);
        });

        if (input.checked) {
            card.classList.add("selected");
            updateAvatarPreview(input.value);
        }
    });

    skinCards.forEach((card) => {
        const input = card.querySelector("input");
        if (!input) return;

        card.addEventListener("click", () => {
            input.checked = true;
            setBillyMessage("Colour saved. Your explorer is looking great!");
        });
    });

    if (displayNameInput) {
        displayNameInput.addEventListener("input", updatePreviewName);
        updatePreviewName();
    }

    if (form && saveButton) {
        form.addEventListener("submit", () => {
            saveButton.classList.add("is-saving");
            saveButton.innerHTML = `<span>🚀</span> Saving Explorer...`;
        });
    }

    allLinks.forEach((link) => {
        link.addEventListener("click", () => {
            const href = link.getAttribute("href");
            if (!href || href === "#" || href.startsWith("#")) return;
            document.body.classList.add("page-leaving");
        });
    });
});
