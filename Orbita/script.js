
/* =============================================
   ORBITA 1.1 - JAVASCRIPT
   Chat local com histórico, voz e layout responsivo
============================================= */


/* =============================================
   1. ELEMENTOS DO HTML
============================================= */

const telaInicial = document.getElementById("tela-inicial");
const telaChat = document.getElementById("tela-chat");

const botaoNovaConversa = document.querySelector(".btn-new-chat");
const campoMensagem = document.querySelector(".message-area textarea");
const botaoEnviar = document.querySelector(".send-button");
const areaMensagens = document.querySelector(".messages");
const tituloChat = document.getElementById("chat-title");

const listaConversas = document.getElementById("conversation-list");

const sidebar = document.querySelector(".sidebar");
const botaoRecolherSidebar = document.getElementById("toggle-sidebar");

const botaoMenuMobile = document.getElementById("mobile-menu-button");
const overlaySidebar = document.getElementById("sidebar-overlay");

const botaoConfiguracoes = document.getElementById("settings-button");
const modalConfiguracoes = document.getElementById("settings-modal");
const botaoFecharConfiguracoes = document.getElementById("close-settings");

const botaoBuscar = document.getElementById("search-button");
const areaBusca = document.getElementById("search-area");
const campoBusca = document.getElementById("search-input");

const botaoExplorar = document.getElementById("explore-button");
const modalExplorar = document.getElementById("explore-modal");
const botaoFecharExplorar = document.getElementById("close-explore");

const botoesExplorar = document.querySelectorAll(".explore-prompt");

const botaoMicrofone = document.getElementById("microphone-button");

const modalExcluir = document.getElementById("delete-modal");
const botaoCancelarExclusao = document.getElementById("cancel-delete");
const botaoConfirmarExclusao = document.getElementById("confirm-delete");


/* =============================================
   2. VARIÁVEIS DO SISTEMA
============================================= */

const CHAVE_STORAGE = "orbita_conversas";

let conversas = [];
let conversaAtual = null;
let contadorConversas = 1;
let conversaParaExcluir = null;


/* =============================================
   3. SALVAR E CARREGAR CONVERSAS
============================================= */

function salvarConversas() {

    try {
        localStorage.setItem(
            CHAVE_STORAGE,
            JSON.stringify(conversas)
        );
    } catch (erro) {
        console.error("Erro ao salvar conversas:", erro);
    }

}


function carregarConversas() {

    try {

        const dadosSalvos = localStorage.getItem(CHAVE_STORAGE);

        if (!dadosSalvos) {
            conversas = [];
            return;
        }

        const dados = JSON.parse(dadosSalvos);

        if (!Array.isArray(dados)) {
            conversas = [];
            return;
        }

        conversas = dados
            .filter(conversa =>
                conversa &&
                conversa.id !== undefined &&
                Array.isArray(conversa.mensagens)
            )
            .map(conversa => ({

                id: conversa.id,

                titulo: conversa.titulo || "Nova conversa",

                mensagens: conversa.mensagens
                    .filter(mensagem =>
                        mensagem &&
                        typeof mensagem.texto === "string" &&
                        (
                            mensagem.tipo === "user-message" ||
                            mensagem.tipo === "bot-message"
                        )
                    )

            }));

        const maioresIds = conversas
            .map(conversa => Number(conversa.id))
            .filter(id => Number.isFinite(id));

        contadorConversas = maioresIds.length
            ? Math.max(...maioresIds) + 1
            : 1;

    } catch (erro) {

        console.error("Erro ao carregar conversas:", erro);
        conversas = [];

    }

}


/* =============================================
   4. CONTROLE DAS TELAS
============================================= */

function mostrarTelaInicial() {

    telaInicial.style.display = "flex";
    telaChat.classList.remove("active");

    conversaAtual = null;

    campoMensagem.value = "";
    ajustarAlturaCampo();

    renderizarHistorico();

    fecharMenuMobile();

}


function mostrarTelaChat() {

    telaInicial.style.display = "none";
    telaChat.classList.add("active");

    fecharMenuMobile();

}


/* =============================================
   5. CRIAR MENSAGENS
============================================= */

function criarMensagem(texto, tipo) {

    const mensagem = document.createElement("div");

    mensagem.className = tipo;
    mensagem.textContent = texto;

    areaMensagens.appendChild(mensagem);

    rolarParaUltimaMensagem();

    return mensagem;

}


function rolarParaUltimaMensagem() {

    areaMensagens.scrollTop = areaMensagens.scrollHeight;

}


/* =============================================
   6. INDICADOR DE PENSAMENTO
============================================= */

