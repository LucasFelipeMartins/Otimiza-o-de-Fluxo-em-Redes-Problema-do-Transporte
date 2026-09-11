'use strict';

let metodoAtualId = 'noroeste';

const ETAPAS = ['step-0', 'step-1', 'step-2', 'step-3'];

function elemento(id) {
    return document.getElementById(id);
}

function mostrar(id) {
    elemento(id).classList.remove('hidden');
}

function esconder(id) {
    elemento(id).classList.add('hidden');
}

function irParaEtapa(idEtapa) {
    ETAPAS.forEach(esconder);
    mostrar(idEtapa);
}

function definirTexto(id, texto) {
    elemento(id).innerText = texto;
}

function lerInteiro(id) {
    return parseInt(elemento(id).value, 10);
}

function lerNumero(id) {
    return parseFloat(elemento(id).value);
}

function repetirHtml(quantidade, criarItem) {
    return Array.from({ length: quantidade }, (_, indice) => criarItem(indice)).join('');
}

function somar(lista) {
    return lista.reduce((total, valor) => total + valor, 0);
}

function criarMatrizZerada(numLinhas, numColunas) {
    return Array.from({ length: numLinhas }, () => Array(numColunas).fill(0));
}

function obterColuna(matriz, coluna) {
    return matriz.map((linha) => linha[coluna]);
}

function calcularCustoTotal(alocacao, custos) {
    let total = 0;
    for (let linha = 0; linha < alocacao.length; linha++) {
        for (let coluna = 0; coluna < alocacao[linha].length; coluna++) {
            total += alocacao[linha][coluna] * custos[linha][coluna];
        }
    }
    return total;
}

function metodoCantoNoroeste(oferta, demanda) {
    const ofertaRestante = [...oferta];
    const demandaRestante = [...demanda];
    const alocacao = criarMatrizZerada(oferta.length, demanda.length);

    let linha = 0;
    let coluna = 0;
    while (linha < oferta.length && coluna < demanda.length) {
        const quantidade = Math.min(ofertaRestante[linha], demandaRestante[coluna]);
        alocacao[linha][coluna] = quantidade;
        ofertaRestante[linha] -= quantidade;
        demandaRestante[coluna] -= quantidade;

        if (ofertaRestante[linha] === 0) {
            linha++;
        } else if (demandaRestante[coluna] === 0) {
            coluna++;
        }
    }

    return alocacao;
}

function metodoCustoMinimo(oferta, demanda, custos) {
    const ofertaRestante = [...oferta];
    const demandaRestante = [...demanda];
    const alocacao = criarMatrizZerada(oferta.length, demanda.length);

    const celulas = [];
    for (let linha = 0; linha < oferta.length; linha++) {
        for (let coluna = 0; coluna < demanda.length; coluna++) {
            celulas.push({ linha, coluna, custo: custos[linha][coluna] });
        }
    }
    celulas.sort((a, b) => a.custo - b.custo);

    for (const { linha, coluna } of celulas) {
        const podeAlocar = ofertaRestante[linha] > 0 && demandaRestante[coluna] > 0;
        if (!podeAlocar) continue;

        const quantidade = Math.min(ofertaRestante[linha], demandaRestante[coluna]);
        alocacao[linha][coluna] = quantidade;
        ofertaRestante[linha] -= quantidade;
        demandaRestante[coluna] -= quantidade;
    }

    return alocacao;
}

function calcularPenalidade(custosDisponiveis) {
    if (custosDisponiveis.length === 0) return -Infinity;
    if (custosDisponiveis.length === 1) return custosDisponiveis[0];

    const ordenados = [...custosDisponiveis].sort((a, b) => a - b);
    return ordenados[1] - ordenados[0];
}

function indiceDoMenorCusto(custosDaLinha, posicoesAtivas) {
    let menorCusto = Infinity;
    let indiceEscolhido = -1;

    custosDaLinha.forEach((custo, indice) => {
        if (posicoesAtivas[indice] && custo < menorCusto) {
            menorCusto = custo;
            indiceEscolhido = indice;
        }
    });

    return indiceEscolhido;
}

