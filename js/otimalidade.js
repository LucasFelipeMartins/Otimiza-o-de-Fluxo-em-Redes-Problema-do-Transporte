'use strict';

const BIG_M = 1000000;
const TOLERANCIA = 1e-9;
const LIMITE_ITERACOES = 100;

let passos = [];

function chaveDaCelula(celula) {
    return `${celula.linha}-${celula.coluna}`;
}

function conjuntoDeChaves(celulas) {
    return new Set(celulas.map(chaveDaCelula));
}

function clonarMatriz(matriz) {
    return matriz.map((linha) => [...linha]);
}

function maiorValor(matriz) {
    return Math.max(...matriz.flat());
}

function ehZero(valor) {
    return Math.abs(valor) < TOLERANCIA;
}

function formatarNumero(valor) {
    if (valor === null || valor === undefined) return '-';
    if (Math.abs(valor) >= BIG_M) return valor < 0 ? '-M' : 'M';
    return Number(valor.toFixed(2)).toLocaleString('pt-BR');
}

function registrarPasso(titulo, html) {
    passos.push({ titulo, html });
}

function nomeDaCelula(celula, problema) {
    return `(${problema.nomesLinhas[celula.linha]} , ${problema.nomesColunas[celula.coluna]})`;
}

function lerCasosEspeciais(custosDigitados) {
    const maximizar = elemento('modo-maximizacao').checked;
    const rotasProibidas = [];
    const custos = clonarMatriz(custosDigitados);

    for (let linha = 0; linha < custos.length; linha++) {
        for (let coluna = 0; coluna < custos[linha].length; coluna++) {
            const ehProibida = elemento(`proibida_${linha}_${coluna}`).checked;
            if (ehProibida) {
                custos[linha][coluna] = maximizar ? -BIG_M : BIG_M;
                rotasProibidas.push({ linha, coluna });
            }
        }
    }

    return { maximizar, rotasProibidas, custos };
}

function balancearProblema(oferta, demanda, custos) {
    const somaOferta = somar(oferta);
    const somaDemanda = somar(demanda);

    const problema = {
        oferta: [...oferta],
        demanda: [...demanda],
        custos: clonarMatriz(custos),
        nomesLinhas: oferta.map((_, linha) => `Forn. ${linha + 1}`),
        nomesColunas: demanda.map((_, coluna) => `Cons. ${coluna + 1}`),
        balanceamento: { somaOferta, somaDemanda, ficticio: null },
    };

    if (ehZero(somaOferta - somaDemanda)) return problema;

    if (somaOferta > somaDemanda) {
        const sobra = somaOferta - somaDemanda;
        problema.demanda.push(sobra);
        problema.custos.forEach((linhaDeCustos) => linhaDeCustos.push(0));
        problema.nomesColunas.push('Cons. Fictício');
        problema.balanceamento.ficticio = { tipo: 'coluna', nome: 'Cons. Fictício', quantidade: sobra };
    } else {
        const falta = somaDemanda - somaOferta;
        problema.oferta.push(falta);
        problema.custos.push(Array(problema.demanda.length).fill(0));
        problema.nomesLinhas.push('Forn. Fictício');
        problema.balanceamento.ficticio = { tipo: 'linha', nome: 'Forn. Fictício', quantidade: falta };
    }

    return problema;
}

function converterLucrosEmCustos(lucros, maiorLucro) {
    return lucros.map((linha) => linha.map((lucro) => maiorLucro - lucro));
}

function prepararProblema(oferta, demanda, custosDigitados) {
    const { maximizar, rotasProibidas, custos } = lerCasosEspeciais(custosDigitados);
    const balanceado = balancearProblema(oferta, demanda, custos);
    const maiorLucro = maximizar ? maiorValor(balanceado.custos) : null;

    return {
        ...balanceado,
        numLinhas: balanceado.oferta.length,
        numColunas: balanceado.demanda.length,
        maximizar,
        rotasProibidas,
        maiorLucro,
        custosDeCalculo: maximizar ? converterLucrosEmCustos(balanceado.custos, maiorLucro) : balanceado.custos,
    };
}