function criarIndicadorPensamento() {

    const indicador = document.createElement("div");

    indicador.className = "thinking";
    indicador.setAttribute("role", "status");
    indicador.setAttribute("aria-label", "Orbita está pensando");

    indicador.innerHTML = `
        <div class="thinking-icon">
            <i class="fa-solid fa-atom"></i>
        </div>

        <div class="thinking-copy">

            <div class="thinking-title">
                Orbita está pensando
            </div>

            <div class="thinking-subtitle">
                Preparando uma resposta...
            </div>

            <div class="thinking-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>

        </div>
    `;

    areaMensagens.appendChild(indicador);

    rolarParaUltimaMensagem();

    return indicador;

}


/* =============================================
   7. HISTÓRICO DE CONVERSAS
============================================= */

function criarItemHistorico(conversa) {

    const item = document.createElement("div");

    item.className = "history-item";
    item.dataset.id = conversa.id;

    if (conversaAtual === conversa.id) {
        item.classList.add("active");
    }

    const texto = document.createElement("span");

    texto.textContent = conversa.titulo;

    const botaoExcluir = document.createElement("button");

    botaoExcluir.className = "delete-conversation";
    botaoExcluir.type = "button";
    botaoExcluir.title = "Excluir conversa";
    botaoExcluir.setAttribute("aria-label", "Excluir conversa");

    botaoExcluir.innerHTML = `
        <i class="fa-solid fa-trash"></i>
    `;

    item.appendChild(texto);
    item.appendChild(botaoExcluir);

    item.addEventListener("click", function(event) {

        if (event.target.closest(".delete-conversation")) {
            return;
        }

        abrirConversa(conversa.id);

    });

    botaoExcluir.addEventListener("click", function(event) {

        event.stopPropagation();

        excluirConversa(conversa.id);

    });

    return item;

}


function renderizarHistorico() {

    listaConversas.innerHTML = "";

    const pesquisa = campoBusca
        ? campoBusca.value.toLowerCase().trim()
        : "";

    const conversasFiltradas = conversas.filter(conversa =>
        conversa.titulo.toLowerCase().includes(pesquisa)
    );

    conversasFiltradas.forEach(conversa => {

        const item = criarItemHistorico(conversa);

        listaConversas.appendChild(item);

    });

}


/* =============================================
   8. CRIAR NOVA CONVERSA
============================================= */

function novaConversa() {

    const nova = {

        id: contadorConversas++,

        titulo: "Nova conversa",

        mensagens: []

    };

    conversas.unshift(nova);

    conversaAtual = nova.id;

    salvarConversas();

    areaMensagens.innerHTML = "";

    tituloChat.textContent = nova.titulo;

    mostrarTelaChat();

    renderizarHistorico();

    campoMensagem.focus();

}


/* =============================================
   9. ABRIR CONVERSA
============================================= */

function abrirConversa(id) {

    const conversa = conversas.find(item => item.id === id);

    if (!conversa) {
        return;
    }

    conversaAtual = id;

    tituloChat.textContent = conversa.titulo;

    areaMensagens.innerHTML = "";

    conversa.mensagens.forEach(mensagem => {

        criarMensagem(mensagem.texto, mensagem.tipo);

    });

    mostrarTelaChat();

    renderizarHistorico();

    rolarParaUltimaMensagem();

}


/* =============================================
   10. GERAR RESPOSTAS DO ORBITA
============================================= */

function gerarResposta(texto) {

    const pergunta = texto.toLowerCase();

    if (
        pergunta.includes("universo") ||
        pergunta.includes("planeta") ||
        pergunta.includes("espaço") ||
        pergunta.includes("astronomia")
    ) {

        return "O universo é formado por galáxias, estrelas, planetas, matéria e energia. Ele está em constante expansão e guarda muitos mistérios que a ciência continua investigando. 🌌";

    }

    if (
        pergunta.includes("tecnologia") ||
        pergunta.includes("computador") ||
        pergunta.includes("inteligência artificial")
    ) {

        return "A tecnologia transforma a maneira como vivemos, trabalhamos e aprendemos. A inteligência artificial, por exemplo, permite que sistemas analisem informações e auxiliem em diversas tarefas. 💻";

    }

    if (
        pergunta.includes("estudo") ||
        pergunta.includes("aprender") ||
        pergunta.includes("estudar")
    ) {

        return "Uma boa maneira de aprender é dividir o conteúdo em pequenas etapas, praticar com exemplos e revisar o que foi estudado. Posso ajudar você a organizar seus estudos! 📚";

    }

    if (
        pergunta.includes("olá") ||
        pergunta.includes("ola") ||
        pergunta.includes("oi") ||
        pergunta.includes("bom dia") ||
        pergunta.includes("boa tarde") ||
        pergunta.includes("boa noite")
    ) {

        return "Olá! Que bom ter você por aqui! Sou o Orbita, seu assistente virtual. Sobre o que vamos conversar hoje? 🚀";

    }

    return "Interessante! Estou aqui para ajudar você a explorar essa ideia. Podemos analisar o assunto, organizar as informações e descobrir novas possibilidades juntos. 🚀";

}


