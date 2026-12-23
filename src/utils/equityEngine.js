// ==========================================
// 🤝 equityEngine.js — Participação em negócio privado
// ==========================================
// Funções puras (sem React). Modelo mensal de fluxo de caixa de quem compra
// uma fatia de um negócio fechado (restaurante, franquia, clínica...):
//   - entrada à vista + parte financiada pelo vendedor (tabela Price)
//   - lucro estimado pela venda semanal acima do ponto de equilíbrio
//   - distribuição (payout) x imposto sobre o lucro alocado (K-1 nos EUA:
//     o imposto vem sobre o lucro da sua parte, distribuído ou não)
//   - meses sem distribuição no ano e carência inicial
//   - saída por preço fixo ou múltiplo do lucro da sua parte
// ==========================================

const n = (v, f = 0) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : f;
};

export const DEFAULT_DEAL = {
  nome: "Meu negócio",
  preco: 100000,
  pct: 10,
  financiado: 20000,
  jurosAno: 4.5,
  prazoMeses: 24,
  vendaSemanal: 40000,
  equilibrioSemanal: 34000,
  margemContribuicao: 35,
  payout: 80,
  imposto: 30,
  mesesSemDistribuicao: 3,
  carenciaMeses: 3,
  anosSaida: 2,
  modoSaida: "fixo", // "fixo" | "multiplo"
  precoSaida: 125000,
  multiploSaida: 3,
  regua: 13,
  trabalhaNoNegocio: true,
};

export function parcelaPrice(valor, jurosAno, meses) {
  const L = n(valor);
  const m = Math.max(0, Math.round(n(meses)));
  if (L <= 0 || m === 0) return 0;
  const r = n(jurosAno) / 100 / 12;
  if (r === 0) return L / m;
  return (L * r) / (1 - Math.pow(1 + r, -m));
}

function saldoDevedor(valor, jurosAno, meses, pagos) {
  const L = n(valor);
  const m = Math.max(0, Math.round(n(meses)));
  if (L <= 0 || pagos >= m) return 0;
  const r = n(jurosAno) / 100 / 12;
  const p = parcelaPrice(L, jurosAno, m);
  if (r === 0) return L - p * pagos;
  return L * Math.pow(1 + r, pagos) - (p * (Math.pow(1 + r, pagos) - 1)) / r;
}

export function lucroAnualNegocio(d, vendaSemanal = d.vendaSemanal) {
  const excedente = n(vendaSemanal) - n(d.equilibrioSemanal);
  return Math.max(0, excedente * 52 * (n(d.margemContribuicao) / 100));
}

// Fluxo mensal do comprador: índice 0 = dia da compra.
export function fluxoMensal(d, vendaSemanal = d.vendaSemanal) {
  const pct = n(d.pct) / 100;
  const financiado = Math.min(n(d.financiado), n(d.preco));
  // horizonte vazio ou zero (ex.: campo apagado enquanto digita): sem fluxo
  // depois da compra, e a TIR fica "n/d" em vez de um número absurdo
  const meses = Math.max(0, Math.round(n(d.anosSaida) * 12));
  const parcela = parcelaPrice(financiado, d.jurosAno, d.prazoMeses);
  const prazo = Math.round(n(d.prazoMeses));

  const lucroSuaParte = lucroAnualNegocio(d, vendaSemanal) * pct;
  const semDist = Math.min(11, Math.max(0, Math.round(n(d.mesesSemDistribuicao))));
  const mesesComDist = 12 - semDist;
  const distMes = (lucroSuaParte * (n(d.payout) / 100)) / mesesComDist;
  const impostoMes = (lucroSuaParte * (n(d.imposto) / 100)) / 12;
  const carencia = Math.max(0, Math.round(n(d.carenciaMeses)));

  const fluxos = [-(n(d.preco) - financiado)];
  const detalhe = [];
  for (let t = 1; t <= meses; t++) {
    const mesDoAno = (t - 1) % 12; // 0..11, os primeiros "semDist" ficam sem distribuição
    const dist = t > carencia && mesDoAno >= semDist ? distMes : 0;
    const pag = t <= prazo ? parcela : 0;
    // imposto só existe a partir de quando há lucro alocado (pós-carência)
    const imp = t > carencia ? impostoMes : 0;
    let f = dist - pag - imp;
    let saida = 0;
    if (t === meses) {
      const bruto =
        d.modoSaida === "multiplo"
          ? lucroSuaParte * n(d.multiploSaida)
          : n(d.precoSaida);
      saida = bruto - saldoDevedor(financiado, d.jurosAno, prazo, Math.min(t, prazo));
      f += saida;
    }
    fluxos.push(f);
    detalhe.push({ t, dist, pag, imp, saida, liquido: f });
  }
  return { fluxos, detalhe, parcela, lucroSuaParte, distMes, impostoMes };
}

export function vpl(fluxos, taxaMes) {
  return fluxos.reduce((acc, f, t) => acc + f / Math.pow(1 + taxaMes, t), 0);
}

