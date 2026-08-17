document.addEventListener("DOMContentLoaded", () => {

    /* ---------- Hero Character Float ---------- */

    const hero = document.querySelector(".hero-characters");

    if (hero) {

        let direction = 1;

        setInterval(() => {

            direction *= -1;

            hero.animate([
                {
                    transform: `translateY(${direction * 6}px)`
                }
            ], {
                duration: 2800,
                fill: "forwards",
                easing: "ease-in-out"
            });

        }, 2800);

    }

    /* ---------- Speech Bubble Rotation ---------- */

    const speech = document.querySelector(".speech-bubble span");

    const messages = [

        "Let's find home together!",

        "Billy will help you learn!",

        "Coding is fun!",

        "Can you build a plan?",

        "Let's start our adventure!"

    ];

    let current = 0;

    if (speech) {

        setInterval(() => {

            current = (current + 1) % messages.length;

            speech.animate([
                {
                    opacity: 0
                },
                {
                    opacity: 1
                }
            ], {
                duration: 400
            });

            speech.textContent = messages[current];

        }, 4000);

    }

    /* ---------- Button Hover Glow ---------- */

    document.querySelectorAll(".welcome-actions a").forEach(button => {

        button.addEventListener("mouseenter", () => {

            button.animate([
                {
                    transform: "translateY(-4px) scale(1)"
                },
                {
                    transform: "translateY(-6px) scale(1.03)"
                }
            ], {
                duration: 180,
                fill: "forwards"
            });

        });

        button.addEventListener("mouseleave", () => {

            button.animate([
                {
                    transform: "translateY(0px) scale(1)"
                }
            ], {
                duration: 180,
                fill: "forwards"
            });

        });

    });

});
