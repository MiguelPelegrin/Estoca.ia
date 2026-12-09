/* =========================================================
   Estoca | Lógica da tela de login
   ========================================================= */

// ---------- CONFIGURAÇÃO (edite aqui) ----------
const CONFIG = {
  // Endereço da rota de login do seu backend
  API_URL: "http://localhost:3000/api/auth/login",

  // Para onde ir depois de entrar
  REDIRECT_URL: "../estoque/estoque.html",

  // true  = simula o login sem backend (para testar o visual)
  // false = envia de verdade para a API_URL
  DEMO_MODE: true,
  DEMO_USER: { email: "admin@estoca.com", password: "123456" },

  // Tempo máximo de espera da API (ms)
  TIMEOUT_MS: 10000,

  // Proteção simples no navegador (a de verdade deve ser no backend)
  MAX_ATTEMPTS: 5,
  LOCK_SECONDS: 30,

  MIN_PASSWORD: 6,
  EMAIL_STORAGE_KEY: "estoca_email_lembrado",
};

// ---------- ELEMENTOS ----------
const form = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const rememberInput = document.getElementById("remember");
const submitBtn = document.getElementById("submitBtn");
const btnText = submitBtn.querySelector(".btn__text");
const formAlert = document.getElementById("formAlert");
const toggleBtn = document.getElementById("togglePassword");
const iconEye = document.getElementById("iconEye");
const iconEyeOff = document.getElementById("iconEyeOff");
const capsHint = document.getElementById("capsHint");
const card = document.querySelector(".card");

let tentativasFalhas = 0;
let bloqueado = false;
let timerBloqueio = null;

// ---------- UTILITÁRIOS ----------
document.getElementById("year").textContent = new Date().getFullYear();

function emailValido(valor) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor);
}

function setErroCampo(input, mensagem) {
  const campo = input.closest(".field");
  const spanErro = document.getElementById(input.id + "Error");
  campo.classList.toggle("has-error", Boolean(mensagem));
  spanErro.textContent = mensagem || "";
  input.setAttribute("aria-invalid", mensagem ? "true" : "false");
}

function mostrarAlerta(mensagem, tipo = "erro") {
  formAlert.className = "alert alert--" + tipo;
  formAlert.textContent = mensagem;
  formAlert.hidden = false;
}

function esconderAlerta() {
  formAlert.hidden = true;
  formAlert.textContent = "";
}

function tremerCard() {
  card.classList.remove("shake");
  void card.offsetWidth; // reinicia a animação
  card.classList.add("shake");
}

function setCarregando(carregando) {
  submitBtn.disabled = carregando || bloqueado;
  submitBtn.classList.toggle("is-loading", carregando);
  btnText.textContent = carregando ? "Entrando..." : "Entrar";
}

// ---------- LEMBRAR E-MAIL (nunca guarda a senha) ----------
function carregarEmailLembrado() {
  try {
    const salvo = localStorage.getItem(CONFIG.EMAIL_STORAGE_KEY);
    if (salvo) {
      emailInput.value = salvo;
      rememberInput.checked = true;
      passwordInput.focus();
      return;
    }
  } catch (_) {
    /* localStorage pode estar bloqueado, segue sem lembrar */
  }
  emailInput.focus();
}

function salvarEmailLembrado(email) {
  try {
    if (rememberInput.checked) {
      localStorage.setItem(CONFIG.EMAIL_STORAGE_KEY, email);
    } else {
      localStorage.removeItem(CONFIG.EMAIL_STORAGE_KEY);
    }
  } catch (_) {
    /* ignora */
  }
}

// ---------- MOSTRAR / ESCONDER SENHA ----------
toggleBtn.addEventListener("click", () => {
  const mostrando = passwordInput.type === "text";
  passwordInput.type = mostrando ? "password" : "text";
  iconEye.hidden = !mostrando;
  iconEyeOff.hidden = mostrando;
  toggleBtn.setAttribute("aria-pressed", String(!mostrando));
  toggleBtn.setAttribute("aria-label", mostrando ? "Mostrar senha" : "Esconder senha");
  passwordInput.focus();
});

// ---------- AVISO DE CAPS LOCK ----------
function verificarCapsLock(e) {
  if (typeof e.getModifierState === "function") {
    capsHint.hidden = !e.getModifierState("CapsLock");
  }
}
passwordInput.addEventListener("keydown", verificarCapsLock);
passwordInput.addEventListener("keyup", verificarCapsLock);
passwordInput.addEventListener("blur", () => (capsHint.hidden = true));

// ---------- VALIDAÇÃO ----------
function validarEmail() {
  const valor = emailInput.value.trim();
  if (!valor) {
    setErroCampo(emailInput, "Informe seu e-mail.");
    return false;
  }
  if (!emailValido(valor)) {
    setErroCampo(emailInput, "Digite um e-mail válido.");
    return false;
  }
  setErroCampo(emailInput, "");
  return true;
}