function listarCelulasBasicas(alocacao) {
    const basicas = [];
    for (let linha = 0; linha < alocacao.length; linha++) {
        for (let coluna = 0; coluna < alocacao[linha].length; coluna++) {
            if (alocacao[linha][coluna] > TOLERANCIA) basicas.push({ linha, coluna });
        }
    }
    return basicas;
}

function encontrarCicloFechado(celulaEntrada, celulasBasicas) {
    const candidatas = [celulaEntrada, ...celulasBasicas];

    function buscar(caminho, visitadas, moverNaLinha, comecouNaLinha) {
        const atual = caminho[caminho.length - 1];

        for (const proxima of candidatas) {
            if (proxima === atual) continue;

            const estaAlinhada = moverNaLinha
                ? proxima.linha === atual.linha
                : proxima.coluna === atual.coluna;
            if (!estaAlinhada) continue;

            if (proxima === celulaEntrada) {
                const fechaCiclo = caminho.length >= 4 && moverNaLinha !== comecouNaLinha;
                if (fechaCiclo) return true;
                continue;
            }

            const chave = chaveDaCelula(proxima);
            if (visitadas.has(chave)) continue;

            visitadas.add(chave);
            caminho.push(proxima);
            if (buscar(caminho, visitadas, !moverNaLinha, comecouNaLinha)) return true;
            caminho.pop();
            visitadas.delete(chave);
        }

        return false;
    }

    for (const comecarNaLinha of [true, false]) {
        const caminho = [celulaEntrada];
        const visitadas = new Set([chaveDaCelula(celulaEntrada)]);
        if (buscar(caminho, visitadas, comecarNaLinha, comecarNaLinha)) return caminho;
    }

    return null;
}

function corrigirDegeneracao(custos, celulasBasicas, numLinhas, numColunas) {
    const quantidadeNecessaria = numLinhas + numColunas - 1;
    const celulasEpsilon = [];

    while (celulasBasicas.length < quantidadeNecessaria) {
        const chavesOcupadas = conjuntoDeChaves(celulasBasicas);
        let melhorCelula = null;

        for (let linha = 0; linha < numLinhas; linha++) {
            for (let coluna = 0; coluna < numColunas; coluna++) {
                const celula = { linha, coluna };
                if (chavesOcupadas.has(chaveDaCelula(celula))) continue;
                if (encontrarCicloFechado(celula, celulasBasicas) !== null) continue;

                const ehMaisBarata =
                    melhorCelula === null || custos[linha][coluna] < custos[melhorCelula.linha][melhorCelula.coluna];
                if (ehMaisBarata) melhorCelula = celula;
            }
        }

        if (melhorCelula === null) break;
        celulasBasicas.push(melhorCelula);
        celulasEpsilon.push(melhorCelula);
    }

    return celulasEpsilon;
}

function calcularMultiplicadores(celulasBasicas, custos, numLinhas, numColunas) {
    const u = Array(numLinhas).fill(null);
    const v = Array(numColunas).fill(null);
    u[0] = 0;

    let houveMudanca = true;
    while (houveMudanca) {
        houveMudanca = false;
        for (const { linha, coluna } of celulasBasicas) {
            if (u[linha] !== null && v[coluna] === null) {
                v[coluna] = custos[linha][coluna] - u[linha];
                houveMudanca = true;
            } else if (u[linha] === null && v[coluna] !== null) {
                u[linha] = custos[linha][coluna] - v[coluna];
                houveMudanca = true;
            }
        }
    }

    return {
        u: u.map((valor) => (valor === null ? 0 : valor)),
        v: v.map((valor) => (valor === null ? 0 : valor)),
    };
}

