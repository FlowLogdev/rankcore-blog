import type { Locale } from "./locale";

const en = {
  description: "Answers from published posts on this blog.", close: "Close chat",
  greeting: "Hi, I’m the RankCore Assistant. Ask about a post on this blog or about technology, AI, cloud, DevOps, and programming. I’ll link to relevant posts when they exist and give you practical steps for other questions.",
  you: "You", incomplete: "I couldn't finish an answer just now. Please try again, or visit ",
  searching: "Looking through published posts…", error: "Something went wrong. Please try again, or visit ",
  question: "Question about this blog", placeholder: "Ask about a topic on this blog…",
  remaining: (count: number) => count < 0 ? `${-count} over limit` : `${count} left`,
  stop: "Stop", send: "Send", open: "Open RankCore Assistant", opened: "RankCore Assistant is open", ask: "Ask RankCore",
};

export const assistantMessages: Record<Locale, typeof en> = {
  en,
  es: {
    description: "Respuestas basadas en las publicaciones de este blog.", close: "Cerrar el chat",
    greeting: "Hola, soy el asistente de RankCore. Pregúntame sobre una publicación del blog o sobre tecnología, AI, cloud, DevOps y programación. Te enlazaré a publicaciones relevantes cuando existan y te daré pasos prácticos para otras preguntas.",
    you: "Tú", incomplete: "No pude completar la respuesta. Inténtalo de nuevo o visita ",
    searching: "Buscando en las publicaciones…", error: "Ocurrió un error. Inténtalo de nuevo o visita ",
    question: "Pregunta sobre este blog", placeholder: "Pregunta sobre un tema de este blog…",
    remaining: (count) => count < 0 ? `${-count} por encima del límite` : `${count} disponibles`,
    stop: "Detener", send: "Enviar", open: "Abrir el asistente de RankCore", opened: "El asistente de RankCore está abierto",
    ask: "Pregunta a RankCore",
  },
  pt: {
    description: "Respostas com base nas publicações deste blog.", close: "Fechar o chat",
    greeting: "Olá, sou o assistente da RankCore. Pergunte sobre uma publicação do blog ou sobre tecnologia, AI, cloud, DevOps e programação. Vou indicar publicações relevantes quando existirem e sugerir passos práticos para outras perguntas.",
    you: "Você", incomplete: "Não consegui concluir a resposta. Tente novamente ou visite ",
    searching: "Buscando nas publicações…", error: "Ocorreu um erro. Tente novamente ou visite ",
    question: "Pergunta sobre este blog", placeholder: "Pergunte sobre um tema deste blog…",
    remaining: (count) => count < 0 ? `${-count} acima do limite` : `${count} restantes`,
    stop: "Parar", send: "Enviar", open: "Abrir o assistente da RankCore", opened: "O assistente da RankCore está aberto",
    ask: "Pergunte à RankCore",
  },
};
