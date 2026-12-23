// ==========================================
// 🤝 EquityStake.jsx — Aba "Participação Societária"
// ==========================================
// Simula a compra de uma fatia de um negócio privado (restaurante,
// franquia, clínica...). Todos os números ficam no Firestore do usuário
// (useCloudState); nenhum dado pessoal mora no código.
// Cálculos em src/utils/equityEngine.js.
// ==========================================

import React, { memo, useMemo } from "react";
import {
  Briefcase,
  Store,
  Handshake,
  Percent,
  LogOut,
  AlertTriangle,
  Info,
  CheckSquare,
  Square,
  TrendingUp,
  Target,
  RotateCcw,
} from "lucide-react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { useCloudState } from "../hooks/useCloudState";
import {
  DEFAULT_DEAL,
  analisarParticipacao,
  sensibilidadeVenda,
} from "../utils/equityEngine";

const CHECKLIST = [
  { id: "preco", t: "Preço e % travados por escrito" },
  { id: "recompra", t: "Regra de recompra se eu sair do emprego ou da sociedade" },
  { id: "distribuicao", t: "Política de distribuição, com mínimo para pagar o imposto" },
  { id: "divida", t: "Confirmação por escrito de dívidas do negócio" },
  { id: "contratos", t: "Prazo do aluguel e da franquia maior que meu horizonte" },
  { id: "saida", t: "Como e para quem posso vender minha parte" },
  { id: "contador", t: "Contador revisou o imposto (K-1 + salário)" },
];

const pctFmt = (v) => (v === null || v === undefined ? "n/d" : `${v.toFixed(1)}%`);

const Card = ({ icon: Icon, title, color = "text-blue-400", children }) => (
  <div className="bg-[#161b22] border border-slate-800 p-5 rounded-[1.5rem] shadow-2xl">
    <div className="flex items-center border-b border-slate-800/80 pb-3 mb-4">
      <Icon className={`w-4 h-4 mr-2 ${color}`} />
      <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">
        {title}
      </h3>
    </div>
    <div className="space-y-3">{children}</div>
  </div>
);

const Field = ({ label, value, onChange, prefix, suffix, step = "any" }) => (
  <div className="bg-[#0d1117] p-2.5 rounded-xl border border-slate-800 shadow-inner focus-within:border-blue-500/50 transition-all">
    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">
      {label}
    </label>
    <div className="flex items-center">
      {prefix && <span className="text-slate-600 font-mono mr-1.5">{prefix}</span>}
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        className="w-full bg-transparent text-base font-black text-white font-mono outline-none"
      />
      {suffix && <span className="text-slate-500 font-mono text-xs ml-1.5">{suffix}</span>}
    </div>
  </div>
);

const Kpi = ({ label, value, sub, tone = "neutral" }) => {
  const tones = {
    good: "text-emerald-400",
    bad: "text-red-400",
    warn: "text-amber-400",
    neutral: "text-white",
  };
  return (
    <div className="bg-[#161b22] border border-slate-800 p-4 rounded-2xl shadow-xl">
      <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
        {label}
      </div>
      <div className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${tones[tone]}`}>
        {value}
      </div>
      {sub && <div className="text-[10px] text-slate-400 font-medium mt-1">{sub}</div>}
    </div>
  );
};

const Alerta = ({ tone = "warn", children }) => {
  const cls =
    tone === "bad"
      ? "bg-red-500/10 border-red-500/30 text-red-100/90"
      : tone === "info"
      ? "bg-blue-500/10 border-blue-500/20 text-blue-100/90"
      : "bg-amber-500/10 border-amber-500/30 text-amber-100/90";
  const Icon = tone === "info" ? Info : AlertTriangle;
  return (
    <div className={`flex items-start gap-3 border p-3.5 rounded-2xl ${cls}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
      <p className="text-xs leading-relaxed font-medium">{children}</p>
    </div>
  );
};