function calcularCustosReduzidos(custos, u, v, chavesBasicas) {
    return custos.map((linhaDeCustos, linha) =>
        linhaDeCustos.map((custo, coluna) => {
            const ehBasica = chavesBasicas.has(chaveDaCelula({ linha, coluna }));
            return ehBasica ? null : custo - u[linha] - v[coluna];
        })
    );
}

function escolherCelulaDeEntrada(custosReduzidos) {
    let celulaEntrada = null;
    let menorDelta = 0;
    const alternativas = [];

    for (let linha = 0; linha < custosReduzidos.length; linha++) {
        for (let coluna = 0; coluna < custosReduzidos[linha].length; coluna++) {
            const delta = custosReduzidos[linha][coluna];
            if (delta === null) continue;

            if (delta < menorDelta - TOLERANCIA) {
                menorDelta = delta;
                celulaEntrada = { linha, coluna };
            }
            if (ehZero(delta)) alternativas.push({ linha, coluna });
        }
    }

    return { celulaEntrada, menorDelta, alternativas };
}

function encontrarCelulaDeSaida(alocacao, ciclo) {
    let theta = Infinity;
    let celulaSaida = null;

    for (let posicao = 1; posicao < ciclo.length; posicao += 2) {
        const celula = ciclo[posicao];
        const quantidade = alocacao[celula.linha][celula.coluna];
        if (quantidade < theta) {
            theta = quantidade;
            celulaSaida = celula;
        }
    }

    return { theta, celulaSaida };
}

function redistribuirPeloCiclo(alocacao, ciclo, theta) {
    ciclo.forEach((celula, posicao) => {
        const sinal = posicao % 2 === 0 ? 1 : -1;
        alocacao[celula.linha][celula.coluna] += sinal * theta;
    });
}

function trocarBase(celulasBasicas, celulaEntrada, celulaSaida) {
    celulasBasicas.push(celulaEntrada);
    const posicao = celulasBasicas.indexOf(celulaSaida);
    if (posicao >= 0) celulasBasicas.splice(posicao, 1);
}

function descreverCiclo(ciclo, problema) {
    const trechos = ciclo.map((celula, posicao) => {
        const sinal = posicao % 2 === 0 ? '+' : '&minus;';
        return `${sinal} ${nomeDaCelula(celula, problema)}`;
    });
    return `${trechos.join(' &rarr; ')} &rarr; volta ao início`;
}

function otimizar(problema, alocacao, celulasBasicas) {
    const { custosDeCalculo, numLinhas, numColunas } = problema;

    for (let iteracao = 1; iteracao <= LIMITE_ITERACOES; iteracao++) {
        const titulo = `Iteração ${iteracao} - Teste de otimalidade (MODI)`;
        const chavesBasicas = conjuntoDeChaves(celulasBasicas);
        const { u, v } = calcularMultiplicadores(celulasBasicas, custosDeCalculo, numLinhas, numColunas);
        const custosReduzidos = calcularCustosReduzidos(custosDeCalculo, u, v, chavesBasicas);
        const { celulaEntrada, menorDelta, alternativas } = escolherCelulaDeEntrada(custosReduzidos);

        let html = montarHtmlCustosReduzidos(problema, custosReduzidos, u, v, chavesBasicas, celulaEntrada);

        if (celulaEntrada === null) {
            html += '<p class="mt-3 text-green-700 font-semibold text-sm">Todos os &Delta;<sub>ij</sub> &ge; 0 &rarr; a solução atual é ÓTIMA.</p>';
            registrarPasso(titulo, html);
            return { otima: true, iteracoes: iteracao, alternativas };
        }

        html += `<p class="mt-3 text-sm text-gray-700">Menor custo reduzido: <strong>&Delta; = ${formatarNumero(menorDelta)}</strong> em ${nomeDaCelula(celulaEntrada, problema)}. Logo a solução <strong>não</strong> é ótima.</p>`;

        const ciclo = encontrarCicloFechado(celulaEntrada, celulasBasicas);
        if (ciclo === null) {
            html += '<p class="mt-3 text-red-700 font-semibold text-sm">Não foi possível montar o ciclo fechado. Execução interrompida.</p>';
            registrarPasso(titulo, html);
            return { otima: false, iteracoes: iteracao, alternativas };
        }

        const { theta, celulaSaida } = encontrarCelulaDeSaida(alocacao, ciclo);
        redistribuirPeloCiclo(alocacao, ciclo, theta);
        trocarBase(celulasBasicas, celulaEntrada, celulaSaida);

        html += montarHtmlNovaAlocacao(problema, alocacao, celulasBasicas, ciclo, theta, celulaSaida);
        registrarPasso(titulo, html);
    }

    return { otima: false, iteracoes: LIMITE_ITERACOES, alternativas: [] };
}

