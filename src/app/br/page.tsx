import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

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

function PurchaseAction({ enabled, compact = false }: { enabled: boolean; compact?: boolean }) {
  if (enabled) {
    return (
      <a className={styles.primary} href={CHECKOUT_URL}>
        {compact ? "Comprar por R$ 24,99" : "Quero meu ebook"} <span aria-hidden="true">→</span>
      </a>
    );
  }
  return <span className={styles.pending}>Vendas em preparação</span>;
}

export default function BrazilianEbookPage() {
  // Enable only after the Kiwify producer account and protected delivery have
  // both been validated. Checkout never points to an unverified destination.
  const enabled = process.env.RANKCORE_EBOOK_BR_SALES_ENABLED === "true";

  return (
    <article className={styles.page} lang="pt-BR">
      <section className={styles.hero} aria-labelledby="ebook-title">
        <div className={styles.wrap + " " + styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Ebook em português · Edição 2027</p>
            <h1 id="ebook-title"><span>100 maneiras</span> de ganhar dinheiro com IA</h1>
            <p className={styles.lead}>Da primeira ideia ao primeiro cliente. Aprenda a transformar inteligência artificial em serviços, produtos digitais e oportunidades reais de negócio.</p>
            <ul className={styles.heroList}>
              <li>100 ideias práticas para diferentes níveis de experiência</li>
              <li>100 prompts adaptáveis para começar a executar</li>
              <li>Preços ilustrativos e estratégias para conquistar clientes</li>
            </ul>
            <div className={styles.heroActions}>
              <div className={styles.price}>
                <span>Preço de lançamento</span>
                <strong>R$ 24,99</strong>
                <small>Pagamento único</small>
              </div>
              <PurchaseAction enabled={enabled} />
            </div>
            <p className={styles.micro}>{enabled ? "Pagamento processado pela Kiwify. Produto digital em PDF." : "O checkout será liberado assim que a configuração de venda e entrega estiver concluída."}</p>
            <a href="#amostra" className={styles.textLink}>Veja uma amostra do ebook <span aria-hidden="true">↓</span></a>
          </div>
          <div className={styles.visual}>
            <div className={styles.bookFrame}>
              <Image src={COVER} alt="Capa do ebook 100 Maneiras de Ganhar Dinheiro com IA, edição 2027, com logo da RankCore AI" width={716} height={1034} sizes="(max-width: 767px) 70vw, 340px" priority />
            </div>
            <p className={styles.bookCaption}>Livro digital · 74 páginas · RankCore AI</p>
          </div>
        </div>
      </section>

      <div className={styles.stats} aria-label="Conteúdo do ebook">
        <div className={styles.wrap + " " + styles.statsGrid}>
          <div><strong>100</strong><span>ideias de negócio</span></div>
          <div><strong>100</strong><span>prompts práticos</span></div>
          <div><strong>74</strong><span>páginas em português</span></div>
          <div><strong>10</strong><span>áreas de atuação</span></div>
        </div>
      </div>

      <section className={styles.section} id="conteudo">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Conhecimento aplicado</p>
            <h2>Encontre uma oportunidade que combina com você.</h2>
            <p>O ebook organiza 100 ideias em dez capítulos. Cada ideia explica para quem vender, o que entregar, como executar, quanto cobrar como referência e como abordar clientes.</p>
          </div>
          <div className={styles.topicGrid}>
            {topics.map(([title, description], index) => (
              <div className={styles.topic} key={title}>
                <span className={styles.topicNumber}>{String(index + 1).padStart(2, "0")}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.sampleSection} id="amostra" aria-labelledby="sample-title">
        <div className={styles.wrap + " " + styles.sampleGrid}>
          <div className={styles.sampleImage}>
            <Image src={SAMPLE} alt="Amostra interna do ebook — ideias de posts para redes sociais e roteiros para Reels e Shorts" width={716} height={1034} sizes="(max-width: 767px) 88vw, 410px" />
          </div>
          <div>
            <p className={styles.kicker}>Veja por dentro</p>
            <h2 id="sample-title">Menos teoria. Mais aplicação.</h2>
            <p className={styles.sectionText}>Não é apenas uma lista de ideias. Cada oportunidade traz um pequeno roteiro de execução, um modelo de prompt e uma sugestão de como encontrar o seu primeiro cliente.</p>
            <div className={styles.steps}>
              <div><span>01</span><div><h3>Escolha uma ideia</h3><p>Identifique um problema que você consegue resolver.</p></div></div>
              <div><span>02</span><div><h3>Crie uma demonstração</h3><p>Use os prompts e revise os resultados antes de oferecer o serviço.</p></div></div>
              <div><span>03</span><div><h3>Teste sua oferta</h3><p>Converse com potenciais clientes e ajuste seu preço e escopo.</p></div></div>
            </div>
            <a className={styles.textLink} href={SAMPLE} target="_blank" rel="noopener noreferrer">Abrir amostra em tamanho maior <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="bonus-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Incluído no ebook</p>
            <h2 id="bonus-title">Um plano para sair do papel.</h2>
          </div>
          <div className={styles.bonusGrid}>
            <div className={styles.bonus}><span>24h</span><h3>Primeiro dia</h3><p>Um roteiro de validação da oferta para suas primeiras 24 horas.</p></div>
            <div className={styles.bonus}><span>30d</span><h3>Plano de 30 dias</h3><p>Organize pesquisa, entrega, revisão e crescimento sustentável.</p></div>
            <div className={styles.bonus}><span>+</span><h3>Modelos de venda</h3><p>Abordagem, proposta, entrega e checklist de qualidade.</p></div>
          </div>
        </div>
      </section>

      <section className={styles.offerSection} id="comprar" aria-labelledby="offer-title">
        <div className={styles.wrap + " " + styles.offer}>
          <div>
            <p className={styles.kicker}>RankCore AI · Edição brasileira</p>
            <h2 id="offer-title">Sua próxima ideia começa aqui.</h2>
            <p>Um guia prático para escolher, testar e desenvolver oportunidades de negócio com inteligência artificial.</p>
          </div>
          <div className={styles.offerPurchase}>
            <div className={styles.price}><span>O ebook completo</span><strong>R$ 24,99</strong><small>Pagamento único · PDF</small></div>
            <PurchaseAction enabled={enabled} compact />
            <p className={styles.micro}>{enabled ? "Checkout da Kiwify" : "Venda aguardando liberação"}</p>
          </div>
        </div>
      </section>

      <section className={styles.section + " " + styles.faqSection} aria-labelledby="faq-title">
        <div className={styles.wrap + " " + styles.faqWrap}>
          <h2 id="faq-title">Perguntas frequentes</h2>
          {faq.map(([question, answer]) => (
            <details key={question} className={styles.faq}>
              <summary>{question}</summary>
              <p>{question === "Como vou receber o ebook?" && enabled ? "Após a confirmação do pagamento, você receberá as instruções por e-mail para resgatar e baixar o ebook." : answer} {question.includes("reembolso") && <Link href="/refund-policy">Ver política de reembolso.</Link>}</p>
            </details>
          ))}
          <p className={styles.legal}>Conteúdo educacional. Não há promessa de renda, vendas ou retorno financeiro. Os resultados variam de acordo com a execução, experiência e condições de mercado.</p>
        </div>
      </section>
    </article>
  );
}
