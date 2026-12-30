import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const TITLE = "100 Maneiras de Ganhar Dinheiro com IA — Edição 2027";
const DESCRIPTION = "Descubra 100 oportunidades de serviços, produtos digitais e negócios com inteligência artificial. Ebook em português com 74 páginas, 100 prompts e planos práticos de ação.";
const CHECKOUT_URL = "https://pay.kiwify.com.br/ftF33Zg";
const PAGE_URL = "https://blog.rankcore.ai/br";
const COVER = "/ebook-100-ia-cover.jpg";
const SAMPLE = "/ebook-100-ia-amostra.jpg";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    type: "website",
    locale: "pt_BR",
    siteName: "RankCore AI",
    images: [{ url: COVER, width: 716, height: 1034, alt: "Capa do ebook RankCore AI" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [COVER],
  },
};

const topics = [
  ["Marketing e conteúdo", "Posts, roteiros, anúncios, newsletters e textos de vendas."],
  ["Design e criação", "Miniaturas, apresentações, mockups e materiais visuais."],
  ["Comércio e atendimento", "Chatbots, catálogos, FAQs e experiência do cliente."],
  ["Produtividade", "Planilhas, rotinas administrativas e organização de processos."],
  ["Automação e agentes", "Fluxos de trabalho, alertas e assistentes inteligentes."],
  ["Sites, dados e código", "Sites, protótipos, dashboards e documentação técnica."],
  ["Educação e carreira", "Aulas, materiais de estudo, currículos e treinamentos."],
  ["Produtos digitais", "Ebooks, bibliotecas de prompts, templates e assinaturas."],
  ["Negócios locais", "Soluções digitais para lojas, restaurantes e prestadores."],
  ["Consultoria", "Diagnósticos, implantação e serviços recorrentes de IA."],
] as const;

const faq = [
  ["Preciso saber programar?", "Não para começar. O guia apresenta oportunidades para iniciantes e também ideias técnicas que exigem estudo e prática. Escolha uma ideia compatível com a sua experiência."],
  ["O que está incluído?", "Um ebook em PDF com 74 páginas, 100 ideias de negócio, 100 prompts para adaptar, exemplos de preços, modelos de abordagem e planos de ação de 24 horas e 30 dias."],
  ["O ebook garante que vou ganhar dinheiro?", "Não. Os resultados dependem da demanda, das suas competências, do custo de aquisição de clientes e da qualidade de cada entrega. As faixas de preço são exemplos, não garantias de faturamento."],
  ["Como vou receber o ebook?", "Quando as vendas forem liberadas, as instruções de acesso serão enviadas após a confirmação do pagamento. A entrega digital protegida está sendo preparada."],
  ["Qual é a política de reembolso?", "Consulte a política de reembolso do site e os termos apresentados pela Kiwify no checkout."],
] as const;

const stats = [
  ["100", "ideias de negócio"],
  ["100", "prompts práticos"],
  ["74", "páginas em português"],
  ["10", "áreas de atuação"],
] as const;

const wrap = "mx-auto w-[min(1120px,calc(100%-32px))] md:w-[min(1120px,calc(100%-64px))]";
const kicker = "mb-3 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#29d6ee]";
const pendingBtn = "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#3b5663] bg-[#12242c] px-5 py-3 text-center text-[1.02rem] font-bold text-[#c2d1da]";
const buyBtn = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#29d6ee] bg-[#29d6ee] px-5 py-3 text-center text-[1.02rem] font-bold text-[#041318] transition hover:bg-[#85f2ff]";
const textLink = "inline-flex min-h-11 items-center gap-2 text-[0.95rem] font-semibold text-[#8feaf7] underline underline-offset-4 hover:text-[#f5fcff]";

function PurchaseAction({ enabled, compact = false }: { enabled: boolean; compact?: boolean }) {
  if (enabled) {
    return (
      <a className={buyBtn} href={CHECKOUT_URL}>
        {compact ? "Comprar por R$ 24,99" : "Quero meu ebook"} <span aria-hidden="true">→</span>
      </a>
    );
  }
  return <span className={pendingBtn}>Vendas em preparação</span>;
}

