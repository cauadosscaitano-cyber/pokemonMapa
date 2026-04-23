const game = document.getElementById("game");

const pokemons = [];
const plantas = [];
const obstaculos = [];

const MAX = 30;

const WIDTH = game.clientWidth;
const HEIGHT = game.clientHeight;

const SPEED = 1.5;
const VIEW = 140;
const ATTACK_DIST = 20;
const MAX_SPEED = 3;
const FORCE = 0.2;

const sprites = {
  predador: [
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/6.gif",
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/59.gif",
  ],
  presa: [
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/25.gif",
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/1.gif",
  ],
};

game.innerHTML = "";

const TILE_SIZE = 32;
const COLS = Math.floor(WIDTH / TILE_SIZE);
const ROWS = Math.floor(HEIGHT / TILE_SIZE);

const mapa = Array(ROWS)
  .fill()
  .map(() => Array(COLS).fill(0));

desenharMapa();

const tipos = ["fogo", "agua", "grama"];

function vantagem(a, b) {
  if (a === "fogo" && b === "grama") return 2;
  if (a === "agua" && b === "fogo") return 2;
  if (a === "grama" && b === "agua") return 2;
  return 1;
}

function posicaoValida() {
  let x, y;
  do {
    x = Math.random() * WIDTH;
    y = Math.random() * HEIGHT;
  } while (colisaoMapa(x, y));
  return { x, y };
}

function criarPokemon(tipoBase) {
  const el = document.createElement("img");
  el.classList.add("pokemon", tipoBase);
  el.src = sprites[tipoBase][Math.floor(Math.random() * 2)];

  const barra = document.createElement("div");
  barra.style.position = "absolute";
  barra.style.height = "5px";
  barra.style.background = "red";

  game.appendChild(el);
  game.appendChild(barra);

  const pos = posicaoValida();

  pokemons.push({
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    base: tipoBase,
    tipo: tipos[Math.floor(Math.random() * 3)],
    energia: 100,
    hp: 100,
    hpMax: 100,
    el,
    hpBar: barra,
    memoria: null,
    memTempo: 0,
    bleed: 0,
    alerta: null,
    alertaTempo: 0,
    nivel: 1,
    xp: 0,
    tempoVivo: 0,
    cooldown: 0,
    cooldownMax: 60,
    attacking: false,
    attackTimer: 0,
    attackWindup: 20,
    targetX: null,
    targetY: null,
    ultimoDano: 0,
  });
}

function novoDestino(p) {
  p.targetX = Math.random() * WIDTH;
  p.targetY = Math.random() * HEIGHT;
}

function desenharMapa() {
  mapa.forEach((linha, y) => {
    linha.forEach((tile, x) => {
      const el = document.createElement("div");
      el.style.position = "absolute";
      el.style.width = TILE_SIZE + "px";
      el.style.height = TILE_SIZE + "px";
      el.style.left = x * TILE_SIZE + "px";
      el.style.top = y * TILE_SIZE + "px";
      el.style.background = "#3cb043";
      game.appendChild(el);
    });
  });
}

function criarPlanta() {
  const el = document.createElement("div");
  el.style.width = "10px";
  el.style.height = "10px";
  el.style.background = "lime";
  el.style.position = "absolute";

  const pos = posicaoValida();
  el.style.left = pos.x + "px";
  el.style.top = pos.y + "px";

  game.appendChild(el);

  plantas.push({ x: pos.x, y: pos.y, el });
}