function metodoAproximacaoVogel(oferta, demanda, custos) {
    const ofertaRestante = [...oferta];
    const demandaRestante = [...demanda];
    const alocacao = criarMatrizZerada(oferta.length, demanda.length);
    const linhasAtivas = Array(oferta.length).fill(true);
    const colunasAtivas = Array(demanda.length).fill(true);

    while (linhasAtivas.includes(true) && colunasAtivas.includes(true)) {
        const penalidadesLinha = linhasAtivas.map((ativa, linha) => {
            if (!ativa) return -Infinity;
            const custosDisponiveis = custos[linha].filter((_, coluna) => colunasAtivas[coluna]);
            return calcularPenalidade(custosDisponiveis);
        });

        const penalidadesColuna = colunasAtivas.map((ativa, coluna) => {
            if (!ativa) return -Infinity;
            const custosDisponiveis = obterColuna(custos, coluna).filter((_, linha) => linhasAtivas[linha]);
            return calcularPenalidade(custosDisponiveis);
        });

        const maiorPenalidadeLinha = Math.max(...penalidadesLinha);
        const maiorPenalidadeColuna = Math.max(...penalidadesColuna);

        let linha;
        let coluna;
        if (maiorPenalidadeLinha >= maiorPenalidadeColuna) {
            linha = penalidadesLinha.indexOf(maiorPenalidadeLinha);
            coluna = indiceDoMenorCusto(custos[linha], colunasAtivas);
        } else {
            coluna = penalidadesColuna.indexOf(maiorPenalidadeColuna);
            linha = indiceDoMenorCusto(obterColuna(custos, coluna), linhasAtivas);
        }

        const quantidade = Math.min(ofertaRestante[linha], demandaRestante[coluna]);
        alocacao[linha][coluna] = quantidade;
        ofertaRestante[linha] -= quantidade;
        demandaRestante[coluna] -= quantidade;

        if (ofertaRestante[linha] === 0) {
            linhasAtivas[linha] = false;
        } else if (demandaRestante[coluna] === 0) {
            colunasAtivas[coluna] = false;
        }
    }

    return alocacao;
}

function resolverPeloMetodoAtual(oferta, demanda, custos) {
    if (metodoAtualId === 'noroeste') return metodoCantoNoroeste(oferta, demanda);
    if (metodoAtualId === 'minimo') return metodoCustoMinimo(oferta, demanda, custos);
    return metodoAproximacaoVogel(oferta, demanda, custos);
}

function selecionarMetodo(id, nomeDoMetodo) {
    metodoAtualId = id;
    definirTexto('titulo-principal', nomeDoMetodo);
    definirTexto('subtitulo-principal', 'Preencha as dimensões para continuar');
    irParaEtapa('step-1');
}

function voltarMenu() {
    definirTexto('titulo-principal', 'Problema do Transporte');
    definirTexto('subtitulo-principal', 'Escolha um método para distribuir o transporte');
    irParaEtapa('step-0');
}

function voltarParaDimensoes() {
    irParaEtapa('step-1');
}

function criarCampoNumerico(id, rotulo, placeholder, cor) {
    return `
        <div class="flex items-center space-x-3">
            <label class="w-24 text-sm font-medium text-gray-700">${rotulo}:</label>
            <input type="number" id="${id}" min="0" placeholder="${placeholder}"
                class="flex-1 border border-gray-300 rounded px-3 py-1.5 focus:ring-${cor}-500 focus:border-${cor}-500 outline-none">
        </div>`;
}

function criarTabelaDeCustos(numFornecedores, numConsumidores) {
    const cabecalho = repetirHtml(numConsumidores, (coluna) =>
        `<th class="p-3 border-b border-yellow-200 font-semibold text-yellow-800">Cons. ${coluna + 1}</th>`);

    const linhas = repetirHtml(numFornecedores, (linha) => {
        const celulas = repetirHtml(numConsumidores, (coluna) => `
            <td class="p-3 border-b border-yellow-100">
                <div class="flex justify-center items-center">
                    <span class="text-gray-400 mr-1 text-sm">$</span>
                    <input type="number" id="custo_${linha}_${coluna}" min="0" value="0"
                        class="w-24 border border-gray-300 rounded px-2 py-1 text-center focus:ring-yellow-500 focus:border-yellow-500 outline-none">
                </div>
            </td>`);

        return `
            <tr class="hover:bg-yellow-50/50 transition-colors">
                <td class="p-3 font-medium text-yellow-800 border-b border-yellow-100">Fornecedor ${linha + 1}</td>
                ${celulas}
            </tr>`;
    });

    return `
        <table class="w-full text-center border-collapse">
            <thead>
                <tr>
                    <th class="p-3 border-b border-yellow-200 font-semibold text-yellow-800">Forn. \\ Cons.</th>
                    ${cabecalho}
                </tr>
            </thead>
            <tbody>${linhas}</tbody>
        </table>`;
}