const CLASSE_CELULA = 'p-2 border border-gray-200';
const CLASSE_CABECALHO = `${CLASSE_CELULA} bg-gray-100 font-semibold text-gray-700`;

function classeDaCelula(destacada, ehBasica) {
    if (destacada) return `${CLASSE_CELULA} bg-red-100 text-red-700 font-bold`;
    if (ehBasica) return `${CLASSE_CELULA} bg-green-50 text-green-700 font-semibold`;
    return `${CLASSE_CELULA} text-gray-500`;
}

function textoDaCelula(valor, podeSerEpsilon) {
    if (valor === null || valor === undefined) return '<span class="text-gray-300">&mdash;</span>';
    if (podeSerEpsilon && ehZero(valor)) return '0 <span class="text-xs">(&epsilon;)</span>';
    return formatarNumero(valor);
}

function montarMultiplicador(letra, indice, valor) {
    return `<br><span class="text-xs font-normal text-purple-600">${letra}${indice + 1} = ${formatarNumero(valor)}</span>`;
}

function montarTabelaHtml(matriz, problema, opcoes = {}) {
    const { u, v, chavesBasicas, legenda } = opcoes;
    const chavesDestacadas = opcoes.chavesDestacadas || new Set();
    const mostrarTotais = opcoes.mostrarTotais || false;
    const marcarEpsilon = opcoes.marcarEpsilon || false;
    const { nomesLinhas, nomesColunas, oferta, demanda } = problema;

    const cabecalho = repetirHtml(nomesColunas.length, (coluna) => {
        const multiplicador = v ? montarMultiplicador('v', coluna, v[coluna]) : '';
        return `<th class="${CLASSE_CABECALHO}">${nomesColunas[coluna]}${multiplicador}</th>`;
    });
    const cabecalhoOferta = mostrarTotais
        ? `<th class="${CLASSE_CELULA} bg-blue-100 font-semibold text-blue-800">Oferta</th>`
        : '';

    const linhas = repetirHtml(nomesLinhas.length, (linha) => {
        const multiplicador = u ? montarMultiplicador('u', linha, u[linha]) : '';

        const celulas = repetirHtml(nomesColunas.length, (coluna) => {
            const chave = chaveDaCelula({ linha, coluna });
            const ehBasica = chavesBasicas ? chavesBasicas.has(chave) : false;
            const classe = classeDaCelula(chavesDestacadas.has(chave), ehBasica);
            const texto = textoDaCelula(matriz[linha][coluna], marcarEpsilon && ehBasica);
            return `<td class="${classe}">${texto}</td>`;
        });

        const celulaOferta = mostrarTotais
            ? `<td class="${CLASSE_CELULA} bg-blue-50 font-semibold text-blue-800">${formatarNumero(oferta[linha])}</td>`
            : '';

        return `<tr><th class="${CLASSE_CABECALHO} text-left">${nomesLinhas[linha]}${multiplicador}</th>${celulas}${celulaOferta}</tr>`;
    });

    let linhaDemanda = '';
    if (mostrarTotais) {
        const celulasDemanda = repetirHtml(nomesColunas.length, (coluna) =>
            `<td class="${CLASSE_CELULA} bg-green-50 font-semibold text-green-800">${formatarNumero(demanda[coluna])}</td>`);
        linhaDemanda = `<tr><th class="${CLASSE_CELULA} bg-green-100 font-semibold text-green-800 text-left">Demanda</th>${celulasDemanda}<td class="${CLASSE_CELULA} bg-gray-200"></td></tr>`;
    }

    const rodape = legenda ? `<p class="mt-2 text-xs text-gray-500">${legenda}</p>` : '';

    return `
        <div class="overflow-x-auto">
            <table class="min-w-full text-center text-sm border-collapse">
                <thead><tr><th class="${CLASSE_CABECALHO}"></th>${cabecalho}${cabecalhoOferta}</tr></thead>
                <tbody>${linhas}${linhaDemanda}</tbody>
            </table>
        </div>${rodape}`;
}