function criarObstaculo() {
  const el = document.createElement("div");
  el.style.width = "60px";
  el.style.height = "60px";
  el.style.background = "#555";
  el.style.position = "absolute";

  const x = Math.random() * WIDTH;
  const y = Math.random() * HEIGHT;

  el.style.left = x + "px";
  el.style.top = y + "px";

  game.appendChild(el);

  obstaculos.push({ x, y, size: 60 });
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function dir(dx, dy) {
  const d = Math.hypot(dx, dy);
  return d === 0 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
}

function colisaoMapa(x, y) {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  return !mapa[ty] || mapa[ty][tx] !== 0;
}

function aplicarKnockback(alvo, atacante) {
  const d = dir(alvo.x - atacante.x, alvo.y - atacante.y);

  alvo.vx += d.x * 4;
  alvo.vy += d.y * 4;
}

function atualizar(p) {
  let alvo = null;

  if (p.ultimoDano > 0) p.ultimoDano--;

  if (p.attacking) {
    p.attackTimer--;

    p.vx *= 0.5;
    p.vy *= 0.5;

    p.el.style.transform = "scale(1.2)";

    if (p.attackTimer <= 0) {
      if (p.target) {
        const bonusDano = 1 + p.nivel * 0.1;
        const dano = p.target.hpMax * (0.05 + Math.random() * 0.08) * bonusDano;

        p.target.hp -= dano * vantagem(p.tipo, p.target.tipo);
        p.target.ultimoDano = 60;

        aplicarKnockback(p.target, p);
        p.target.bleed += 0.3;
      }

      p.cooldown = p.cooldownMax;
      p.attacking = false;
      p.el.style.transform = "scale(1)";
    }
  }

  if (p.cooldown > 0) p.cooldown--;

  // HP BAR
  p.hpBar.style.left = p.x + "px";
  p.hpBar.style.top = p.y - 8 + "px";
  p.hpBar.style.width = 40 * (p.hp / p.hpMax) + "px";

  // PREDADOR
  if (p.base === "predador") {
    let menor = Infinity;

    pokemons.forEach((o) => {
      if (o.base === "presa") {
        const d = dist(p, o);
        if (d < menor && d < VIEW) {
          menor = d;
          alvo = o;
        }
      }
    });

    if (alvo) {
      p.memoria = alvo;
      p.memTempo = 200;

      const hpBaixo = p.hp < p.hpMax * 0.3;

      if (hpBaixo) {
        // fugir
        const d = dir(p.x - alvo.x, p.y - alvo.y);
        p.vx += d.x * SPEED * 1.8;
        p.vy += d.y * SPEED * 1.8;
      } else {
        // 🧠 CAÇA EM GRUPO (cercar)
        const angle = Math.atan2(p.y - alvo.y, p.x - alvo.x);

        // cada predador tenta um ângulo diferente
        const offset = (pokemons.indexOf(p) % 6) * (Math.PI / 3);

        const targetX = alvo.x + Math.cos(angle + offset) * 25;
        const targetY = alvo.y + Math.sin(angle + offset) * 25;

        const d = dir(targetX - p.x, targetY - p.y);

        p.vx += d.x * SPEED * 1.2;
        p.vy += d.y * SPEED * 1.2;

        // ataque
        if (alvo && menor < ATTACK_DIST && p.cooldown <= 0 && !p.attacking) {
          p.attacking = true;
          p.attackTimer = p.attackWindup;
          p.target = alvo;
        }
      }
    }

    // 🩸 sangramento
    if (p.bleed > 0) {
      p.hp -= p.bleed;
      p.bleed *= 0.98; // vai diminuindo aos poucos
    }

    // ⏳ tempo de vida
    p.tempoVivo++;

    // 🧬 EVOLUÇÃO automática com o tempo
    if (p.tempoVivo % 600 === 0) {
      // a cada ~10s
      p.nivel++;
    }

    // 💪 ganho de força com nível
    // 💪 ganho de força com nível
    const bonusDano = 1 + p.nivel * 0.1;
  }

  // PRESA
  if (p.base === "presa") {
    let perigo = null;
    let menor = Infinity;

    pokemons.forEach((o) => {
      if (o.base === "predador") {
        const d = dist(p, o);
        if (d < menor && d < VIEW) {
          menor = d;
          perigo = o;
        }
      }
    });

    if (perigo) {
      // marcar perigo para grupo
      pokemons.forEach((o) => {
        if (o.base === "presa" && dist(p, o) < 120) {
          o.alerta = perigo;
          o.alertaTempo = 120;
        }
      });

      const agressivo = perigo.hp < perigo.hpMax * 0.5;

      const d = dir(perigo.x - p.x, perigo.y - p.y);

      // movimento
      if (agressivo) {
        p.vx += d.x * 0.25;
        p.vy += d.y * 0.25;
      } else {
        // hit & run (chega devagar)
        p.vx += d.x * 0.1;
        p.vy += d.y * 0.1;
      }

      // ataque (SEMPRE possível)
      if (menor < 35 && p.cooldown <= 0) {
        const danoBase = perigo.hpMax * 0.04;
        const bonus = agressivo ? 1.8 : 1;

        perigo.hp -= danoBase * bonus * vantagem(p.tipo, perigo.tipo);
        perigo.ultimoDano = 60;

        aplicarKnockback(perigo, p);

        p.cooldown = agressivo ? 30 : 50;
      }
    }

    // GRUPO
    let vizinho = null;
    let menorGrupo = 50;

    pokemons.forEach((o) => {
      if (o !== p && o.base === p.base) {
        const d = dist(p, o);
        if (d < menorGrupo) {
          menorGrupo = d;
          vizinho = o;
        }
      }
    });

    if (p.alerta && p.alertaTempo > 0) {
      const d = dir(p.x - p.alerta.x, p.y - p.alerta.y);
      p.vx += d.x * SPEED;
      p.vy += d.y * SPEED;
      p.alertaTempo--;
    }

    if (vizinho) {
      p.vx += (vizinho.vx - p.vx) * 0.05;
      p.vy += (vizinho.vy - p.vy) * 0.05;
    }
  }

  // limitar velocidade
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > MAX_SPEED) {
    p.vx = (p.vx / speed) * MAX_SPEED;
    p.vy = (p.vy / speed) * MAX_SPEED;
  }

  // ❤️ REGEN (para TODOS: predador + presa)
  const tempoBase = 40 * 60;
  const tempoMin = 20 * 60;
  const regenTempo = Math.max(tempoMin, tempoBase - p.nivel * 120);
  const regen = p.hpMax / (regenTempo * 2);

  // detectar combate
  const emCombate = p.attacking || p.cooldown > 0 || p.ultimoDano > 0 || alvo;

  // só regenera fora de combate
  if (p.hp < p.hpMax && !emCombate) {
    p.hp += regen;
  }

  // atrito
  p.vx *= 0.85;
  p.vy *= 0.85;

  // fallback movimento
  const semObjetivo = !alvo && !p.attacking;

  if (semObjetivo) {
    explorar(p);
  }

  // movimento
  p.x += p.vx;
  p.y += p.vy;

  // impedir sair da tela
  if (p.x < 0) p.x = 0;
  if (p.y < 0) p.y = 0;
  if (p.x > WIDTH - 20) p.x = WIDTH - 20;
  if (p.y > HEIGHT - 20) p.y = HEIGHT - 20;

  // render
  p.el.style.left = p.x + "px";
  p.el.style.top = p.y + "px";

  // energia
  p.energia -= 0.02;

  if (p.energia < 100) {
    p.energia += 0.015;
  }

  // morte
  if (p.hp <= 0 || p.energia <= 0) {
    p.el.remove();
    p.hpBar.remove();
    pokemons.splice(pokemons.indexOf(p), 1);
  }
}

function explorar(p) {
  if (!p.targetX || dist(p, { x: p.targetX, y: p.targetY }) < 20) {
    novoDestino(p);
  }

  const d = dir(p.targetX - p.x, p.targetY - p.y);

  p.vx += d.x * 0.3;
  p.vy += d.y * 0.3;
}

function loop() {
  pokemons.forEach(atualizar);
  requestAnimationFrame(loop);
}

// INIT
for (let i = 0; i < 6; i++) criarPokemon("predador");
for (let i = 0; i < 12; i++) criarPokemon("presa");
for (let i = 0; i < 15; i++) criarPlanta();
for (let i = 0; i < 5; i++) criarObstaculo();

loop();
