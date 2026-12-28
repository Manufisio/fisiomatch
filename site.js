const mobileMenu = document.querySelector(".mobile-menu");

if (mobileMenu) {
  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.open = false;
    });
  });

  document.addEventListener("click", (event) => {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) {
      mobileMenu.open = false;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      mobileMenu.open = false;
    }
  });
}

/* Movimiento de la portada. Sin JS o con "reducir movimiento", la página se ve completa y quieta. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  // Muelle amortiguado: persigue el objetivo y se detiene solo al llegar.
  function spring(initial, render, stiffness = 110, damping = 17) {
    const value = [...initial];
    const speed = initial.map(() => 0);
    let target = [...initial];
    let frame = 0;
    let last = 0;

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      let moving = false;
      for (let i = 0; i < value.length; i += 1) {
        speed[i] += ((target[i] - value[i]) * stiffness - speed[i] * damping) * dt;
        value[i] += speed[i] * dt;
        if (Math.abs(target[i] - value[i]) > 0.001 || Math.abs(speed[i]) > 0.001) moving = true;
        else value[i] = target[i];
      }
      render(value);
      frame = moving ? requestAnimationFrame(tick) : 0;
    }

    return (next) => {
      target = next;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
  }

  const onMouse = (element, type, handler) =>
    element.addEventListener(type, (event) => {
      if (event.pointerType === "mouse" && mouse.matches && !reduced.matches) handler(event);
    });

  // 1. Portada: las tarjetas miran al ratón y se acercan entre sí cuando llega a ellas.
  const stage = document.querySelector(".stage");
  if (stage) {
    const hero = stage.closest(".hero");
    const [fisio, centro, burst, chip, top, bottom] = [
      ".big.fisio", ".big.centro", ".burst", ".chip", ".lane-top", ".lane-bottom",
    ].map((selector) => stage.querySelector(selector));

    const move = spring([0, 0, 0], ([x, y, near]) => {
      const tilt = `rotateX(${-y * 7}deg) rotateY(${x * 9}deg)`;
      const lean = 3.5 - near * 2;
      fisio.style.transform = `perspective(900px) translate(${x * 9 + near * 5}px, ${y * 7}px) ${tilt} rotate(${-lean}deg)`;
      centro.style.transform = `perspective(900px) translate(${x * 9 - near * 5}px, ${y * 7}px) ${tilt} rotate(${lean}deg)`;
      burst.style.translate = `${x * 14}px ${y * 11}px`;
      burst.style.scale = 1 + near * 0.12;
      chip.style.translate = `${x * 16}px ${y * 12}px`;
      top.style.translate = `${-x * 16}px ${-y * 8}px`;
      bottom.style.translate = `${-x * 16}px ${-y * 8}px`;
    });

    onMouse(hero, "pointermove", (event) => {
      const box = stage.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      move([
        clamp(dx / (innerWidth / 2), -1, 1),
        clamp(dy / (box.height / 2), -1, 1),
        clamp(1.4 - Math.hypot(dx, dy) / 260, 0, 1),
      ]);
    });
    onMouse(hero, "pointerleave", () => move([0, 0, 0]));

    // El carrusel se para fuera de pantalla y con su botón.
    new IntersectionObserver(([entry]) => {
      stage.classList.toggle("offscreen", !entry.isIntersecting);
    }).observe(stage);

    const toggle = stage.querySelector(".stage-toggle");
    const syncToggle = () => { toggle.hidden = reduced.matches; };
    syncToggle();
    reduced.addEventListener("change", syncToggle);
    toggle.addEventListener("click", () => {
      const paused = stage.classList.toggle("paused");
      toggle.setAttribute("aria-label", paused ? "Reanudar la animación" : "Pausar la animación");
    });
  }

  // 2. Dos públicos: una luz del color de cada tarjeta sigue al ratón.
  document.querySelectorAll(".aud-card").forEach((card) => {
    onMouse(card, "pointermove", (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - box.left}px`);
      card.style.setProperty("--my", `${event.clientY - box.top}px`);
      card.classList.add("lit");
    });
    card.addEventListener("pointerleave", () => card.classList.remove("lit"));
  });

  // 3. Cierre: las dos mitades del logo encajan al acercarse al botón del formulario.
  const final = document.querySelector(".final");
  const mark = final && final.querySelector(".bigmark");
  if (mark) {
    const button = final.querySelector(".btn-primary");
    const left = mark.querySelector(".half-l");
    const right = mark.querySelector(".half-r");
    const tick = mark.querySelector(".tick");
    tick.style.transformOrigin = "50px 50px";

    const join = spring([1], ([amount]) => {
      const gap = (1 - amount) * 44;
      const shown = clamp((amount - 0.72) / 0.28, 0, 1);
      left.style.transform = `translateX(${-gap}px)`;
      right.style.transform = `translateX(${gap}px)`;
      tick.style.opacity = shown;
      tick.style.transform = `scale(${0.7 + shown * 0.3})`;
    }, 130, 19);

    const REST = 0.3;
    onMouse(final, "pointermove", (event) => {
      const box = button.getBoundingClientRect();
      const dx = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
      const dy = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);
      join([clamp(1 - (Math.hypot(dx, dy) - 12) / 420, REST, 1)]);
    });
    onMouse(final, "pointerleave", () => join([REST]));
    button.addEventListener("focus", () => { if (!reduced.matches) join([1]); });

    // Separadas antes de verse. Con ratón esperan; en el móvil encajan al llegar.
    let seen = false;
    new IntersectionObserver(([entry]) => {
      if (reduced.matches) { join([1]); return; }
      if (!entry.isIntersecting) { if (!seen) join([REST]); return; }
      seen = true;
      if (!mouse.matches) join([1]);
    }, { threshold: 0.6 }).observe(mark);
  }

  // 4. Colaboraciones: la ficha se inclina hacia el ratón.
  const partners = document.querySelector(".partners");
  const partner = partners && partners.querySelector(".partner-card");
  if (partner) {
    const tilt = spring([0, 0, 0], ([x, y, on]) => {
      partner.style.transform =
        `perspective(1000px) translate(${x * 12}px, ${y * 8}px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) rotate(${2.5 - on * 2.5}deg)`;
    });
    onMouse(partners, "pointermove", (event) => {
      const box = partners.getBoundingClientRect();
      tilt([
        clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1),
        clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1),
        1,
      ]);
    });
    onMouse(partners, "pointerleave", () => tilt([0, 0, 0]));
  }
})();