function criarEtiqueta(texto, cor) {
    return `<span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-${cor}-100 text-${cor}-800 border border-${cor}-200">${texto}</span>`;
}

function criarCartao(titulo, valor, cor) {
    return `
        <div class="bg-${cor}-100 rounded-lg p-4 text-center border border-${cor}-200">
            <p class="text-xs uppercase text-${cor}-700 font-semibold">${titulo}</p>
            <p class="text-2xl font-bold text-${cor}-700">${formatarNumero(valor)}</p>
        </div>`;
}

function montarHtmlCasosEspeciais(problema) {
    const { balanceamento, rotasProibidas, maximizar, maiorLucro, numLinhas, numColunas } = problema;
    const itens = [];

    itens.push(`<li>Oferta total = ${formatarNumero(balanceamento.somaOferta)} &nbsp;|&nbsp; Demanda total = ${formatarNumero(balanceamento.somaDemanda)}</li>`);

    if (balanceamento.ficticio) {
        const { tipo, nome, quantidade } = balanceamento.ficticio;
        itens.push(`<li class="text-orange-700"><strong>Problema desbalanceado.</strong> Criada uma ${tipo.toUpperCase()} fictícia (${nome}) com ${formatarNumero(quantidade)} unidade(s) e custo 0.</li>`);
    } else {
        itens.push('<li class="text-green-700"><strong>Problema balanceado.</strong> Nenhuma linha/coluna fictícia foi necessária.</li>');
    }

    if (rotasProibidas.length > 0) {
        itens.push(`<li class="text-red-700"><strong>${rotasProibidas.length} rota(s) proibida(s)</strong> receberam custo M (Big-M).</li>`);
    }

    if (maximizar) {
        itens.push(`<li class="text-purple-700"><strong>Maximização.</strong> Lucros convertidos em custos por c&#39;<sub>ij</sub> = ${formatarNumero(maiorLucro)} &minus; c<sub>ij</sub>.</li>`);
    }

    itens.push(`<li>Dimensão final: m = ${numLinhas}, n = ${numColunas} &rarr; a base precisa de m + n &minus; 1 = <strong>${numLinhas + numColunas - 1}</strong> células.</li>`);

    return `
        <ul class="text-sm text-gray-700 space-y-1 mb-4 list-disc list-inside">${itens.join('')}</ul>
        <p class="mb-2 text-sm font-semibold text-gray-700">Matriz de custos usada no cálculo:</p>
        ${montarTabelaHtml(problema.custosDeCalculo, problema, { mostrarTotais: true })}`;
}

function montarHtmlSolucaoInicial(problema, alocacao, zInicial) {
    const chavesBasicas = conjuntoDeChaves(listarCelulasBasicas(alocacao));
    return `
        <p class="mb-3 text-sm text-gray-600">SBF gerada pelo método escolhido, agora sobre o problema já tratado.</p>
        ${montarTabelaHtml(alocacao, problema, { chavesBasicas, mostrarTotais: true })}
        <p class="mt-3 text-sm text-gray-700">Z inicial = <strong>${formatarNumero(zInicial)}</strong></p>`;
}

