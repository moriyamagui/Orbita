
// =============================================
// ORBITA - JAVASCRIPT
// =============================================


// =============================================
// 1. ELEMENTOS DO HTML
// =============================================

const telaInicial = document.getElementById("tela-inicial");
const telaChat = document.getElementById("tela-chat");

const botaoNovaConversa = document.querySelector(".btn-new-chat");
const campoMensagem = document.querySelector(".message-area textarea");
const botaoEnviar = document.querySelector(".send-button");
const areaMensagens = document.querySelector(".messages");

const listaConversas = document.getElementById("conversation-list");

const botaoSidebar = document.getElementById("toggle-sidebar");
const sidebar = document.querySelector(".sidebar");

const botaoConfiguracoes = document.querySelector(".settings-button");
const janelaConfiguracoes = document.getElementById("settings-modal");
const botaoFecharConfiguracoes = document.getElementById("close-settings");

// Janela de exclusão
const janelaExcluir = document.getElementById("delete-modal");
const botaoCancelarExcluir = document.getElementById("cancel-delete");
const botaoConfirmarExcluir = document.getElementById("confirm-delete");


// =============================================
// 2. VARIÁVEIS DAS CONVERSAS
// =============================================

let conversaAtual = null;
let conversas = [];
let contadorConversas = 0;
let conversaParaExcluir = null;


// =============================================
// 3. SALVAR CONVERSAS
// =============================================

function salvarConversas() {

    try {

        localStorage.setItem(
            "orbita_conversas",
            JSON.stringify(conversas)
        );

    } catch (erro) {

        console.error("Erro ao salvar conversas:", erro);

    }

}


// =============================================
// 4. CARREGAR CONVERSAS
// =============================================

function carregarConversas() {

    const dadosSalvos = localStorage.getItem("orbita_conversas");

    if (dadosSalvos) {

        try {

            conversas = JSON.parse(dadosSalvos);

            if (!Array.isArray(conversas)) {
                conversas = [];
            }

        } catch (erro) {

            console.error("Erro ao recuperar conversas:", erro);
            conversas = [];

        }

    }

    contadorConversas = conversas.length > 0
        ? Math.max(...conversas.map(conversa => Number(conversa.id))) + 1
        : 0;

    if (listaConversas) {

        listaConversas.innerHTML = "";

        conversas.forEach(function(conversa) {

            criarItemHistorico(conversa);

        });

    }

}


// =============================================
// 5. EXCLUIR CONVERSAS
// =============================================

// Abrir janela de confirmação

function excluirConversa(id) {

    conversaParaExcluir = id;

    if (janelaExcluir) {
        janelaExcluir.style.display = "flex";
    }

}


// Fechar janela de confirmação

function fecharModalExclusao() {

    if (janelaExcluir) {
        janelaExcluir.style.display = "none";
    }

    conversaParaExcluir = null;

}


// Confirmar e executar exclusão

function confirmarExclusao() {

    if (conversaParaExcluir === null) {
        return;
    }

    const id = conversaParaExcluir;

    // Remover conversa da lista
    conversas = conversas.filter(function(conversa) {

        return conversa.id !== id;

    });

    // Salvar alterações
    salvarConversas();

    // Remover conversa da barra lateral
    if (listaConversas) {

        const item = listaConversas.querySelector(
            `.history-item[data-id="${id}"]`
        );

        if (item) {
            item.remove();
        }

    }

    // Verificar se a conversa excluída estava aberta
    if (conversaAtual && conversaAtual.id === id) {

        conversaAtual = null;

        if (areaMensagens) {
            areaMensagens.innerHTML = "";
        }

        if (telaChat) {
            telaChat.style.display = "none";
        }

        if (telaInicial) {
            telaInicial.style.display = "flex";
        }

    }

    // Fechar janela
    fecharModalExclusao();

}


// =============================================
// 6. CRIAR ITEM NO HISTÓRICO
// =============================================