function gerarFormularios() {
    const numFornecedores = lerInteiro('numFornecedores');
    const numConsumidores = lerInteiro('numConsumidores');

    const dimensoesInvalidas =
        isNaN(numFornecedores) || isNaN(numConsumidores) || numFornecedores < 1 || numConsumidores < 1;
    if (dimensoesInvalidas) {
        alert('Por favor, insira valores válidos e maiores que zero.');
        return;
    }

    elemento('inputs-fornecedores').innerHTML = repetirHtml(numFornecedores, (linha) =>
        criarCampoNumerico(`oferta_${linha}`, `Fornecedor ${linha + 1}`, 'Cap.', 'blue'));

    elemento('inputs-consumidores').innerHTML = repetirHtml(numConsumidores, (coluna) =>
        criarCampoNumerico(`demanda_${coluna}`, `Consumidor ${coluna + 1}`, 'Dem.', 'green'));

    elemento('inputs-custos').innerHTML = criarTabelaDeCustos(numFornecedores, numConsumidores);
    mostrar('painel-custos');

    construirPainelCasosEspeciais(numFornecedores, numConsumidores);
    irParaEtapa('step-2');
}

function lerLista(prefixoId, quantidade, descricaoDoCampo) {
    const valores = [];
    for (let indice = 0; indice < quantidade; indice++) {
        const valor = lerNumero(`${prefixoId}_${indice}`);
        if (isNaN(valor)) {
            alert(`Preencha ${descricaoDoCampo} ${indice + 1}`);
            return null;
        }
        valores.push(valor);
    }
    return valores;
}

function lerMatrizDeCustos(numFornecedores, numConsumidores) {
    const custos = [];
    for (let linha = 0; linha < numFornecedores; linha++) {
        const custosDaLinha = [];
        for (let coluna = 0; coluna < numConsumidores; coluna++) {
            const valor = lerNumero(`custo_${linha}_${coluna}`);
            if (isNaN(valor)) {
                alert(`Preencha o custo para o Fornecedor ${linha + 1} -> Consumidor ${coluna + 1}`);
                return null;
            }
            custosDaLinha.push(valor);
        }
        custos.push(custosDaLinha);
    }
    return custos;
}

function calcular() {
    const numFornecedores = lerInteiro('numFornecedores');
    const numConsumidores = lerInteiro('numConsumidores');

    const oferta = lerLista('oferta', numFornecedores, 'a capacidade do Fornecedor');
    if (oferta === null) return;

    const demanda = lerLista('demanda', numConsumidores, 'a demanda do Consumidor');
    if (demanda === null) return;

    const custos = lerMatrizDeCustos(numFornecedores, numConsumidores);
    if (custos === null) return;

    const totalOferta = somar(oferta);
    const totalDemanda = somar(demanda);
    if (totalOferta !== totalDemanda) {
        console.warn(`Atenção: a oferta total (${totalOferta}) é diferente da demanda total (${totalDemanda}). O modelo não está balanceado.`);
    }

    const alocacao = resolverPeloMetodoAtual(oferta, demanda, custos);
    const custoTotal = calcularCustoTotal(alocacao, custos);

    definirTexto('valor-custo', custoTotal.toLocaleString('pt-BR'));
    mostrar('painel-resultado-custo');
    renderizarTabelaResultado(alocacao, oferta, demanda);
    mostrar('step-3');

    executarTesteDeOtimalidade(oferta, demanda, custos);
}

const CLASSE_CABECALHO_RESULTADO = 'px-6 py-3 text-sm font-bold text-gray-500 uppercase tracking-wider';

function renderizarTabelaResultado(alocacao, oferta, demanda) {
    const numConsumidores = demanda.length;

    const cabecalho = repetirHtml(numConsumidores, (coluna) =>
        `<th class="${CLASSE_CABECALHO_RESULTADO} bg-gray-50">Cons. ${coluna + 1}</th>`);

    elemento('tabela-cabecalho').innerHTML = `
        <tr>
            <th class="${CLASSE_CABECALHO_RESULTADO} bg-gray-50">Matriz</th>
            ${cabecalho}
            <th class="${CLASSE_CABECALHO_RESULTADO} bg-blue-100">Oferta</th>
        </tr>`;

    const linhas = repetirHtml(oferta.length, (linha) => {
        const celulas = repetirHtml(numConsumidores, (coluna) => {
            const quantidade = alocacao[linha][coluna];
            const classe = quantidade > 0 ? 'text-green-700 font-bold bg-green-50' : 'text-gray-400';
            return `<td class="px-6 py-4 whitespace-nowrap text-lg ${classe}">${quantidade > 0 ? quantidade : '-'}</td>`;
        });

        return `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700 bg-gray-50">Forn. ${linha + 1}</td>
                ${celulas}
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-700 bg-blue-50">${oferta[linha]}</td>
            </tr>`;
    });

    const celulasDemanda = repetirHtml(numConsumidores, (coluna) =>
        `<td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-700 bg-green-100">${demanda[coluna]}</td>`);

    const linhaDemanda = `
        <tr>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700 bg-green-100">Demanda</td>
            ${celulasDemanda}
            <td class="px-6 py-4 bg-gray-200"></td>
        </tr>`;

    elemento('tabela-corpo').innerHTML = linhas + linhaDemanda;
}