function montarHtmlDegeneracao(problema, quantidadeOcupada, celulasEpsilon) {
    const quantidadeNecessaria = problema.numLinhas + problema.numColunas - 1;
    let html = `<p class="text-sm text-gray-700">Células ocupadas: <strong>${quantidadeOcupada}</strong> &nbsp;|&nbsp; Necessárias: <strong>${quantidadeNecessaria}</strong></p>`;

    if (celulasEpsilon.length === 0) {
        html += '<p class="mt-2 text-sm text-green-700 font-semibold">Solução NÃO degenerada. Nada a corrigir.</p>';
        return html;
    }

    const itens = celulasEpsilon.map((celula) =>
        `<li>${nomeDaCelula(celula, problema)} &mdash; custo ${formatarNumero(problema.custosDeCalculo[celula.linha][celula.coluna])}</li>`);

    html += `<p class="mt-2 text-sm text-orange-700 font-semibold">Solução DEGENERADA. Inseridas ${celulasEpsilon.length} célula(s) &epsilon; (alocação 0) para fechar a base:</p>`;
    html += `<ul class="mt-1 text-sm text-gray-700 list-disc list-inside">${itens.join('')}</ul>`;
    return html;
}

function montarHtmlCustosReduzidos(problema, custosReduzidos, u, v, chavesBasicas, celulaEntrada) {
    const chavesDestacadas = celulaEntrada ? new Set([chaveDaCelula(celulaEntrada)]) : new Set();
    return `
        <p class="mb-3 text-sm text-gray-600">Multiplicadores obtidos das células básicas com a âncora u<sub>1</sub> = 0, e custos reduzidos &Delta;<sub>ij</sub> = c<sub>ij</sub> &minus; (u<sub>i</sub> + v<sub>j</sub>) das células não básicas:</p>
        ${montarTabelaHtml(custosReduzidos, problema, {
            u,
            v,
            chavesBasicas,
            chavesDestacadas,
            legenda: 'Verde = célula básica (não tem &Delta;). Vermelho = célula escolhida para entrar na base.',
        })}`;
}

function montarHtmlNovaAlocacao(problema, alocacao, celulasBasicas, ciclo, theta, celulaSaida) {
    const zAtual = calcularCustoTotal(alocacao, problema.custosDeCalculo);
    return `
        <p class="mt-3 text-sm text-gray-700">Ciclo fechado: <span class="text-xs bg-gray-100 px-2 py-1 rounded">${descreverCiclo(ciclo, problema)}</span></p>
        <p class="mt-2 text-sm text-gray-700">&theta; = menor alocação entre as células de sinal (&minus;) = <strong>${formatarNumero(theta)}</strong>. Sai da base: ${nomeDaCelula(celulaSaida, problema)}.</p>
        <p class="mt-3 mb-2 text-sm font-semibold text-gray-700">Nova alocação (Z = ${formatarNumero(zAtual)}):</p>
        ${montarTabelaHtml(alocacao, problema, { chavesBasicas: conjuntoDeChaves(celulasBasicas), mostrarTotais: true, marcarEpsilon: true })}`;
}

function montarEtiquetas({ problema, celulasEpsilon, resultado }) {
    const { balanceamento, rotasProibidas, maximizar } = problema;
    const etiquetas = [];

    if (balanceamento.ficticio) {
        etiquetas.push(criarEtiqueta(`Desbalanceado &rarr; ${balanceamento.ficticio.nome}`, 'orange'));
    } else {
        etiquetas.push(criarEtiqueta('Balanceado', 'green'));
    }

    if (celulasEpsilon.length > 0) {
        etiquetas.push(criarEtiqueta(`Degenerada (${celulasEpsilon.length} &epsilon;)`, 'orange'));
    } else {
        etiquetas.push(criarEtiqueta('Não degenerada', 'green'));
    }

    if (rotasProibidas.length > 0) etiquetas.push(criarEtiqueta(`${rotasProibidas.length} rota(s) proibida(s)`, 'red'));
    if (maximizar) etiquetas.push(criarEtiqueta('Maximização', 'purple'));
    if (resultado.alternativas.length > 0) etiquetas.push(criarEtiqueta('Múltiplas soluções ótimas', 'blue'));

    if (resultado.otima) {
        etiquetas.push(criarEtiqueta(`ÓTIMA em ${resultado.iteracoes} iteração(ões)`, 'green'));
    } else {
        etiquetas.push(criarEtiqueta('Interrompida sem otimalidade', 'red'));
    }

    return etiquetas.join('');
}