function criarItemHistorico(conversa) {

    if (!listaConversas) {
        return;
    }

    const item = document.createElement("div");

    item.classList.add("history-item");
    item.dataset.id = conversa.id;

    // Ícone da conversa
    const icone = document.createElement("i");
    icone.className = "fa-regular fa-message";

    // Título
    const titulo = document.createElement("span");
    titulo.textContent = conversa.titulo;

    // Botão de excluir
    const botaoExcluir = document.createElement("button");

    botaoExcluir.type = "button";
    botaoExcluir.classList.add("delete-conversation");
    botaoExcluir.title = "Excluir conversa";

    botaoExcluir.innerHTML = '<i class="fa-solid fa-trash"></i>';

    // Evento de exclusão
    botaoExcluir.addEventListener("click", function(event) {

        event.stopPropagation();

        excluirConversa(conversa.id);

    });

    // Adicionar elementos ao item
    item.appendChild(icone);
    item.appendChild(titulo);
    item.appendChild(botaoExcluir);

    listaConversas.appendChild(item);

    // Abrir conversa ao clicar no item
    item.addEventListener("click", function() {

        abrirConversa(conversa);

    });

}


// =============================================
// 7. CRIAR NOVA CONVERSA NO HISTÓRICO
// =============================================

function adicionarAoHistorico(texto) {

    const id = contadorConversas++;

    const novaConversaDados = {

        id: id,

        titulo: texto.length > 25
            ? texto.substring(0, 25) + "..."
            : texto,

        mensagens: []

    };

    conversas.push(novaConversaDados);

    conversaAtual = novaConversaDados;

    salvarConversas();

    criarItemHistorico(novaConversaDados);

}


// =============================================
// 8. ABRIR CONVERSA ANTIGA
// =============================================

function abrirConversa(conversa) {

    conversaAtual = conversa;

    // Remover destaque das outras conversas
    document.querySelectorAll(".history-item").forEach(function(item) {

        item.classList.remove("active");

    });

    // Destacar conversa selecionada
    const itemSelecionado = document.querySelector(
        `.history-item[data-id="${conversa.id}"]`
    );

    if (itemSelecionado) {
        itemSelecionado.classList.add("active");
    }

    if (telaInicial) {
        telaInicial.style.display = "none";
    }

    if (telaChat) {
        telaChat.style.display = "flex";
    }

    if (!areaMensagens) {
        return;
    }

    // Limpar mensagens anteriores
    areaMensagens.innerHTML = "";

    // Mostrar mensagens da conversa
    conversa.mensagens.forEach(function(mensagem) {

        const elemento = document.createElement("div");

        if (mensagem.tipo === "usuario") {

            elemento.classList.add("user-message");

        } else {

            elemento.classList.add("bot-message");

        }

        elemento.textContent = mensagem.texto;

        areaMensagens.appendChild(elemento);

    });

    rolarParaUltimaMensagem();

}


// =============================================
// 9. INICIAR NOVA CONVERSA
// =============================================

function novaConversa() {

    if (telaInicial) {
        telaInicial.style.display = "none";
    }

    if (telaChat) {
        telaChat.style.display = "flex";
    }

    if (areaMensagens) {
        areaMensagens.innerHTML = "";
    }

    // Desmarcar conversa anterior
    document.querySelectorAll(".history-item").forEach(function(item) {

        item.classList.remove("active");

    });

    conversaAtual = null;

    if (campoMensagem) {
        campoMensagem.focus();
    }

}


// =============================================
// 10. ROLAGEM AUTOMÁTICA DO CHAT
// =============================================

function rolarParaUltimaMensagem() {

    if (areaMensagens) {

        requestAnimationFrame(function() {

            areaMensagens.scrollTop = areaMensagens.scrollHeight;

        });

    }

}


// =============================================
// 11. ENVIAR MENSAGEM
// =============================================