/* =============================================
   11. ENVIAR MENSAGEM
============================================= */

function enviarMensagem() {

    const texto = campoMensagem.value.trim();

    if (!texto) {
        return;
    }

    if (conversaAtual === null) {
        novaConversa();
    }

    const conversa = conversas.find(item =>
        item.id === conversaAtual
    );

    if (!conversa) {
        return;
    }

    const idDaConversa = conversa.id;

    conversa.mensagens.push({

        texto: texto,

        tipo: "user-message"

    });

    if (conversa.mensagens.length === 1) {

        conversa.titulo = texto.length > 35
            ? texto.substring(0, 35) + "..."
            : texto;

        tituloChat.textContent = conversa.titulo;

    }

    criarMensagem(texto, "user-message");

    campoMensagem.value = "";
    ajustarAlturaCampo();

    salvarConversas();

    renderizarHistorico();

    const indicador = criarIndicadorPensamento();

    const resposta = gerarResposta(texto);

    setTimeout(function() {

        indicador.remove();

        const conversaDestino = conversas.find(item =>
            item.id === idDaConversa
        );

        if (!conversaDestino) {
            return;
        }

        conversaDestino.mensagens.push({

            texto: resposta,

            tipo: "bot-message"

        });

        if (conversaAtual === idDaConversa) {

            criarMensagem(resposta, "bot-message");

        }

        salvarConversas();

    }, 1800);

}


/* =============================================
   12. EXCLUIR CONVERSA
============================================= */

function excluirConversa(id) {

    conversaParaExcluir = id;

    if (modalExcluir) {
        modalExcluir.style.display = "flex";
    }

}


function fecharModalExclusao() {

    modalExcluir.style.display = "none";

    conversaParaExcluir = null;

}


function confirmarExclusao() {

    if (conversaParaExcluir === null) {
        return;
    }

    const id = conversaParaExcluir;

    conversas = conversas.filter(conversa =>
        conversa.id !== id
    );

    salvarConversas();

    if (conversaAtual === id) {

        areaMensagens.innerHTML = "";

        mostrarTelaInicial();

    }

    fecharModalExclusao();

    renderizarHistorico();

}


/* =============================================
   13. BUSCAR CONVERSAS
============================================= */

if (botaoBuscar && areaBusca) {

    botaoBuscar.addEventListener("click", function() {

        areaBusca.classList.toggle("visible");

        if (areaBusca.classList.contains("visible")) {
            campoBusca.focus();
        } else {
            campoBusca.value = "";
            renderizarHistorico();
        }

    });

}


if (campoBusca) {

    campoBusca.addEventListener("input", function() {

        renderizarHistorico();

    });

}


/* =============================================
   14. MODAL EXPLORAR
============================================= */

if (botaoExplorar) {

    botaoExplorar.addEventListener("click", function() {

        modalExplorar.style.display = "flex";

    });

}


if (botaoFecharExplorar) {

    botaoFecharExplorar.addEventListener("click", function() {

        modalExplorar.style.display = "none";

    });

}


if (modalExplorar) {

    modalExplorar.addEventListener("click", function(event) {

        if (event.target === modalExplorar) {
            modalExplorar.style.display = "none";
        }

    });

}


botoesExplorar.forEach(botao => {

    botao.addEventListener("click", function() {

        const pergunta = botao.dataset.prompt;

        modalExplorar.style.display = "none";

        campoMensagem.value = pergunta;

        enviarMensagem();

    });

});


/* =============================================
   15. MODAL CONFIGURAÇÕES
============================================= */

if (botaoConfiguracoes) {

    botaoConfiguracoes.addEventListener("click", function() {

        modalConfiguracoes.style.display = "flex";

    });

}


if (botaoFecharConfiguracoes) {

    botaoFecharConfiguracoes.addEventListener("click", function() {

        modalConfiguracoes.style.display = "none";

    });

}


if (modalConfiguracoes) {

    modalConfiguracoes.addEventListener("click", function(event) {

        if (event.target === modalConfiguracoes) {
            modalConfiguracoes.style.display = "none";
        }

    });

}


/* =============================================
   16. RECOLHER BARRA LATERAL DESKTOP
============================================= */

if (botaoRecolherSidebar && sidebar) {

    botaoRecolherSidebar.addEventListener("click", function() {

        sidebar.classList.toggle("sidebar-recolhida");

    });

}