// TIR anual (%) por bisseção. null quando não há troca de sinal.
export function tirAnual(fluxos) {
  // sem pelo menos 1 mês depois da compra não há retorno anual que faça sentido
  if (!Array.isArray(fluxos) || fluxos.length < 2) return null;
  let lo = -0.99;
  let hi = 1;
  let vLo = vpl(fluxos, lo);
  const vHi = vpl(fluxos, hi);
  if (!Number.isFinite(vLo) || vLo * vHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const v = vpl(fluxos, mid);
    if (Math.abs(v) < 1e-6) {
      lo = hi = mid;
      break;
    }
    if (v * vLo > 0) {
      lo = mid;
      vLo = v;
    } else hi = mid;
  }
  return (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100;
}

const taxaMesDe = (anualPct) => Math.pow(1 + n(anualPct) / 100, 1 / 12) - 1;

// Venda semanal mínima para o negócio render igual à régua.
export function vendaMinimaParaRegua(d) {
  if (Math.round(n(d.anosSaida) * 12) < 1) return null;
  const r = taxaMesDe(d.regua);
  const f = (v) => vpl(fluxoMensal(d, v).fluxos, r);
  let lo = n(d.equilibrioSemanal);
  let hi = Math.max(lo * 4, n(d.vendaSemanal) * 4, 1);
  if (f(lo) >= 0) return lo;
  if (f(hi) < 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) >= 0) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function analisarParticipacao(d) {
  const { fluxos, detalhe, parcela, lucroSuaParte, distMes, impostoMes } =
    fluxoMensal(d);
  const lucroNegocio = lucroAnualNegocio(d);
  const valuationImplicito = n(d.pct) > 0 ? n(d.preco) / (n(d.pct) / 100) : 0;
  const multiploPago =
    lucroSuaParte > 0 ? n(d.preco) / lucroSuaParte : null;
  const tir = tirAnual(fluxos);

  // valor, na data da saída, de fazer o negócio em vez de deixar o mesmo
  // dinheiro rendendo a régua (positivo = negócio ganha da carteira)
  const r = taxaMesDe(d.regua);
  const semHorizonte = fluxos.length < 2;
  const ganhoVsCarteira = semHorizonte
    ? null
    : vpl(fluxos, r) * Math.pow(1 + r, fluxos.length - 1);

  // payback sem contar a venda
  let acum = fluxos[0];
  let paybackMeses = null;
  for (const linha of detalhe) {
    acum += linha.liquido - linha.saida;
    if (acum >= 0) {
      paybackMeses = linha.t;
      break;
    }
  }

  // primeiro ano cheio pós-carência, sem a saída
  const ano1 = detalhe.slice(0, 12).reduce(
    (a, l) => ({
      dist: a.dist + l.dist,
      pag: a.pag + l.pag,
      imp: a.imp + l.imp,
    }),
    { dist: 0, pag: 0, imp: 0 }
  );
  // média mensal do 2º ano (ou do 1º, se o horizonte for menor), sem a venda
  const ano2 = detalhe.length > 12 ? detalhe.slice(12, 24) : detalhe;
  const caixaMesAno2 =
    ano2.reduce((acc, l) => acc + l.liquido - l.saida, 0) / Math.max(1, ano2.length);
  const caixaAnoCheio =
    lucroSuaParte * (n(d.payout) / 100) - lucroSuaParte * (n(d.imposto) / 100);

  // mesmo negócio, mas vendendo pelo que pagou: mostra quanto do retorno
  // depende só do preço de saída que você supôs
  const pelaCusto = { ...d, modoSaida: "fixo", precoSaida: n(d.preco) };
  const tirVendaPeloCusto = tirAnual(fluxoMensal(pelaCusto).fluxos);
  const vendaMinimaPeloCusto = vendaMinimaParaRegua(pelaCusto);
  const precoSaidaBruto =
    d.modoSaida === "multiplo"
      ? lucroSuaParte * n(d.multiploSaida)
      : n(d.precoSaida);

  return {
    semHorizonte,
    lucroNegocio,
    tirVendaPeloCusto,
    vendaMinimaPeloCusto,
    precoSaidaBruto,
    lucroSuaParte,
    valuationImplicito,
    multiploPago,
    parcela,
    distMes,
    impostoMes,
    tir,
    ganhoVsCarteira,
    paybackMeses,
    ano1,
    caixaAnoCheio,
    caixaMesAno2,
    impostoFantasma: n(d.imposto) > n(d.payout),
    vendaMinima: vendaMinimaParaRegua(d),
    entradaVista: n(d.preco) - Math.min(n(d.financiado), n(d.preco)),
  };
}

export function sensibilidadeVenda(d, pontos = 13) {
  const base = n(d.equilibrioSemanal);
  const topo = Math.max(n(d.vendaSemanal) * 1.3, base * 1.4);
  const ini = base * 1.02;
  const out = [];
  for (let i = 0; i < pontos; i++) {
    const v = ini + ((topo - ini) * i) / (pontos - 1);
    const tir = tirAnual(fluxoMensal(d, v).fluxos);
    out.push({
      venda: Math.round(v),
      tir: tir === null ? null : Math.round(tir * 10) / 10,
    });
  }
  return out;
}