function montarResumoDeValores({ problema, zInicial, zFinal }) {
    const rotulo = problema.maximizar ? 'Lucro' : 'Custo';
    const rotuloGanho = problema.maximizar ? 'Ganho obtido' : 'Economia obtida';
    const ganho = problema.maximizar ? zFinal - zInicial : zInicial - zFinal;

    return criarCartao(`${rotulo} da SBF inicial`, zInicial, 'gray')
        + criarCartao(`${rotulo} ótimo`, zFinal, 'green')
        + criarCartao(rotuloGanho, ganho, 'blue');
}

function montarObservacoes({ problema, alocacao, celulasEpsilon, resultado }) {
    const { balanceamento, rotasProibidas, maximizar } = problema;
    const rotuloZ = maximizar ? 'lucro' : 'custo';
    const itens = [];

    if (balanceamento.ficticio && balanceamento.ficticio.tipo === 'coluna') {
        itens.push('<li>A coluna <strong>Cons. Fictício</strong> não existe de verdade: o que estiver alocado nela é a <strong>oferta que ficará parada</strong> no fornecedor correspondente.</li>');
    }
    if (balanceamento.ficticio && balanceamento.ficticio.tipo === 'linha') {
        itens.push('<li>A linha <strong>Forn. Fictício</strong> não existe de verdade: o que estiver alocado nela é a <strong>demanda que ficará sem atendimento</strong>.</li>');
    }
    if (celulasEpsilon.length > 0) {
        itens.push('<li>As células marcadas com <strong>&epsilon;</strong> transportam 0 unidade; elas só existem para a base ter m + n &minus; 1 células e o MODI conseguir calcular todos os u<sub>i</sub> e v<sub>j</sub>.</li>');
    }

    const rotasProibidasUsadas = rotasProibidas.filter(({ linha, coluna }) => alocacao[linha][coluna] > TOLERANCIA);
    if (rotasProibidasUsadas.length > 0) {
        itens.push(`<li class="text-red-700"><strong>Atenção:</strong> o ótimo usou ${rotasProibidasUsadas.length} rota(s) proibida(s). Isso indica que o problema é <strong>inviável</strong> com as proibições informadas.</li>`);
    } else if (rotasProibidas.length > 0) {
        itens.push('<li class="text-green-700">Nenhuma rota proibida recebeu carga: o Big-M cumpriu o papel de bloqueá-las.</li>');
    }

    if (resultado.alternativas.length > 0) {
        const nomes = resultado.alternativas.map((celula) => nomeDaCelula(celula, problema)).join(', ');
        itens.push(`<li>Existe(m) <strong>${resultado.alternativas.length}</strong> célula(s) não básica(s) com &Delta;<sub>ij</sub> = 0: ${nomes}. Colocar qualquer uma delas na base gera <strong>outra solução com o mesmo ${rotuloZ}</strong> (soluções ótimas múltiplas).</li>`);
    }

    if (itens.length === 0) return '';

    return `
        <div class="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 class="font-semibold text-yellow-800 mb-2">Leitura dos casos especiais</h4>
            <ul class="text-sm text-yellow-900 space-y-1 list-disc list-inside">${itens.join('')}</ul>
        </div>`;
}