function validarSenha() {
  const valor = passwordInput.value;
  if (!valor) {
    setErroCampo(passwordInput, "Informe sua senha.");
    return false;
  }
  if (valor.length < CONFIG.MIN_PASSWORD) {
    setErroCampo(passwordInput, `A senha deve ter pelo menos ${CONFIG.MIN_PASSWORD} caracteres.`);
    return false;
  }
  setErroCampo(passwordInput, "");
  return true;
}

// Valida ao sair do campo e limpa o erro enquanto digita
emailInput.addEventListener("blur", () => emailInput.value && validarEmail());
passwordInput.addEventListener("blur", () => passwordInput.value && validarSenha());
emailInput.addEventListener("input", () => {
  if (emailInput.closest(".field").classList.contains("has-error")) validarEmail();
  esconderAlerta();
});
passwordInput.addEventListener("input", () => {
  if (passwordInput.closest(".field").classList.contains("has-error")) validarSenha();
  esconderAlerta();
});

// ---------- BLOQUEIO TEMPORÁRIO APÓS VÁRIAS FALHAS ----------
function bloquearTemporariamente() {
  bloqueado = true;
  let restante = CONFIG.LOCK_SECONDS;
  submitBtn.disabled = true;

  const atualizar = () => {
    mostrarAlerta(
      `Muitas tentativas incorretas. Tente novamente em ${restante}s.`,
      "aviso"
    );
    btnText.textContent = `Aguarde ${restante}s`;
  };

  atualizar();
  timerBloqueio = setInterval(() => {
    restante -= 1;
    if (restante <= 0) {
      clearInterval(timerBloqueio);
      bloqueado = false;
      tentativasFalhas = 0;
      submitBtn.disabled = false;
      btnText.textContent = "Entrar";
      esconderAlerta();
      return;
    }
    atualizar();
  }, 1000);
}

// ---------- CHAMADA AO BACKEND ----------
async function autenticar(email, senha) {
  // Modo demonstração (sem backend)
  if (CONFIG.DEMO_MODE) {
    await new Promise((r) => setTimeout(r, 900));
    if (email.toLowerCase() === CONFIG.DEMO_USER.email && senha === CONFIG.DEMO_USER.password) {
      return { ok: true };
    }
    return { ok: false, status: 401, message: "E-mail ou senha incorretos." };
  }

  // Modo real
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONFIG.TIMEOUT_MS);

  try {
    const resposta = await fetch(CONFIG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include", // permite o cookie de sessão (HttpOnly) vindo do backend
      body: JSON.stringify({ email, password: senha }),
      signal: controller.signal,
    });

    if (resposta.ok) return { ok: true };

    const corpo = await resposta.json().catch(() => ({}));
    let mensagem = corpo.message;

    if (!mensagem) {
      if (resposta.status === 401 || resposta.status === 400) mensagem = "E-mail ou senha incorretos.";
      else if (resposta.status === 429) mensagem = "Muitas tentativas. Aguarde um pouco e tente de novo.";
      else if (resposta.status >= 500) mensagem = "Erro no servidor. Tente novamente em instantes.";
      else mensagem = "Não foi possível entrar. Tente novamente.";
    }
    return { ok: false, status: resposta.status, message: mensagem };
  } catch (erro) {
    if (erro.name === "AbortError") {
      return { ok: false, status: 0, message: "O servidor demorou demais para responder." };
    }
    return { ok: false, status: 0, message: "Sem conexão com o servidor. Verifique sua internet." };
  } finally {
    clearTimeout(timeout);
  }
}

// ---------- ENVIO DO FORMULÁRIO ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (bloqueado) return;
  esconderAlerta();

  const emailOk = validarEmail();
  const senhaOk = validarSenha();

  if (!emailOk || !senhaOk) {
    tremerCard();
    (emailOk ? passwordInput : emailInput).focus();
    return;
  }

  const email = emailInput.value.trim();
  const senha = passwordInput.value;

  setCarregando(true);
  const resultado = await autenticar(email, senha);

  if (resultado.ok) {
    salvarEmailLembrado(email);
    mostrarAlerta("Login realizado! Redirecionando...", "sucesso");
    btnText.textContent = "Redirecionando...";
    submitBtn.classList.remove("is-loading");
    submitBtn.disabled = true;
    setTimeout(() => (window.location.href = CONFIG.REDIRECT_URL), 700);
    return;
  }

  // Falha
  setCarregando(false);
  tremerCard();
  passwordInput.value = "";
  passwordInput.focus();

  // Só conta como tentativa errada se o servidor respondeu "credenciais inválidas"
  if (resultado.status === 401 || resultado.status === 400) {
    tentativasFalhas += 1;
  }

  if (tentativasFalhas >= CONFIG.MAX_ATTEMPTS) {
    bloquearTemporariamente();
  } else {
    mostrarAlerta(resultado.message, "erro");
  }
});

// ---------- INÍCIO ----------
carregarEmailLembrado();

if (CONFIG.DEMO_MODE) {
  console.info(
    "%cEstoca (modo demonstração)",
    "font-weight:bold;color:#0f766e",
    `\nUse: ${CONFIG.DEMO_USER.email} / ${CONFIG.DEMO_USER.password}\nPara usar o backend real, mude DEMO_MODE para false em login.js.`
  );
}