/* =============================================
   17. MENU MOBILE
============================================= */

function abrirMenuMobile() {

    if (!sidebar || !overlaySidebar) {
        return;
    }

    sidebar.classList.add("mobile-open");

    overlaySidebar.classList.add("visible");
    overlaySidebar.setAttribute("aria-hidden", "false");

    if (botaoMenuMobile) {

        botaoMenuMobile.setAttribute("aria-expanded", "true");

        botaoMenuMobile.innerHTML = `
            <i class="fa-solid fa-xmark"></i>
        `;

        botaoMenuMobile.setAttribute("aria-label", "Fechar menu");

    }

}


function fecharMenuMobile() {

    if (sidebar) {
        sidebar.classList.remove("mobile-open");
    }

    if (overlaySidebar) {

        overlaySidebar.classList.remove("visible");
        overlaySidebar.setAttribute("aria-hidden", "true");

    }

    if (botaoMenuMobile) {

        botaoMenuMobile.setAttribute("aria-expanded", "false");

        botaoMenuMobile.innerHTML = `
            <i class="fa-solid fa-bars"></i>
        `;

        botaoMenuMobile.setAttribute("aria-label", "Abrir menu");

    }

}


if (botaoMenuMobile) {

    botaoMenuMobile.addEventListener("click", function() {

        if (sidebar.classList.contains("mobile-open")) {
            fecharMenuMobile();
        } else {
            abrirMenuMobile();
        }

    });

}


if (overlaySidebar) {

    overlaySidebar.addEventListener("click", function() {

        fecharMenuMobile();

    });

}


window.addEventListener("resize", function() {

    if (window.innerWidth > 700) {
        fecharMenuMobile();
    }

});


/* =============================================
   18. MICROFONE E RECONHECIMENTO DE VOZ
============================================= */

if (botaoMicrofone) {

    botaoMicrofone.addEventListener("click", function() {

        const Reconhecimento =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!Reconhecimento) {

            alert("Seu navegador não oferece suporte ao reconhecimento de voz.");

            return;

        }

        const reconhecimento = new Reconhecimento();

        reconhecimento.lang = "pt-BR";
        reconhecimento.continuous = false;
        reconhecimento.interimResults = false;

        reconhecimento.onstart = function() {

            botaoMicrofone.style.color = "#6485ff";

        };

        reconhecimento.onresult = function(event) {

            const fala = event.results[0][0].transcript;

            campoMensagem.value = campoMensagem.value
                ? campoMensagem.value + " " + fala
                : fala;

            ajustarAlturaCampo();

            campoMensagem.focus();

        };

        reconhecimento.onerror = function(event) {

            console.error("Erro no reconhecimento de voz:", event.error);

        };

        reconhecimento.onend = function() {

            botaoMicrofone.style.color = "";

        };

        reconhecimento.start();

    });

}


/* =============================================
   19. EVENTOS DE ENVIO
============================================= */

if (botaoEnviar) {

    botaoEnviar.addEventListener("click", enviarMensagem);

}


if (campoMensagem) {

    campoMensagem.addEventListener("keydown", function(event) {

        if (event.key === "Enter" && !event.shiftKey) {

            event.preventDefault();

            enviarMensagem();

        }

    });

    campoMensagem.addEventListener("input", ajustarAlturaCampo);

}


function ajustarAlturaCampo() {

    if (!campoMensagem) {
        return;
    }

    campoMensagem.style.height = "auto";

    campoMensagem.style.height =
        Math.min(campoMensagem.scrollHeight, 140) + "px";

}


if (botaoNovaConversa) {

    botaoNovaConversa.addEventListener("click", novaConversa);

}


/* =============================================
   20. EVENTOS DO MODAL DE EXCLUSÃO
============================================= */

if (botaoCancelarExclusao) {

    botaoCancelarExclusao.addEventListener("click", function() {

        fecharModalExclusao();

    });

}


if (botaoConfirmarExclusao) {

    botaoConfirmarExclusao.addEventListener("click", confirmarExclusao);

}


if (modalExcluir) {

    modalExcluir.addEventListener("click", function(event) {

        if (event.target === modalExcluir) {
            fecharModalExclusao();
        }

    });

}


/* =============================================
   21. TECLA ESC PARA FECHAR JANELAS
============================================= */

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        if (modalConfiguracoes) {
            modalConfiguracoes.style.display = "none";
        }

        if (modalExplorar) {
            modalExplorar.style.display = "none";
        }

        if (modalExcluir) {
            fecharModalExclusao();
        }

        fecharMenuMobile();

    }

});


/* =============================================
   22. INICIALIZAÇÃO DO ORBITA
============================================= */

carregarConversas();

renderizarHistorico();

mostrarTelaInicial();