function montarRastreio() {
    return passos.map((passo, indice) => `
        <details class="border border-gray-200 rounded-lg bg-white"${indice < 2 ? ' open' : ''}>
            <summary class="cursor-pointer select-none px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50 rounded-lg">${passo.titulo}</summary>
            <div class="px-4 pb-4 pt-1">${passo.html}</div>
        </details>`).join('');
}

function renderizarPainelOtimalidade(dados) {
    const { problema, alocacao, celulasBasicas } = dados;

    elemento('step-4').innerHTML = `
        <h2 class="text-xl font-semibold text-gray-700 border-b pb-2">4. Teste de Otimalidade (MODI + Stepping Stone)</h2>
        <div class="flex flex-wrap gap-2 mt-4">${montarEtiquetas(dados)}</div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">${montarResumoDeValores(dados)}</div>
        <h3 class="text-lg font-semibold text-gray-700 mt-8 mb-2">Matriz de alocação ótima</h3>
        ${montarTabelaHtml(alocacao, problema, { chavesBasicas: conjuntoDeChaves(celulasBasicas), mostrarTotais: true, marcarEpsilon: true })}
        ${montarObservacoes(dados)}
        <h3 class="text-lg font-semibold text-gray-700 mt-8 mb-2">Rastreio da execução</h3>
        <div class="space-y-3">${montarRastreio()}</div>`;

    mostrar('step-4');
}

function executarTesteDeOtimalidade(oferta, demanda, custos) {
    elemento('step-4').innerHTML = '';
    esconder('step-4');
    if (!elemento('executar-otimalidade').checked) return;

    passos = [];

    const problema = prepararProblema(oferta, demanda, custos);
    registrarPasso('Passo 0 - Tratamento dos casos especiais', montarHtmlCasosEspeciais(problema));

    const alocacao = resolverPeloMetodoAtual(problema.oferta, problema.demanda, problema.custosDeCalculo);
    const zInicial = calcularCustoTotal(alocacao, problema.custos);
    registrarPasso('Passo 1 - Solução Básica Factível (SBF) inicial', montarHtmlSolucaoInicial(problema, alocacao, zInicial));

    const celulasBasicas = listarCelulasBasicas(alocacao);
    const quantidadeOcupada = celulasBasicas.length;
    const celulasEpsilon = corrigirDegeneracao(problema.custosDeCalculo, celulasBasicas, problema.numLinhas, problema.numColunas);
    registrarPasso('Passo 2 - Verificação de degeneração', montarHtmlDegeneracao(problema, quantidadeOcupada, celulasEpsilon));

    const resultado = otimizar(problema, alocacao, celulasBasicas);
    const zFinal = calcularCustoTotal(alocacao, problema.custos);

    renderizarPainelOtimalidade({ problema, alocacao, celulasBasicas, celulasEpsilon, zInicial, zFinal, resultado });
}

function construirPainelCasosEspeciais(numFornecedores, numConsumidores) {
    const cabecalho = repetirHtml(numConsumidores, (coluna) =>
        `<th class="p-2 border-b border-indigo-200 font-semibold text-indigo-800">Cons. ${coluna + 1}</th>`);

    const linhas = repetirHtml(numFornecedores, (linha) => {
        const caixas = repetirHtml(numConsumidores, (coluna) => `
            <td class="p-2 border-b border-indigo-100">
                <input type="checkbox" id="proibida_${linha}_${coluna}" class="w-4 h-4 accent-red-600" title="Marcar como rota proibida">
            </td>`);

        return `
            <tr>
                <td class="p-2 font-medium text-indigo-800 border-b border-indigo-100">Fornecedor ${linha + 1}</td>
                ${caixas}
            </tr>`;
    });

    elemento('grade-proibidas').innerHTML = `
        <table class="w-full text-center border-collapse text-sm">
            <thead>
                <tr>
                    <th class="p-2 border-b border-indigo-200 font-semibold text-indigo-800">Forn. \\ Cons.</th>
                    ${cabecalho}
                </tr>
            </thead>
            <tbody>${linhas}</tbody>
        </table>`;

    mostrar('painel-casos-especiais');
}
