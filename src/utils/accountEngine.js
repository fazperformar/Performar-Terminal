// ==========================================
// 🏦 accountEngine.js — Em qual conta comprar cada ativo
// ==========================================
// Funções puras (sem React). Cada ativo mora numa conta só:
//   - evita wash sale entre contas (vender com prejuízo numa conta e
//     recomprar o mesmo ativo na outra em até 30 dias anula o prejuízo);
//   - deixa claro onde está cada coisa na hora de vender.
// Ativos que pagam renda tributada como salário (juros, REIT, JEPI) rendem
// mais dentro da conta isenta (Roth); os demais ficam bem na tributável.
// ==========================================

export const CONTAS = {
  roth: { id: "roth", nome: "Roth IRA", curto: "Roth", cor: "text-purple-300" },
  individual: {
    id: "individual",
    nome: "Individual (tributável)",
    curto: "Individual",
    cor: "text-blue-300",
  },
  brasil: { id: "brasil", nome: "Brasil", curto: "Brasil", cor: "text-emerald-300" },
};

// Ativos negociados no Brasil: não entram em conta americana.
export const ATIVOS_BRASIL = new Set(["rendaFixaBr", "ibov", "fiis"]);

// Renda tributada como salário nos EUA (juros, REIT, prêmio de opção).
export const RENDA_COMO_SALARIO = {
  sgov: "juros",
  jaaa: "juros",
  tlt: "juros",
  jepi: "renda de opções",
  vici: "dividendo de REIT",
};

export function contaPadrao(key) {
  if (ATIVOS_BRASIL.has(key)) return "brasil";
  // SGOV é caixa: fica na Individual pra ter liquidez. Os outros de renda
  // tributada como salário começam na Roth.
  if (RENDA_COMO_SALARIO[key] && key !== "sgov") return "roth";
  return "individual";
}

export function contaDoAtivo(key, contas) {
  if (ATIVOS_BRASIL.has(key)) return "brasil";
  const c = contas?.[key];
  return c === "roth" || c === "individual" ? c : contaPadrao(key);
}

const num = (v) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

// plan: itens do rebalanceamento ({ key, currentVal, suggestedBuy })
// contas: { [key]: "roth" | "individual" } escolhido pelo usuário
// espacoRoth: quanto ainda cabe na Roth este ano (0 ou vazio = não checar)
export function resumoPorConta(plan, contas, espacoRoth) {
  const total = {
    roth: { saldo: 0, comprar: 0, ativos: [] },
    individual: { saldo: 0, comprar: 0, ativos: [] },
    brasil: { saldo: 0, comprar: 0, ativos: [] },
  };
  const ineficientes = [];

  (plan || []).forEach((item) => {
    const conta = contaDoAtivo(item.key, contas);
    const t = total[conta];
    t.saldo += num(item.currentVal);
    t.comprar += num(item.suggestedBuy);
    t.ativos.push(item.key);
    if (conta === "individual" && RENDA_COMO_SALARIO[item.key] && item.key !== "sgov") {
      ineficientes.push(item.key);
    }
  });

  const espaco = num(espacoRoth);
  const excessoRoth = espaco > 0 ? Math.max(0, total.roth.comprar - espaco) : 0;

  return { total, ineficientes, excessoRoth, espacoRoth: espaco };
}