const EquityStake = memo(function EquityStake({ formatUSD, isGuidedMode }) {
  const [dealRaw, setDeal] = useCloudState(DEFAULT_DEAL, "fp_eq_deal");
  const [checks, setChecks] = useCloudState({}, "fp_eq_checklist");
  const deal = useMemo(() => ({ ...DEFAULT_DEAL, ...(dealRaw || {}) }), [dealRaw]);
  const set = (k) => (v) => setDeal((prev) => ({ ...DEFAULT_DEAL, ...(prev || {}), [k]: v }));

  const a = useMemo(() => analisarParticipacao(deal), [deal]);
  const sens = useMemo(() => sensibilidadeVenda(deal), [deal]);

  const caixaMes = a.caixaMesAno2;
  const caixaAno1 = a.ano1.dist - a.ano1.pag - a.ano1.imp;
  const bateRegua = a.tir !== null && a.tir >= deal.regua;
  const pesoSaida =
    a.tir !== null && a.tirVendaPeloCusto !== null ? a.tir - a.tirVendaPeloCusto : null;
  const feitos = CHECKLIST.filter((c) => checks?.[c.id]).length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {isGuidedMode && (
        <Alerta tone="info">
          <strong>Como usar:</strong> preencha o negócio, a compra e a saída
          com os números reais (P&amp;L, proposta por escrito). O terminal
          calcula quanto a sua parte rende por ano (TIR), compara com a sua
          carteira e mostra a venda semanal mínima para valer a pena.
        </Alerta>
      )}

      {/* TÍTULO */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter uppercase italic flex items-center">
            <Briefcase className="w-6 h-6 mr-2 text-emerald-500" /> Participação
            Societária
          </h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">
            Vale a pena comprar a minha parte?
          </p>
        </div>
        <input
          value={deal.nome}
          onChange={(e) => set("nome")(e.target.value)}
          className="bg-[#0d1117] border border-slate-800 rounded-xl px-3 py-2 text-sm font-black text-white outline-none focus:border-blue-500/50 w-full sm:w-64"
          placeholder="Nome do negócio"
        />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Kpi
          label="Retorno anual (TIR)"
          value={pctFmt(a.tir)}
          sub={`Régua da carteira: ${deal.regua}%`}
          tone={a.tir === null ? "bad" : bateRegua ? "good" : "bad"}
        />
        <Kpi
          label="Ganho vs carteira"
          value={a.ganhoVsCarteira === null ? "n/d" : formatUSD(a.ganhoVsCarteira)}
          sub={`Na saída, em ${deal.anosSaida} ano(s)`}
          tone={a.ganhoVsCarteira === null ? "bad" : a.ganhoVsCarteira >= 0 ? "good" : "bad"}
        />
        <Kpi
          label="Venda semanal mínima"
          value={a.vendaMinima === null ? "n/d" : formatUSD(a.vendaMinima)}
          sub={`Hoje: ${formatUSD(deal.vendaSemanal)}`}
          tone={
            a.vendaMinima === null
              ? "bad"
              : deal.vendaSemanal >= a.vendaMinima
              ? "good"
              : "bad"
          }
        />
        <Kpi
          label="Caixa no seu bolso / mês"
          value={formatUSD(caixaMes)}
          sub={`Média do ${deal.anosSaida * 12 > 12 ? "2º" : "1º"} ano: distribuição − imposto − parcela`}
          tone={caixaMes >= 0 ? "good" : "bad"}
        />
        <Kpi
          label="Valuation implícito"
          value={formatUSD(a.valuationImplicito)}
          sub={
            a.multiploPago === null
              ? "Sem lucro estimado"
              : `${a.multiploPago.toFixed(1)}x o lucro da sua parte`
          }
        />
      </div>

      {/* ALERTAS */}
      <div className="space-y-2">
        {a.semHorizonte && (
          <Alerta tone="bad">
            Preencha em <strong>Vender em</strong> quantos anos você pretende
            vender a parte. Sem isso não dá para calcular o retorno.
          </Alerta>
        )}
        {pesoSaida !== null && pesoSaida > 3 && (
          <Alerta>
            <strong>O preço de venda manda no resultado.</strong> Vendendo
            pelo que pagou, a TIR cai de {pctFmt(a.tir)} para{" "}
            {pctFmt(a.tirVendaPeloCusto)}, e a venda semanal mínima sobe para{" "}
            {a.vendaMinimaPeloCusto === null
              ? "um nível fora do alcance"
              : formatUSD(a.vendaMinimaPeloCusto)}
            . Só conte com {formatUSD(a.precoSaidaBruto)} na saída se houver
            comprador e regra escrita.
          </Alerta>
        )}
        {a.impostoFantasma && (
          <Alerta tone="bad">
            <strong>Imposto maior que a distribuição.</strong> Você paga
            imposto sobre o lucro da sua parte, distribuído ou não. Com payout
            de {deal.payout}% e imposto de {deal.imposto}%, sai dinheiro do seu
            bolso todo ano. Peça um mínimo de distribuição para cobrir o
            imposto.
          </Alerta>
        )}
        {caixaAno1 < 0 && (
          <Alerta>
            <strong>Primeiro ano no negativo:</strong>{" "}
            {formatUSD(caixaAno1)} no ano (carência de {deal.carenciaMeses}{" "}
            meses, {deal.mesesSemDistribuicao} meses sem distribuição e a
            parcela de {formatUSD(a.parcela)}/mês). Garanta a reserva de
            emergência antes de assinar.
          </Alerta>
        )}
        {a.paybackMeses === null && !a.semHorizonte && (
          <Alerta>
            O dinheiro de volta só vem na venda: as distribuições não pagam a
            entrada dentro de {deal.anosSaida} ano(s).
          </Alerta>
        )}
        {deal.trabalhaNoNegocio && (
          <Alerta>
            <strong>Concentração:</strong> salário, bônus e participação
            dependem do mesmo negócio. Se o negócio vai mal, as três caem
            juntas. Mantenha a carteira e a reserva fora dele.
          </Alerta>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ENTRADAS */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <Card icon={Store} title="O negócio" color="text-emerald-400">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Venda semanal média" prefix="$" value={deal.vendaSemanal} onChange={set("vendaSemanal")} />
              <Field label="Ponto de equilíbrio / sem." prefix="$" value={deal.equilibrioSemanal} onChange={set("equilibrioSemanal")} />
            </div>
            <Field
              label="Margem sobre a venda acima do equilíbrio"
              suffix="%"
              value={deal.margemContribuicao}
              onChange={set("margemContribuicao")}
            />
            <div className="text-[10px] text-slate-400 font-medium">
              Lucro estimado do negócio: <strong className="text-white font-mono">{formatUSD(a.lucroNegocio)}</strong>/ano.
              Sua parte: <strong className="text-white font-mono">{formatUSD(a.lucroSuaParte)}</strong>/ano.
            </div>
          </Card>

          <Card icon={Handshake} title="A compra" color="text-blue-400">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Preço total" prefix="$" value={deal.preco} onChange={set("preco")} />
              <Field label="% comprada" suffix="%" value={deal.pct} onChange={set("pct")} />
              <Field label="Parte financiada" prefix="$" value={deal.financiado} onChange={set("financiado")} />
              <Field label="Juros ao ano" suffix="%" value={deal.jurosAno} onChange={set("jurosAno")} />
              <Field label="Prazo" suffix="meses" step="1" value={deal.prazoMeses} onChange={set("prazoMeses")} />
              <div className="bg-[#0d1117] p-2.5 rounded-xl border border-slate-800">
                <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Parcela</div>
                <div className="text-base font-black text-amber-400 font-mono">{formatUSD(a.parcela)}/mês</div>
              </div>
            </div>
            <div className="text-[10px] text-slate-400 font-medium">
              À vista: <strong className="text-white font-mono">{formatUSD(a.entradaVista)}</strong>
            </div>
          </Card>

          <Card icon={Percent} title="Distribuição e imposto" color="text-amber-400">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Lucro distribuído" suffix="%" value={deal.payout} onChange={set("payout")} />
              <Field label="Imposto sobre o lucro" suffix="%" value={deal.imposto} onChange={set("imposto")} />
              <Field label="Meses/ano sem distribuição" step="1" value={deal.mesesSemDistribuicao} onChange={set("mesesSemDistribuicao")} />
              <Field label="Carência até a 1ª" suffix="meses" step="1" value={deal.carenciaMeses} onChange={set("carenciaMeses")} />
            </div>
          </Card>

          <Card icon={LogOut} title="Saída e régua" color="text-purple-400">
            <div className="flex gap-2">
              {[
                { id: "fixo", t: "Preço fixo" },
                { id: "multiplo", t: "Múltiplo do lucro" },
              ].map((o) => (
                <button
                  key={o.id}
                  onClick={() => set("modoSaida")(o.id)}
                  className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                    deal.modoSaida === o.id
                      ? "bg-blue-600 text-white border-blue-500"
                      : "bg-[#0d1117] text-slate-500 border-slate-800 hover:text-slate-300"
                  }`}
                >
                  {o.t}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Vender em" suffix="anos" value={deal.anosSaida} onChange={set("anosSaida")} />
              {deal.modoSaida === "multiplo" ? (
                <Field label="Múltiplo do lucro da parte" suffix="x" value={deal.multiploSaida} onChange={set("multiploSaida")} />
              ) : (
                <Field label="Preço de venda" prefix="$" value={deal.precoSaida} onChange={set("precoSaida")} />
              )}
              <Field label="Régua: retorno da carteira" suffix="% a.a." value={deal.regua} onChange={set("regua")} />
              <button
                onClick={() => set("trabalhaNoNegocio")(!deal.trabalhaNoNegocio)}
                className="bg-[#0d1117] p-2.5 rounded-xl border border-slate-800 text-left flex items-center gap-2"
              >
                {deal.trabalhaNoNegocio ? (
                  <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-600 shrink-0" />
                )}
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Trabalho neste negócio
                </span>
              </button>
            </div>
          </Card>
        </div>

        {/* RESULTADOS */}
        <div className="lg:col-span-7 space-y-6">
          <Card icon={TrendingUp} title="Retorno conforme a venda semanal" color="text-emerald-400">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={sens} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="venda"
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    stroke="#64748b"
                    fontSize={10}
                  />
                  <YAxis tickFormatter={(v) => `${v}%`} stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{ background: "#0d1117", border: "1px solid #334155", borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(v) => `Venda semanal ${formatUSD(v)}`}
                    formatter={(v) => [`${v}%`, "TIR"]}
                  />
                  <ReferenceLine
                    y={deal.regua}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{ value: `Régua ${deal.regua}%`, fill: "#f59e0b", fontSize: 10, position: "insideTopLeft" }}
                  />
                  <ReferenceLine
                    x={sens.reduce((best, p) =>
                      Math.abs(p.venda - deal.vendaSemanal) < Math.abs(best.venda - deal.vendaSemanal) ? p : best,
                      sens[0]
                    ).venda}
                    stroke="#3b82f6"
                    strokeDasharray="4 4"
                    label={{ value: "Hoje", fill: "#3b82f6", fontSize: 10, position: "top" }}
                  />
                  <Line type="monotone" dataKey="tir" stroke="#10b981" strokeWidth={2.5} dot={false} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">
              Linha verde acima da amarela: a participação rende mais que a
              carteira. A venda semanal do negócio é o que você controla.
            </p>
          </Card>

          <Card icon={Target} title="Primeiro ano, mês a mês somado" color="text-blue-400">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { t: "Distribuições", v: a.ano1.dist, c: "text-emerald-400" },
                { t: "Parcelas", v: -a.ano1.pag, c: "text-amber-400" },
                { t: "Imposto", v: -a.ano1.imp, c: "text-red-400" },
                { t: "Líquido", v: caixaAno1, c: caixaAno1 >= 0 ? "text-emerald-400" : "text-red-400" },
              ].map((x) => (
                <div key={x.t} className="bg-[#0d1117] p-3 rounded-xl border border-slate-800">
                  <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">{x.t}</div>
                  <div className={`text-base font-black font-mono ${x.c}`}>{formatUSD(x.v)}</div>
                </div>
              ))}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">
              Payback só com distribuições:{" "}
              <strong className="text-white">
                {a.paybackMeses === null ? "não acontece antes da venda" : `${a.paybackMeses} meses`}
              </strong>
            </div>
          </Card>

          <Card icon={CheckSquare} title={`Antes de assinar (${feitos}/${CHECKLIST.length})`} color="text-purple-400">
            {CHECKLIST.map((c) => {
              const ok = !!checks?.[c.id];
              return (
                <button
                  key={c.id}
                  onClick={() => setChecks((p) => ({ ...(p || {}), [c.id]: !ok }))}
                  className="w-full flex items-center gap-3 text-left bg-[#0d1117] p-2.5 rounded-xl border border-slate-800 hover:border-slate-700 transition-all"
                >
                  {ok ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <span className={`text-xs font-medium ${ok ? "text-slate-500 line-through" : "text-slate-200"}`}>
                    {c.t}
                  </span>
                </button>
              );
            })}
          </Card>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] text-slate-500 font-medium">
              Estimativa para decisão, não é recomendação de investimento nem
              orientação fiscal.
            </p>
            <button
              onClick={() => setDeal(DEFAULT_DEAL)}
              className="flex items-center text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-slate-300 shrink-0"
            >
              <RotateCcw className="w-3 h-3 mr-1" /> Zerar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default EquityStake;
