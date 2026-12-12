
/* =============================================
   ORBITA 1.1 - JAVASCRIPT
   Chat com Microsoft Foundry, histórico,
   voz e layout responsivo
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
   ELEMENTOS DA CONEXÃO COM IA
============================================= */

const campoApiKey = document.getElementById("ai-api-key");
const botaoMostrarApiKey = document.getElementById("toggle-api-key");
const botaoConectarIA = document.getElementById("connect-ai");
const botaoDesconectarIA = document.getElementById("disconnect-ai");
const statusConexaoIA = document.getElementById("ai-connection-status");


/* =============================================
   2. VARIÁVEIS DO SISTEMA
============================================= */

const CHAVE_STORAGE = "orbita_conversas";

let conversas = [];
let conversaAtual = null;
let contadorConversas = 1;
let conversaParaExcluir = null;


/* =============================================
   CONFIGURAÇÕES DO MICROSOFT FOUNDRY
============================================= */

const ORBITA_ENDPOINT =
    "https://orbita.services.ai.azure.com/openai/v1";

const ORBITA_DEPLOYMENT = "gpt-4.1-mini";

// A chave permanece somente na memória durante a execução.
let chaveApiTemporaria = null;

// Impede o envio simultâneo de várias mensagens.
let enviandoMensagem = false;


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
   FUNÇÃO ORIGINAL PRESERVADA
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
   10.1. COMUNICAÇÃO COM MICROSOFT FOUNDRY
============================================= */