function enviarMensagem() {

    if (!campoMensagem || !areaMensagens) {
        return;
    }

    const texto = campoMensagem.value.trim();

    if (texto === "") {
        return;
    }

    if (telaInicial) {
        telaInicial.style.display = "none";
    }

    if (telaChat) {
        telaChat.style.display = "flex";
    }

    // Criar conversa se não existir uma ativa
    if (conversaAtual === null) {

        adicionarAoHistorico(texto);

    }

    const conversaDaMensagem = conversaAtual;

    // Mensagem do usuário
    const mensagemUsuario = document.createElement("div");

    mensagemUsuario.classList.add("user-message");
    mensagemUsuario.textContent = texto;

    areaMensagens.appendChild(mensagemUsuario);

    rolarParaUltimaMensagem();

    // Salvar mensagem do usuário
    conversaDaMensagem.mensagens.push({

        tipo: "usuario",
        texto: texto

    });

    salvarConversas();

    campoMensagem.value = "";

    // Animação de pensamento
    const pensando = document.createElement("div");

    pensando.classList.add("thinking");

    pensando.innerHTML =
        '<i class="fa-solid fa-atom"></i> Orbita está pensando...';

    areaMensagens.appendChild(pensando);

    rolarParaUltimaMensagem();

    // Simular resposta do Orbita
    setTimeout(function() {

        pensando.remove();

        const textoResposta =
            "Olá! Sou o Orbita. Recebi sua mensagem e estou pronto para explorar esse assunto com você!";

        // Salvar resposta
        conversaDaMensagem.mensagens.push({

            tipo: "orbita",
            texto: textoResposta

        });

        salvarConversas();

        // Mostrar resposta se a conversa ainda estiver aberta
        if (conversaAtual === conversaDaMensagem) {

            const resposta = document.createElement("div");

            resposta.classList.add("bot-message");
            resposta.textContent = textoResposta;

            areaMensagens.appendChild(resposta);

            rolarParaUltimaMensagem();

        }

    }, 2000);

    campoMensagem.focus();

}


// =============================================
// 12. EVENTOS DE ENVIO
// =============================================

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

}


// =============================================
// 13. BOTÃO NOVA CONVERSA
// =============================================

if (botaoNovaConversa) {

    botaoNovaConversa.addEventListener("click", novaConversa);

}


// =============================================
// 14. RECOLHER E EXPANDIR A BARRA LATERAL
// =============================================

if (botaoSidebar && sidebar) {

    botaoSidebar.addEventListener("click", function() {

        sidebar.classList.toggle("sidebar-recolhida");

        const icone = botaoSidebar.querySelector("i");

        if (!icone) {
            return;
        }

        if (sidebar.classList.contains("sidebar-recolhida")) {

            icone.classList.remove("fa-circle-arrow-left");
            icone.classList.add("fa-circle-arrow-right");

        } else {

            icone.classList.remove("fa-circle-arrow-right");
            icone.classList.add("fa-circle-arrow-left");

        }

    });

}


// =============================================
// 15. JANELA DE CONFIGURAÇÕES
// =============================================

// Abrir configurações

if (botaoConfiguracoes && janelaConfiguracoes) {

    botaoConfiguracoes.addEventListener("click", function() {

        janelaConfiguracoes.style.display = "flex";

    });

}


// Fechar pelo botão X

if (botaoFecharConfiguracoes && janelaConfiguracoes) {

    botaoFecharConfiguracoes.addEventListener("click", function() {

        janelaConfiguracoes.style.display = "none";

    });

}


// Fechar clicando fora da janela

if (janelaConfiguracoes) {

    janelaConfiguracoes.addEventListener("click", function(event) {

        if (event.target === janelaConfiguracoes) {

            janelaConfiguracoes.style.display = "none";

        }

    });

}


// =============================================
// 16. EVENTOS DA JANELA DE EXCLUSÃO
// =============================================

// Botão Cancelar

if (botaoCancelarExcluir) {

    botaoCancelarExcluir.addEventListener("click", function() {

        fecharModalExclusao();

    });

}


// Botão Excluir

if (botaoConfirmarExcluir) {

    botaoConfirmarExcluir.addEventListener("click", function() {

        confirmarExclusao();

    });

}


// Fechar clicando fora da janela

if (janelaExcluir) {

    janelaExcluir.addEventListener("click", function(event) {

        if (event.target === janelaExcluir) {

            fecharModalExclusao();

        }

    });

}


// =============================================
// 17. RECUPERAR HISTÓRICO AO ABRIR O ORBITA
// =============================================

carregarConversas();
