document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('predictions-form');
    const btnShare = document.getElementById('btn-share');
    const toast = document.getElementById('toast');
    const viewingBadge = document.getElementById('viewing-badge');
    const viewingMessage = document.getElementById('viewing-message');
    const btnImportLocal = document.getElementById('btn-import-local');

    const STORAGE_KEY = 'copa_palpites_pai';

    // Gerar lista de campos de forma dinâmica
    const formFields = [
        'participant-name', 'champion', 'runnerup', 'best-player', 'top-scorer', 'zebra'
    ];
    // Adicionar os 42 placares (casa e fora)
    for (let i = 1; i <= 42; i++) {
        formFields.push(`m${i}-h`);
        formFields.push(`m${i}-a`);
    }

    // Variável para guardar palpites carregados da URL
    let urlPredictionsData = null;

    // Função para codificar palpites em uma string compacta base64
    function encodePredictions(data) {
        try {
            const jsonStr = JSON.stringify(data);
            // encodeURIComponent + btoa seguro para acentuações e emojis
            return btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (match, p1) => {
                return String.fromCharCode('0x' + p1);
            }));
        } catch (e) {
            console.error("Erro ao codificar:", e);
            return '';
        }
    }

    // Função para decodificar a string base64 da URL
    function decodePredictions(base64Str) {
        try {
            const jsonStr = decodeURIComponent(atob(base64Str).split('').map(c => {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonStr);
        } catch (e) {
            console.error("Erro ao decodificar:", e);
            return null;
        }
    }

    // Mostrar mensagem flutuante (toast)
    function showToast(message, isSuccess = true) {
        toast.textContent = message;
        if (isSuccess) {
            toast.style.background = 'rgba(0, 255, 135, 0.95)';
            toast.style.color = '#000';
        } else {
            toast.style.background = 'rgba(239, 68, 68, 0.95)';
            toast.style.color = '#fff';
        }
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Carregar palpites salvos no localStorage ou da URL
    function initialize() {
        // 1. Verificar se existem dados passados pela URL (compartilhamento)
        const urlParams = new URLSearchParams(window.location.search);
        const sharedDataParam = urlParams.get('p');

        if (sharedDataParam) {
            const decodedData = decodePredictions(sharedDataParam);
            if (decodedData) {
                urlPredictionsData = decodedData;
                
                // Preencher o formulário com dados da URL
                formFields.forEach(field => {
                    if (decodedData[field] !== undefined) {
                        const input = form.querySelector(`[name="${field}"]`) || document.getElementById(field);
                        if (input) {
                            input.value = decodedData[field];
                        }
                    }
                });

                // Mostrar badge de visualização
                const name = decodedData['participant-name'] || 'Alguém';
                viewingMessage.textContent = `Você está visualizando os palpites enviados por: ${name}`;
                viewingBadge.style.display = 'block';
                return; // Ignora o preenchimento automático do localStorage local neste modo
            }
        }

        // 2. Caso contrário, carregar dados do LocalStorage do próprio dispositivo
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                formFields.forEach(field => {
                    if (data[field] !== undefined) {
                        const input = form.querySelector(`[name="${field}"]`) || document.getElementById(field);
                        if (input) {
                            input.value = data[field];
                        }
                    }
                });
            } catch (e) {
                console.error("Erro ao ler LocalStorage:", e);
            }
        }
    }

    // Salvar localmente ao enviar o formulário
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const data = {};
        formFields.forEach(field => {
            const input = form.querySelector(`[name="${field}"]`) || document.getElementById(field);
            if (input) {
                data[field] = input.value;
            }
        });

        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showToast('🏆 Seus palpites foram salvos no aparelho!');
    });

    // Importar palpites compartilhados para o próprio localStorage
    btnImportLocal.addEventListener('click', () => {
        if (urlPredictionsData) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(urlPredictionsData));
            showToast('📥 Palpites importados e salvos com sucesso!');
            setTimeout(() => {
                // Recarrega a página limpando a query string para voltar ao modo normal
                window.location.href = window.location.pathname;
            }, 1500);
        }
    });

    // Compartilhar via WhatsApp / Gerar Link
    btnShare.addEventListener('click', () => {
        // Pegar valores do formulário
        const name = document.getElementById('participant-name').value;
        const champion = document.getElementById('champion').value;
        const runnerup = document.getElementById('runnerup').value;

        if (!name || !champion || !runnerup) {
            showToast('⚠️ Preencha pelo menos o Nome, Campeão e Vice antes de compartilhar!', false);
            return;
        }

        // Reunir dados de todos os campos
        const data = {};
        formFields.forEach(field => {
            const input = form.querySelector(`[name="${field}"]`) || document.getElementById(field);
            if (input) {
                data[field] = input.value;
            }
        });

        // Codificar palpites na URL
        const encodedData = encodePredictions(data);
        const baseUrl = window.location.origin + window.location.pathname;
        const shareUrl = `${baseUrl}?p=${encodedData}`;

        // Mensagem formatada
        const messageText = `⚽ *PALPITES DA COPA DO MUNDO* 🏆\n` +
            `👤 *Participante:* ${name}\n` +
            `🥇 *Campeão:* ${champion}\n` +
            `🥈 *Vice:* ${runnerup}\n\n` +
            `🔗 Veja todos os meus 42 palpites completos clicando no link abaixo:\n` +
            `${shareUrl}`;

        // Copiar para a área de transferência
        navigator.clipboard.writeText(messageText).then(() => {
            showToast('📲 Link de palpites copiado! Enviando para o WhatsApp...');
            // Abrir WhatsApp com o link
            const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
            window.open(whatsappUrl, '_blank');
        }).catch(err => {
            console.error('Erro ao copiar link:', err);
            // Queda caso clipboard falhe (ex: sem SSL em conexões locais)
            const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
            window.open(whatsappUrl, '_blank');
        });
    });

    // Inicializa carregando dados
    initialize();
});