function PriceBlock({ label, note }: { label: string; note: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[0.82rem] text-[#b2c3cf]">{label}</span>
      <strong className="text-[2.35rem] leading-none tracking-[-0.045em] text-[#f8fcff] tabular-nums">R$ 24,99</strong>
      <small className="text-[0.8rem] text-[#b2c3cf]">{note}</small>
    </div>
  );
}

export default function BrazilianEbookPage() {
  // Enable only after the Kiwify producer account and protected delivery have
  // both been validated. Checkout never points to an unverified destination.
  const enabled = process.env.RANKCORE_EBOOK_BR_SALES_ENABLED === "true";

  return (
    <article lang="pt-BR" className="overflow-x-hidden bg-[#080e15] text-[#f3f8fc]">
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_80%_20%,#0b2b3b_0%,#0a1721_38%,#080e15_74%)] py-8 md:py-14 lg:py-16" aria-labelledby="ebook-title">
        <div className={`${wrap} grid items-start gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(280px,0.88fr)] lg:grid-rows-[auto_auto_auto] lg:gap-x-14 lg:gap-y-6`}>
          <div className="min-w-0 lg:col-start-1">
            <p className={kicker}>Ebook em português · Edição 2027</p>
            <h1 id="ebook-title" className="text-[clamp(2.15rem,8vw,4.4rem)] font-extrabold leading-[1.05] tracking-[-0.055em] text-[#f6faff]">
              <span className="block text-[#29d6ee]">100 maneiras</span>
              {" "}de ganhar dinheiro com IA
            </h1>
            <p className="mt-4 max-w-xl text-[1.05rem] leading-7 text-[#c8d7e1] md:mt-5 md:text-[1.18rem] md:leading-8">
              Da primeira ideia ao primeiro cliente. Aprenda a transformar inteligência artificial em serviços, produtos digitais e oportunidades reais de negócio.
            </p>
          </div>

          <div className="flex min-w-0 flex-col items-center gap-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-center">
            <div className="w-[min(100%,250px)] overflow-hidden rounded-md border border-[#365568] shadow-[16px_19px_0_-10px_#455760,0_28px_70px_#0009] md:w-[min(100%,320px)]">
              <Image
                src={COVER}
                alt="Capa do ebook 100 Maneiras de Ganhar Dinheiro com IA, edição 2027, com logo da RankCore AI"
                width={716}
                height={1034}
                sizes="(max-width: 767px) 70vw, 320px"
                preload
                className="h-auto w-full"
              />
            </div>
            <p className="text-center text-[0.82rem] text-[#b2c3cf]">Livro digital · 74 páginas · RankCore AI</p>
          </div>

          <div className="w-full rounded-2xl border border-[#31566a] bg-[#0d1c26] p-5 shadow-[0_16px_40px_#0006] lg:col-start-1">
            <PriceBlock label="Preço de lançamento" note="Pagamento único" />
            <div className="mt-4">
              <PurchaseAction enabled={enabled} />
            </div>
            <p className="mt-3 text-[0.82rem] leading-5 text-[#a6b8c5]">
              {enabled ? "Pagamento processado pela Kiwify. Produto digital em PDF." : "O checkout será liberado assim que a configuração de venda e entrega estiver concluída."}
            </p>
          </div>

          <div className="min-w-0 lg:col-start-1">
            <ul className="grid gap-2.5 text-[0.98rem] text-[#e1e9ef]">
              {[
                "100 ideias práticas para diferentes níveis de experiência",
                "100 prompts adaptáveis para começar a executar",
                "Preços ilustrativos e estratégias para conquistar clientes",
              ].map((item) => (
                <li key={item} className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-2.5">
                  <span className="mt-0.5 grid h-[22px] w-[22px] place-items-center rounded-full border border-[#295b66] bg-[#10303a] text-[0.75rem] font-extrabold text-[#29d6ee]" aria-hidden="true">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a href="#amostra" className={`${textLink} mt-4`}>Veja uma amostra do ebook <span aria-hidden="true">↓</span></a>
          </div>
        </div>
      </section>

      <div className="border-y border-[#263a47] bg-[#0c1720] py-6 md:py-8" aria-label="Conteúdo do ebook">
        <div className={`${wrap} grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4`}>
          {stats.map(([value, label]) => (
            <div key={label} className="flex flex-col items-center gap-1 rounded-xl border border-[#263a47] bg-[#0e1b24] px-3 py-4 text-center">
              <strong className="text-[clamp(1.8rem,4vw,2.6rem)] leading-none tracking-[-0.035em] text-[#29d6ee]">{value}</strong>
              <span className="text-[0.82rem] leading-5 text-[#c1cfd8] md:text-[0.9rem]">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <section className="scroll-mt-24 py-14 md:py-20" id="conteudo">
        <div className={wrap}>
          <div className="mb-8 max-w-3xl">
            <p className={kicker}>Conhecimento aplicado</p>
            <h2 className="text-[clamp(1.7rem,4vw,2.8rem)] font-bold leading-[1.12] tracking-[-0.045em] text-[#f5f9fd]">Encontre uma oportunidade que combina com você.</h2>
            <p className="mt-4 text-[1.05rem] leading-7 text-[#b2c3cf]">O ebook organiza 100 ideias em dez capítulos. Cada ideia explica para quem vender, o que entregar, como executar, quanto cobrar como referência e como abordar clientes.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {topics.map(([title, description], index) => (
              <div className="grid grid-cols-[42px_minmax(0,1fr)] items-start gap-3.5 rounded-xl border border-[#263a47] bg-[#0e1b24] p-4 md:p-5" key={title}>
                <span className="grid h-[42px] w-[42px] place-items-center rounded-lg bg-[#13303c] text-[0.84rem] font-bold text-[#81e8f7]">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-[1.08rem] font-bold leading-snug tracking-[-0.02em] text-[#f4f9fd]">{title}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-6 text-[#b2c3cf]">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 border-y border-[#263a47] bg-[#0d1922] py-14 md:py-20" id="amostra" aria-labelledby="sample-title">
        <div className={`${wrap} grid items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16`}>
          <div className="order-2 mx-auto w-full max-w-[340px] overflow-hidden rounded-xl shadow-[0_16px_50px_#0005] lg:order-1 lg:max-w-[385px]">
            <Image
              src={SAMPLE}
              alt="Amostra interna do ebook — ideias de posts para redes sociais e roteiros para Reels e Shorts"
              width={716}
              height={1034}
              sizes="(max-width: 767px) 88vw, 410px"
              className="h-auto w-full"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className={kicker}>Veja por dentro</p>
            <h2 id="sample-title" className="text-[clamp(1.7rem,4vw,2.8rem)] font-bold leading-[1.12] tracking-[-0.045em] text-[#f5f9fd]">Menos teoria. Mais aplicação.</h2>
            <p className="mt-4 text-[1.05rem] leading-7 text-[#b2c3cf]">Não é apenas uma lista de ideias. Cada oportunidade traz um pequeno roteiro de execução, um modelo de prompt e uma sugestão de como encontrar o seu primeiro cliente.</p>
            <ol className="relative mt-7 grid gap-0 border-l border-[#2b4654] pl-6">
              {[
                ["01", "Escolha uma ideia", "Identifique um problema que você consegue resolver."],
                ["02", "Crie uma demonstração", "Use os prompts e revise os resultados antes de oferecer o serviço."],
                ["03", "Teste sua oferta", "Converse com potenciais clientes e ajuste seu preço e escopo."],
              ].map(([num, title, description]) => (
                <li key={num} className="relative pb-6 last:pb-0">
                  <span className="absolute -left-[31px] top-0 grid h-6 w-6 place-items-center rounded-full border border-[#29d6ee] bg-[#0d1922] text-[0.68rem] font-bold text-[#29d6ee]">{num}</span>
                  <h3 className="text-[1.08rem] font-bold text-[#f4f9fd]">{title}</h3>
                  <p className="mt-1 text-[0.95rem] leading-6 text-[#b2c3cf]">{description}</p>
                </li>
              ))}
            </ol>
            <a className={`${textLink} mt-6`} href={SAMPLE} target="_blank" rel="noopener noreferrer">Abrir amostra em tamanho maior <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20" aria-labelledby="bonus-title">
        <div className={wrap}>
          <div className="mb-8 max-w-3xl">
            <p className={kicker}>Incluído no ebook</p>
            <h2 id="bonus-title" className="text-[clamp(1.7rem,4vw,2.8rem)] font-bold leading-[1.12] tracking-[-0.045em] text-[#f5f9fd]">Um plano para sair do papel.</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              ["24h", "Primeiro dia", "Um roteiro de validação da oferta para suas primeiras 24 horas."],
              ["30d", "Plano de 30 dias", "Organize pesquisa, entrega, revisão e crescimento sustentável."],
              ["+", "Modelos de venda", "Abordagem, proposta, entrega e checklist de qualidade."],
            ].map(([mark, title, description]) => (
              <div className="rounded-xl border border-[#263a47] bg-[#101d26] p-5 md:p-6" key={title}>
                <span className="mb-3 block text-[1.8rem] font-bold leading-none text-[#29d6ee]">{mark}</span>
                <h3 className="text-[1.08rem] font-bold text-[#f4f9fd]">{title}</h3>
                <p className="mt-2 text-[0.95rem] leading-6 text-[#b2c3cf]">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 pb-8 pt-2 md:pb-12" id="comprar" aria-labelledby="offer-title">
        <div className={`${wrap} grid items-center gap-6 rounded-2xl border border-[#31566a] bg-[linear-gradient(110deg,#102936,#10212b)] p-5 md:grid-cols-[minmax(0,1fr)_minmax(240px,0.52fr)] md:gap-10 md:p-10`}>
          <div>
            <p className={kicker}>RankCore AI · Edição brasileira</p>
            <h2 id="offer-title" className="text-[clamp(1.7rem,4vw,2.8rem)] font-bold leading-[1.12] tracking-[-0.045em] text-[#f5f9fd]">Sua próxima ideia começa aqui.</h2>
            <p className="mt-4 max-w-xl text-[1.05rem] leading-7 text-[#c8d7e0]">Um guia prático para escolher, testar e desenvolver oportunidades de negócio com inteligência artificial.</p>
          </div>
          <div className="flex flex-col gap-3 border-t border-[#385363] pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <PriceBlock label="O ebook completo" note="Pagamento único · PDF" />
            <PurchaseAction enabled={enabled} compact />
            <p className="text-center text-[0.82rem] leading-5 text-[#a6b8c5]">{enabled ? "Checkout da Kiwify" : "Venda aguardando liberação"}</p>
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 py-14 pb-32 md:py-20" aria-labelledby="faq-title">
        <div className={`${wrap} max-w-[790px]`}>
          <h2 id="faq-title" className="mb-6 text-[clamp(1.7rem,4vw,2.8rem)] font-bold leading-[1.12] tracking-[-0.045em] text-[#f5f9fd]">Perguntas frequentes</h2>
          {faq.map(([question, answer]) => (
            <details key={question} className="group border-b border-[#263a47] py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[1.02rem] font-semibold text-[#f2f9fc] marker:content-none [&::-webkit-details-marker]:hidden">
                <span>{question}</span>
                <span className="text-[1.5rem] leading-none text-[#29d6ee] group-open:hidden" aria-hidden="true">+</span>
                <span className="hidden text-[1.5rem] leading-none text-[#29d6ee] group-open:inline" aria-hidden="true">−</span>
              </summary>
              <p className="mb-3 mt-1 leading-7 text-[#b2c3cf]">
                {question === "Como vou receber o ebook?" && enabled ? "Após a confirmação do pagamento, você receberá as instruções por e-mail para resgatar e baixar o ebook." : answer}{" "}
                {question.includes("reembolso") && <Link href="/refund-policy" className="text-[#8feaf7] underline">Ver política de reembolso.</Link>}
              </p>
            </details>
          ))}
          <p className="mt-6 text-[0.83rem] leading-6 text-[#94aab7]">Conteúdo educacional. Não há promessa de renda, vendas ou retorno financeiro. Os resultados variam de acordo com a execução, experiência e condições de mercado.</p>
        </div>
      </section>
    </article>
  );
}