async function consultarOrbita(texto, historico = []) {

    if (!chaveApiTemporaria) {
        throw new Error(
            "Conecte o Orbita ao Microsoft Foundry nas configurações."
        );
    }

    // Converte o histórico do Orbita para o formato da API.
    const mensagens = historico.map(mensagem => ({

        role: mensagem.tipo === "user-message"
            ? "user"
            : "assistant",

        content: mensagem.texto

    }));

    // Acrescenta a mensagem atual.
    mensagens.push({

        role: "user",

        content: texto

    });

    const resposta = await fetch(
        `${ORBITA_ENDPOINT}/responses`,
        {

            method: "POST",

            headers: {

                "Content-Type": "application/json",

                "Authorization": `Bearer ${chaveApiTemporaria}`

            },

            body: JSON.stringify({

                model: ORBITA_DEPLOYMENT,

                input: mensagens

            })

        }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {

        const mensagemErro =
            dados.error?.message ||
            `Erro HTTP ${resposta.status}`;

        throw new Error(mensagemErro);

    }

    // Extrai o texto produzido pela IA.
    const textoResposta = (dados.output || [])

        .filter(item => item.type === "message")

        .flatMap(item => item.content || [])

        .filter(item => item.type === "output_text")

        .map(item => item.text)

        .join("\n");

    if (!textoResposta) {

        throw new Error(
            "A API respondeu, mas não retornou texto."
        );

    }

    return textoResposta;

}


/* =============================================
   10.2. ATUALIZAR STATUS DA CONEXÃO
============================================= */

function atualizarStatusIA(status, mensagem) {

    if (!statusConexaoIA) {
        return;
    }

    statusConexaoIA.className = "ai-connection-status";

    if (status) {
        statusConexaoIA.classList.add(status);
    }

    statusConexaoIA.innerHTML = `
        <i class="fa-solid fa-circle"></i>
        ${mensagem}
    `;

}


/* =============================================
   10.3. CONECTAR AO MICROSOFT FOUNDRY
============================================= */

async function conectarOrbita() {

    const chave = campoApiKey?.value.trim();

    if (!chave) {

        alert("Insira sua chave de API antes de conectar.");

        return;

    }

    if (botaoConectarIA) {
        botaoConectarIA.disabled = true;
    }

    atualizarStatusIA(
        "connecting",
        "Testando conexão..."
    );

    try {

        // A chave é armazenada somente na memória.
        chaveApiTemporaria = chave;

        // Teste real da comunicação com o modelo.
        await consultarOrbita(
            "Responda somente: Conexão realizada com sucesso."
        );

        atualizarStatusIA(
            "connected",
            "Conectado ao GPT-4.1 mini"
        );

        // Limpa o campo visual depois da conexão.
        if (campoApiKey) {
            campoApiKey.value = "";
        }

    } catch (erro) {

        // Se a conexão falhar, descarta a chave.
        chaveApiTemporaria = null;

        atualizarStatusIA(
            "",
            "Falha na conexão"
        );

        console.error(
            "Erro ao conectar com o Foundry:",
            erro
        );

        alert(
            "Não foi possível conectar ao Microsoft Foundry.\n\n" +
            erro.message +
            "\n\nVerifique a chave, a implantação e o acesso ao endpoint."
        );

    } finally {

        if (botaoConectarIA) {
            botaoConectarIA.disabled = false;
        }

    }

}


/* =============================================
   10.4. DESCONECTAR DO MICROSOFT FOUNDRY
============================================= */

function desconectarOrbita() {

    chaveApiTemporaria = null;

    if (campoApiKey) {
        campoApiKey.value = "";
    }

    atualizarStatusIA(
        "",
        "Desconectado"
    );

}


/* =============================================
   10.5. MOSTRAR OU OCULTAR CHAVE DE API
============================================= */

if (botaoMostrarApiKey && campoApiKey) {

    botaoMostrarApiKey.addEventListener("click", function() {

        const estaOculta = campoApiKey.type === "password";

        campoApiKey.type = estaOculta
            ? "text"
            : "password";

        botaoMostrarApiKey.innerHTML = estaOculta
            ? '<i class="fa-solid fa-eye-slash"></i>'
            : '<i class="fa-solid fa-eye"></i>';

        botaoMostrarApiKey.setAttribute(
            "aria-label",
            estaOculta
                ? "Ocultar chave de API"
                : "Mostrar chave de API"
        );

    });

}


/* =============================================
   10.6. EVENTOS DOS BOTÕES DE CONEXÃO
============================================= */

if (botaoConectarIA) {

    botaoConectarIA.addEventListener(
        "click",
        conectarOrbita
    );

}


if (botaoDesconectarIA) {

    botaoDesconectarIA.addEventListener(
        "click",
        desconectarOrbita
    );

}


// Descarta a referência da chave ao sair da página.
window.addEventListener("pagehide", function() {

    chaveApiTemporaria = null;

});


/* =============================================
   11. ENVIAR MENSAGEM COM IA REAL
============================================= */

async function enviarMensagem() {

    // Evita mensagens duplicadas durante uma resposta.
    if (enviandoMensagem) {
        return;
    }

    const texto = campoMensagem.value.trim();

    if (!texto) {
        return;
    }

    // Verifica se o usuário conectou a IA.
    if (!chaveApiTemporaria) {

        alert(
            "Primeiro conecte o Orbita ao GPT-4.1 mini nas configurações."
        );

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

    enviandoMensagem = true;

    const idDaConversa = conversa.id;

    // Guarda as mensagens anteriores antes de adicionar a atual.
    const historicoAnterior = [...conversa.mensagens];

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

    // Exibe a animação enquanto a IA processa a mensagem.
    const indicador = criarIndicadorPensamento();

    if (botaoEnviar) {
        botaoEnviar.disabled = true;
    }

    try {

        // Solicita uma resposta real ao GPT-4.1 mini.
        const resposta = await consultarOrbita(
            texto,
            historicoAnterior
        );

        const conversaDestino = conversas.find(item =>
            item.id === idDaConversa
        );

        // Não adiciona resposta caso a conversa tenha sido excluída.
        if (!conversaDestino) {
            return;
        }

        conversaDestino.mensagens.push({

            texto: resposta,

            tipo: "bot-message"

        });

        // Mostra a resposta somente se essa conversa estiver aberta.
        if (conversaAtual === idDaConversa) {

            criarMensagem(
                resposta,
                "bot-message"
            );

        }

        salvarConversas();

    } catch (erro) {

        console.error(
            "Erro ao gerar resposta:",
            erro
        );

        const mensagemErro =
            "Não consegui obter uma resposta do servidor. " +
            "Verifique sua conexão e tente novamente.";

        const conversaDestino = conversas.find(item =>
            item.id === idDaConversa
        );

        if (conversaDestino) {

            conversaDestino.mensagens.push({

                texto: mensagemErro,

                tipo: "bot-message"

            });

            if (conversaAtual === idDaConversa) {

                criarMensagem(
                    mensagemErro,
                    "bot-message"
                );

            }

            salvarConversas();

        }

    } finally {

        // Remove o indicador mesmo se ocorrer um erro.
        indicador.remove();

        enviandoMensagem = false;

        if (botaoEnviar) {
            botaoEnviar.disabled = false;
        }

    }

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
