export const pt = {
  meta: {
    htmlLang: "pt-BR",
    cvFile: "JoaoMarcos_CV.pdf",
  },

  header: {
    home: "Início",
    about: "Sobre",
    skills: "Habilidades",
    projects: "Projetos",
    experience: "Experiência",
    contact: "Contato",
    openMenu: "Abrir menu",
    closeMenu: "Fechar menu",
    language: "Idioma",
    social: "Redes sociais",
    mainNav: "Principal",
    themeToLight: "Mudar para o tema claro",
    themeToDark: "Mudar para o tema escuro",
    palette: "Buscar e atalhos",
  },

  home: {
    greeting: "Olá, eu sou",
    name: "João Marcos",
    role: "Desenvolvedor Full Stack · IA Aplicada",
    description:
      "Levo ideias do protótipo à produção, criando produtos com <strong>IA</strong> que as pessoas usam e confiam.",
    ctaProjects: "Ver projetos",
    ctaCV: "Baixar currículo",
    facts: [
      { label: "Hoje", value: "QA Engineer na Lucy" },
      { label: "Estudando", value: "Pós Tech IA para Devs · FIAP" },
      { label: "Formação", value: "Ciência da Computação · PUC-SP" },
    ],
    scroll: "Role para explorar",
  },

  about: {
    title: "Sobre mim",
    bio1:
      "Sou <strong>João Marcos Ribeirete Garbelini</strong>, desenvolvedor full stack focado em levar produtos com IA do protótipo à produção. Comecei na qualidade de software, e por isso construo pensando em como as coisas podem quebrar antes que quebrem.",
    bio2:
      "Trabalho principalmente com <strong>React, React Native, Node.js e Python</strong>. Nos projetos mais recentes integro <strong>LLMs, RAG e agentes</strong> em produtos de voz, finanças, saúde e fitness, sempre com testes automatizados (<strong>Playwright, Cypress e Percy</strong>) garantindo que tudo continue funcionando.",
    stats: { years: "anos de XP", projects: "missões (projetos)", tech: "tecnologias" },
    clock: {
      label: "Hora local",
      zone: "GMT−3",
      periods: { night: "Madrugada por aqui", morning: "Manhã por aqui", afternoon: "Tarde por aqui", evening: "Noite por aqui" },
    },
    // {name} is replaced with the character's name
    playSound: "Invocar {name}",
    // on-screen text of the character effects (the Lightning McQueen catchphrase)
    effects: { kachow: "KA-CHOW!" },
    listeningLabel: "Ouvindo agora no",
    location: "São Paulo, SP",
    // the section is laid out as an RPG player sheet
    sheet: {
      kicker: "Ficha do jogador",
      player: "Jogador 1",
      level: "Nível",
      levelShort: "Nv",
      // {n}: days until the next level (one level per year of experience)
      nextLevel: "próximo em {n} dias",
      levelRule: "+1 por ano de experiência",
      online: "Online",
      classLabel: "Classe",
      className: "Full Stack · IA Aplicada",
      originLabel: "Origem",
      origin: "Qualidade de software",
      guildLabel: "Guilda atual",
      journey: "Evolução de classe",
      journeyNow: "atual",
      journeyNext: "em treino",
      attrs: "Atributos",
      attrNames: { qa: "QA & Testes", frontend: "Front-end", ai: "IA & Agentes", backend: "Back-end", mobile: "Mobile" },
      attrsNote: "Autoavaliação. Os projetos mostram na prática.",
      lore: "História",
      perks: "Passivas",
      perkList: [
        { name: "Musculação", bonus: "+10 disciplina" },
        { name: "Futebol", bonus: "+10 trabalho em equipe" },
        { name: "Games", bonus: "+10 curiosidade" },
        { name: "Ficção científica", bonus: "+10 imaginação" },
        { name: "Animação", bonus: "+10 criatividade" },
        { name: "Dinossauros", bonus: "+10 hiperfoco" },
      ],
      perksNote: "É de lá que sai boa parte das ideias que viram projeto.",
      summons: "Invocações",
      summonsHint: "Clique para invocar: cada um toca seu som e atravessa a tela.",
      equipped: "Item equipado",
      soundtrack: "Trilha sonora",
      outfit: "Visual",
      outfits: { social: "Social", casual: "Casual" },
      outfitAlt: {
        social: "João Marcos de camisa social preta e braços cruzados",
        casual: "João Marcos de camiseta clara, ao ar livre perto de um lago",
      },
      you: "Sua jornada",
      // {n} of {total}
      youProgress: "{n} de {total} conquistas",
      youCta: "Ver conquistas",
    },
  },

  skills: {
    title: "Habilidades",
    subtitle: "O que uso no dia a dia, do protótipo ao teste automatizado.",
    // the bug-hunt version of the subtitle ({bug} becomes a glitched word)
    subtitleBug: "O que uso no dia a dia, do protótipo ao {bug}.",
    coreTech: "Tecnologia principal",
    count: "{n} tecnologias",
    play: {
      tracks: "Trilhas da teia",
      gesture: "Dedilhe os fios, puxe os nós ou clique no vazio pra lançar teia.",
      piano: "Piano da teia: clique ou arraste nas teclas, ou use A a K no teclado",
      octaveLabel: "Oitava",
      octaveNow: "Oitava {name}",
      octaveDown: "Descer uma oitava (Z)",
      octaveUp: "Subir uma oitava (X)",
      pause: "Pausar a trilha",
      resume: "Continuar a trilha",
      reset: "Tecer de novo",
      shot: "VAI TEIA!!",
      soundLabel: "Som da teia",
      touchHint: "Toque nos nós ou passe o dedo de lado pelos fios.",
      erasLabel: "Tema e lança-teia de cada era",
      playEra: "Tocar o tema e o lança-teia de {name}",
      stopEra: "Parar o tema de {name}",
      resumeEra: "Continuar o tema de {name}",
      notes: ["Dó", "Dó♯", "Ré", "Ré♯", "Mi", "Fá", "Fá♯", "Sol", "Sol♯", "Lá", "Lá♯", "Si"],
    },
    categories: {
      ai: { label: "IA & Agentes", description: "LLMs, RAG, agentes e integração com ferramentas." },
      qa: {
        label: "Qualidade & Testes",
        description: "Automação, regressão visual e avaliação de IA.",
        // shown automatically when no skill in src/data/skills.js has evals: true
        descriptionNoEvals: "Automação de testes, regressão visual e qualidade de API.",
      },
      frontend: { label: "Front-end", description: "Interfaces web, mobile e desktop, responsivas e rápidas." },
      backend: { label: "Back-end", description: "APIs, regras de negócio e bancos de dados." },
      tools: { label: "Ferramentas", description: "Versionamento, containers, design e dados." },
    },
  },

  projects: {
    title: "Projetos",
    subtitle: "Ideias que saíram do protótipo e viraram produto. Abra um projeto para ver o case.",
    filters: { all: "Todos", ai: "IA & Agentes", web: "Web & Desktop", mobile: "Mobile" },
    showAll: "Mostrar todos",
    showLess: "Mostrar menos",
    open: "Ver case",
    close: "Fechar",
    prev: "Projeto anterior",
    next: "Próximo projeto",
    counter: "{n} de {total}",
    github: "Repositório",
    video: "Vídeo",
    cover: "Capa",
    team: "Equipe",
    solo: "Projeto individual",
    stack: "Stack",
    overview: "Visão geral",
    highlights: "Destaques",
    quality: "Qualidade",
    year: "Ano",
    context: "Contexto",
    role: "Função",
    footer: "Curtiu o projeto?",
    footerLink: "Vamos conversar.",

    items: {
      relampago: {
        title: "Relâmpago",
        context: "Assistente de voz · IA",
        role: "Full Stack & IA",
        shortDesc: "Você fala a rotina, ele organiza o Google Agenda e responde em voz.",
        longDesc:
          "Assistente de voz pessoal. Você fala o que precisa, ele escolhe a agenda certa no <strong>Google Agenda</strong>, cria ou ajusta o evento e responde falando.<br/><br/>A interface é um cockpit: fundo preto, vermelho de corrida e um núcleo de áudio no centro. Toque no núcleo (ou na barra de espaço), fale, e ele envia sozinho depois de um segundo de silêncio.",
        fullDetails:
          "<h3>Fluxo</h3><ul><li><strong>Voz para texto:</strong> transcrição com <em>gpt-4o-mini-transcribe</em>.</li><li><strong>Decisão:</strong> o agente escolhe a agenda (Treinos, Reuniões, Trabalho, Estudos, Dieta) e a ação; se nenhuma serve, cria uma nova.</li><li><strong>Texto para voz:</strong> resposta falada com <em>gpt-4o-mini-tts</em>.</li></ul><h3>Decisões de produto</h3><ul><li>Grava mesmo com conflito de horário e avisa o que ficou junto.</li><li>Apagar evento é imediato; apagar uma agenda inteira pede confirmação.</li><li>Tocar de novo enquanto ele fala interrompe o áudio.</li></ul>",
      },
      nublar: {
        title: "Nublar Finance",
        context: "App desktop · Finanças",
        role: "Full Stack",
        shortDesc: "Dashboard pessoal da vida financeira, com a API como fonte da verdade.",
        longDesc:
          "O Nublar reúne a vida financeira num só lugar, simples e visual: quanto se tem, quanto entra, quanto sai, o que já está comprometido nos próximos meses e como o patrimônio evolui.<br/><br/>Começa como <strong>app desktop</strong> para uso pessoal, com a <strong>API como fonte da verdade</strong> do dinheiro, pronta para ganhar versão mobile e receber dados de fora sem perder o histórico.",
        fullDetails:
          "<h3>O que ele cobre</h3><ul><li><strong>Fluxo:</strong> receitas, despesas, transferências e categorias.</li><li><strong>Compromissos:</strong> cartões, faturas, parcelamentos, assinaturas e contas a vencer.</li><li><strong>Patrimônio:</strong> contas, renda fixa, ações, FIIs, ETFs, cripto e dívidas.</li><li><strong>Planejamento:</strong> metas, orçamentos, calendário e projeção do mês.</li></ul><h3>Consistência financeira</h3><ul><li>Transferência entre contas próprias não é gasto nem ganho: o patrimônio continua o mesmo.</li><li>Compra parcelada vira as parcelas futuras, para a projeção não esquecer o que já foi assumido.</li></ul><h3>Arquitetura</h3><ul><li><strong>Monorepo Turborepo + pnpm</strong> com <em>apps/desktop</em> (Electron, React, Vite, Tailwind, Recharts) e <em>apps/api</em> (Prisma + PostgreSQL).</li></ul>",
      },
      ironsynk: {
        title: "IronSynk",
        context: "App mobile · Fitness",
        role: "Full Stack Mobile",
        shortDesc: "Treino, nutrição, social e gamificação RPG num app só.",
        longDesc:
          "App mobile (iOS e Android) para quem treina com base em ciência: sobrecarga progressiva, RIR/RPE e controle de volume, junto com nutrição, rede social e <strong>gamificação estilo RPG</strong>.<br/><br/>A filosofia é ser completo por dentro e minimalista por fora, com identidade escura, moderna e jovem.",
        fullDetails:
          "<h3>Arquitetura</h3><ul><li><strong>Monorepo:</strong> <em>apps/mobile</em> (Expo), <em>apps/api</em> (Fastify) e <em>packages/shared</em> com tipos e schemas Zod compartilhados.</li><li><strong>Dados:</strong> Prisma sobre Postgres no Supabase, com Auth e Storage do próprio Supabase.</li><li><strong>Cache:</strong> Upstash Redis.</li></ul><h3>Mobile</h3><ul><li>Expo + TypeScript, NativeWind para estilo, Zustand para estado global e TanStack Query para dados do servidor.</li></ul><h3>Público</h3><ul><li>Atletas, público geral e personal trainers rodando a consultoria dentro do app.</li></ul>",
      },
      medprotocol: {
        title: "MedProtocol AI",
        meta: "Saúde · IA",
        context: "Tech Challenge FIAP · Fase 3",
        role: "Engenheiro de IA",
        shortDesc: "Assistente de protocolos hospitalares com LLM ajustada, RAG e LangGraph.",
        longDesc:
          "Assistente educacional para consulta de protocolos hospitalares simulados de acompanhamento de <strong>diabetes tipo 2</strong>. Combina um LLM com <strong>fine-tuning (LoRA/QLoRA)</strong>, recuperação de documentos com citação de fonte, dados estruturados em SQLite e um fluxo explícito com validação humana em <strong>LangGraph</strong>.<br/><br/>Protótipo educacional com dados 100% sintéticos: não diagnostica, não prescreve.",
        fullDetails:
          "<h3>Arquitetura</h3><ul><li><strong>Fluxo:</strong> Interface → LangGraph → RAG + SQLite → LLM ajustada → validação → resposta com fontes e logs.</li><li><strong>RAG:</strong> LangChain com embeddings <em>multilingual-e5-small</em> rodando local.</li><li><strong>Auditoria:</strong> toda recomendação passa por revisão humana e gera log.</li></ul><h3>Engenharia</h3><ul><li>Python 3.11, pacote instalável, testes com pytest desde a etapa zero.</li><li>Dataset sintético validado por script, com schema e dataset card documentados.</li></ul>",
      },
      rotas: {
        title: "Rotas Médicas",
        // numbers quoted from the case text below (the modal shows them as a strip)
        stats: [
          { value: "14", label: "unidades de saúde" },
          { value: "3", label: "veículos, no máximo" },
          { value: "90 kg", label: "de capacidade" },
          { value: "70 km", label: "de autonomia" },
        ],
        meta: "Saúde · Otimização com IA",
        context: "Tech Challenge FIAP · Fase 2",
        role: "Engenheiro de IA",
        shortDesc: "Rotas de medicamentos (TSP/VRP) com algoritmo genético e GPT.",
        longDesc:
          "Otimização de rotas de entrega de medicamentos e insumos entre uma farmácia central e 14 unidades de saúde em São Paulo.<br/><br/>Partindo de um código-base de TSP, adaptei o problema para a realidade hospitalar: <strong>até 3 veículos, prioridade por unidade, capacidade de 90 kg e autonomia de 70 km</strong>. Um LLM gera instruções para motoristas, relatórios e responde perguntas sobre as rotas.",
        fullDetails:
          "<h3>Algoritmo genético</h3><ul><li><strong>Cromossomo:</strong> permutação das entregas, decodificada em rotas que saem e voltam à farmácia.</li><li><strong>Operadores:</strong> crossover OX, mutação e elitismo.</li><li><strong>Fitness:</strong> km (Haversine) + prioridade + penalidades de capacidade e autonomia.</li></ul><h3>Avaliação</h3><ul><li>Comparativo entre rota aleatória, vizinho mais próximo e GA em 3 experimentos.</li><li>Mapas em Matplotlib e Folium.</li></ul><h3>LLM</h3><ul><li>Instruções de entrega, relatório técnico e perguntas em linguagem natural sobre o resultado.</li></ul>",
      },
      heart: {
        title: "Risco Cardíaco",
        // numbers quoted from the case text below (the modal shows them as a strip)
        stats: [
          { value: "91,7%", label: "dos pacientes em risco encontrados" },
          { value: "0,885", label: "ROC-AUC" },
          { value: "5 / 60", label: "falsos negativos" },
          { value: "4", label: "classificadores comparados" },
        ],
        meta: "Saúde · Machine Learning",
        context: "Tech Challenge FIAP · Fase 1",
        role: "Engenheiro de ML",
        shortDesc: "Triagem de risco cardíaco com Machine Learning e explicabilidade SHAP.",
        longDesc:
          "Sistema de apoio à triagem que classifica pacientes em baixo ou alto risco de doença cardíaca a partir de dados clínicos tabulares.<br/><br/>Comparei 4 classificadores e otimizei o <strong>Random Forest</strong> para recall: no teste, o modelo encontrou <strong>91,7% dos pacientes em risco</strong> (ROC-AUC 0,885), com só 5 falsos negativos em 60 casos.",
        fullDetails:
          "<h3>Pipeline</h3><ul><li>EDA, pré-processamento sem vazamento de dados, correlação, treino, avaliação e explicabilidade.</li><li>Comparação: Random Forest, XGBoost, Regressão Logística e KNN no mesmo pipeline.</li></ul><h3>Trade-off</h3><ul><li>Threshold de 0,35 com busca de hiperparâmetros por recall: recall subiu de ~0,78 para 0,92.</li><li>Em triagem, um falso negativo custa muito mais do que um exame extra.</li></ul><h3>Explicabilidade</h3><ul><li>Feature importance e SHAP para mostrar ao profissional por que o modelo decidiu.</li></ul>",
      },
      tccFitness: {
        title: "TCC: AI Fitness System",
        context: "App mobile · IA",
        role: "Full Stack & IA",
        shortDesc: "Treino e dieta personalizados por um GPT-4o mini com fine-tuning.",
        longDesc:
          "Trabalho de Conclusão de Curso que explora LLMs na personalização de saúde. Um <strong>GPT-4o mini com fine-tuning supervisionado</strong> atua como treinador e nutricionista.<br/><br/>O usuário responde uma anamnese completa e a IA monta e ajusta treino e dieta respeitando restrições, lesões, nível e tempo disponível.",
        fullDetails:
          "<h3>IA especializada</h3><ul><li><strong>Limitações do usuário:</strong> o modelo considera lesões, experiência e tempo para gerar planos seguros.</li><li><strong>Fine-tuning:</strong> mais precisão em macros e volume de treino, menos alucinação.</li></ul><h3>Arquitetura</h3><ul><li><strong>Back-end (Python/FastAPI):</strong> assíncrono, Clean Architecture, Repository Pattern e injeção de dependência.</li><li><strong>Front-end (React Native):</strong> MVVM, lógica de apresentação fora da UI.</li></ul><h3>App</h3><ul><li>Execução do treino em tempo real com registro de cargas e progressão.</li><li>Dieta com refeições calculadas para o objetivo atual.</li></ul>",
      },
      todoList: {
        title: "To-Do List App",
        context: "App Android",
        role: "Desenvolvedor Android",
        shortDesc: "App de produtividade nativo com 5 telas e navegação por Intents.",
        longDesc:
          "App Android nativo em <strong>Java</strong>, construído sobre múltiplas Activities e navegação por Intents explícitas.<br/><br/>Fluxo completo de criar, ver e gerenciar tarefas, com validação em tempo real e feedback imediato.",
        fullDetails:
          "<h3>Telas</h3><ul><li><strong>Dashboard:</strong> navegação central com cards e ícones.</li><li><strong>Cadastro:</strong> formulário validado com data de vencimento.</li><li><strong>Listagem:</strong> RecyclerView otimizado.</li><li><strong>Detalhes:</strong> visão expandida com opção de concluir.</li><li><strong>Ajustes:</strong> notificações e tema.</li></ul>",
      },
      ultrafit: {
        title: "UltraFit Gym",
        context: "Sistema web",
        role: "Full Stack (equipe)",
        shortDesc: "Gestão de alunos, treinos e avaliações físicas para academias.",
        longDesc:
          "Plataforma web para substituir planilhas e fichas de papel em academias.<br/><br/>Centraliza alunos, prescrição de treinos e histórico de avaliações físicas, dando agilidade aos professores.",
        fullDetails:
          "<h3>Gestão</h3><ul><li><strong>Prescrição de treinos:</strong> montagem de fichas por grupo muscular com exercícios pré-cadastrados.</li><li><strong>Avaliações:</strong> histórico por aluno.</li></ul>",
      },
      marketplace: {
        title: "Marketplace",
        context: "Sistema web",
        role: "Back-end & Banco de dados",
        shortDesc: "E-commerce de periféricos com autenticação própria e controle de estoque.",
        longDesc:
          "Marketplace de compra e venda focado em <strong>integridade de dados e segurança</strong>.<br/><br/>Usuários criam conta, gerenciam anúncios e fazem compras simuladas, sobre um banco relacional que garante a consistência do estoque.",
        fullDetails:
          "<h3>Segurança</h3><ul><li><strong>Senhas:</strong> hash com salt (Bcrypt).</li><li><strong>Rotas protegidas:</strong> middleware de autenticação para criar e editar anúncios.</li></ul><h3>Dados (MySQL)</h3><ul><li>Relacionamentos entre usuários, produtos e pedidos (1:N e N:N).</li><li>Estoque debitado só quando o pedido é confirmado.</li></ul><h3>Produto</h3><ul><li>CRUD de anúncios com upload de imagens e carrinho persistido na sessão.</li></ul>",
      },
      ligamaster: {
        title: "Ligamaster",
        context: "Sistema web",
        role: "Full Stack",
        shortDesc: "Organização de campeonatos entre amigos: times, jogos e tabelas.",
        longDesc:
          "Sistema web para criar e administrar campeonatos com <strong>times, jogos e tabelas</strong>.<br/><br/>Cadastro de participantes, registro de resultados e classificação calculada automaticamente.",
        fullDetails:
          "<h3>Campeonatos</h3><ul><li>Criação de torneios, cadastro de times e registro de partidas.</li><li>Tabela de classificação gerada a partir dos resultados.</li></ul>",
      },
      flashcards: {
        title: "Flashcards",
        context: "Desktop & mobile",
        role: "Desenvolvedor",
        shortDesc: "App de estudo com flashcards, em versão desktop e mobile.",
        longDesc:
          "App para criar e revisar <strong>flashcards</strong>, em duas versões: <strong>desktop</strong>, com Electron empacotando uma aplicação web, e <strong>mobile</strong>, em React Native.",
        fullDetails:
          "<h3>Funcionalidades</h3><ul><li>Criação de cartões com pergunta e resposta.</li><li>Organização por decks e modo de revisão.</li></ul>",
      },
    },
  },

  experience: {
    title: "Experiência",
    subtitle: "Onde trabalhei e onde estudei.",
    workLabel: "Trabalho",
    educationLabel: "Formação",
    techLabel: "Tecnologias",
    projectsLink: "Ver projetos →",
    projectsLinkLabel: "Ver projetos de IA & Agentes",
    total: "{n}+ anos",
    more: "Ver detalhes",
    less: "Ver menos",
    github: {
      title: "Atividade no GitHub",
      total: "{n} contribuições no último ano",
      streak: "Sequência atual",
      longest: "Maior sequência",
      days: "{n} dias",
      day: "1 dia",
      repos: "Repositórios públicos",
      lastPush: "Último push",
      profile: "Ver perfil no GitHub",
      none: "Nenhuma contribuição em {d}",
      one: "1 contribuição em {d}",
      many: "{n} contribuições em {d}",
      less: "Menos",
      more: "Mais",
      updated: "Mapa atualizado em {d}",
    },
    work: [
      {
        role: "QA Engineer",
        company: "Lucy",
        period: "2025 · atual",
        current: true,
        details: [
          "Testes manuais e de regressão em web e mobile, validando cada entrega antes de ela chegar ao usuário.",
          "Automação E2E com Playwright: uma rotina noturna percorre as principais jornadas da plataforma, cada uma com uma conta criada só para o teste e limpeza automática no fim, e o resultado chega no Slack todo dia.",
          "Testes de API para validar as regras de negócio por trás das telas.",
          "Testes de carga: criei um bot no Slack que dispara desdobramentos do Key Visual em paralelo e acompanha a fila (Kafka), a escala dos pods (KEDA) e a saúde do banco.",
          "Tarefas de dev quando o problema pede código: no login com Apple, corrigi o nome vazio no cadastro e a desconexão da conta, ajustando o fluxo ao que a Apple exige para aprovar o app.",
        ],
        description:
          "Cuido da qualidade da plataforma Lucy de ponta a ponta: testes manuais, automação E2E, testes de API e de carga. Quando o problema pede código, também atuo como dev, sempre com foco em confiabilidade e na experiência do usuário.",
      },
      {
        role: "Analista de Testes Jr",
        company: "Virtual Town",
        period: "2023 · 2025",
        description:
          "Execução e gestão do ciclo de testes no Jira. Criei um painel em HTML, CSS e JavaScript que automatizou tarefas recorrentes do time.",
        chips: ["JavaScript", "HTML", "CSS", "Jira"],
        details: [
          "Execução e gestão do ciclo de vida de testes no Jira.",
          "Criação de um painel em HTML, CSS, JavaScript e Express que automatizou tarefas recorrentes do time.",
        ],
      },
      {
        role: "Estagiário Unity",
        company: "VRGlass",
        period: "2022 · 2023",
        details: [
          "Suporte ao desenvolvimento de jogos: detecção e correção de erros.",
          "Melhorias de processo para estabilidade e desempenho dos sistemas.",
        ],
        description:
          "Suporte ao desenvolvimento de jogos: detecção e correção de erros e melhorias de processo para estabilidade e qualidade da experiência.",
      },
    ],
    education: [
      {
        role: "Pós Tech IA para Devs",
        company: "FIAP",
        period: "2026 · cursando",
        current: true,
        description:
          "Machine Learning, LLMs, fine-tuning, RAG e agentes, aplicados nos Tech Challenges de saúde: risco cardíaco, rotas médicas e protocolos hospitalares.",
        chips: ["Python", "LLMs", "RAG", "Agentes"],
        details: [
          "Fase 1, Risco Cardíaco: Random Forest otimizado para recall (91,7% e ROC-AUC 0,885 no teste).",
          "Fase 2, Rotas Médicas: algoritmo genético para entregas de medicamentos, com um LLM que escreve as instruções.",
          "Fase 3, MedProtocol AI: LLM ajustada (LoRA/QLoRA), RAG com fontes e validação humana em LangGraph.",
        ],
        filterLink: "ai",
      },
      {
        role: "Ciência da Computação",
        company: "PUC-SP",
        period: "2022 · 2025",
        details: [
          "TCC: AI Fitness System, app de treino e dieta personalizados por um GPT-4o mini com fine-tuning (React Native, FastAPI, OpenAI, MySQL).",
        ],
        description:
          "Bacharelado com base em algoritmos, engenharia de software, IA e sistemas. TCC: app fitness com fine-tuning do GPT-4o mini.",
      },
    ],
  },

  contact: {
    title: "Vamos conversar",
    subtitle: "Vaga, projeto ou ideia: me manda uma mensagem e eu respondo.",
    emailLabel: "Email",
    copy: "Copiar",
    copyLabel: "Copiar email",
    copied: "Copiado!",
    downloadCV: "Baixar currículo",
    availability: {
      label: "Disponibilidade",
      reply: "Respondo em até 48h",
      location: "Remoto, híbrido ou presencial em São Paulo",
      contract: "CLT ou PJ",
      timezone: "Fuso: São Paulo (UTC−3)",
    },
    form: {
      name: "Nome",
      email: "Email",
      message: "Mensagem",
      namePlaceholder: "Como posso te chamar?",
      emailPlaceholder: "voce@email.com",
      messagePlaceholder: "Conte um pouco sobre a vaga ou o projeto",
      sendButton: "Enviar mensagem",
      sending: "Enviando...",
      successMessage: "Mensagem enviada! Respondo em até 48h.",
      errorMessage: "Não consegui enviar. Tente de novo ou me escreva direto no email acima.",
      errors: {
        name: "Informe seu nome",
        email: "Informe um email válido",
        message: "Escreva uma mensagem",
      },
    },
  },

  palette: {
    label: "Paleta de comandos",
    placeholder: "Busque uma seção, um projeto ou uma ação…",
    empty: "Nada encontrado.",
    groups: { navigate: "Navegar", projects: "Projetos", actions: "Ações", links: "Perfis" },
    language: "Switch to English",
    downloadCV: "Baixar currículo",
    copyEmail: "Copiar email",
    copied: "Copiado!",
    achievements: "Conquistas e caça aos bugs",
    recruiterOn: "Ativar modo recrutador",
    recruiterOff: "Sair do modo recrutador",
    hints: { move: "navegar", select: "abrir", toggle: "abrir/fechar" },
  },

  // the opt-in bug hunt, XP and achievements (src/game)
  game: {
    levels: ["Estagiário", "QA Jr", "QA Pleno", "QA Sênior", "Tech Lead"],
    xp: "XP",
    // {found} / {total}
    hud: "Caça aos bugs: {found} de {total} corrigidos. Abrir conquistas",
    offer: {
      kicker: "Aviso de QA",
      title: "Tem 10 bugs neste site",
      body: "Plantados de propósito: eu sou QA. Ache e corrija todos pra subir de nível. Nada quebra de verdade.",
      already: "Você já desbloqueou {n} conquistas sem perceber.",
      accept: "Caçar bugs",
      later: "Agora não",
      label: "Convite para a caça aos bugs",
    },
    toast: {
      achievement: "Conquista desbloqueada",
      level: "Subiu de nível",
      squash: "Bug corrigido",
      hunt: "Caça aberta!",
      huntBody: "10 bugs escondidos pelo site. Clique neles pra corrigir.",
      hint: "Dica liberada",
      // by hint level (1, 2)
      hints: ["Pistas novas no painel de bugs.", "Agora o painel mostra onde cada bug está."],
    },
    panel: {
      title: "Conquistas",
      close: "Fechar",
      // {n} XP left to reach {level}
      xpTo: "{n} XP para {level}",
      maxLevel: "Nível máximo. Contratado?",
      achievementsCount: "{n} de {total} conquistas",
      bugsCount: "{n} de {total} bugs",
      bugsTitle: "Caça aos bugs",
      achievementsTitle: "Conquistas",
      start: "Começar caça",
      pause: "Pausar caça",
      huntOff: "Os bugs só aparecem com a caça ligada. Nada quebra de verdade.",
      huntOn: "Caça ligada: clique nos bugs pra corrigir.",
      huntDone: "Todos os bugs corrigidos. Valeu pelo QA!",
      where: "Em: {section}",
      wanders: "Anda pela tela de vez em quando",
      go: "Ir",
      goLabel: "Ir para {section}",
      show: "Mostrar",
      showLabel: "Mostrar onde está o bug em {section}",
      call: "Chamar",
      callLabel: "Fazer a joaninha aparecer agora",
      hintsNote: "Travou? Com o tempo aparecem pistas aqui.",
      hintsOn: "Pistas liberadas.",
      fixed: "Corrigido",
      secret: "Conquista secreta",
      reset: "Zerar progresso",
      resetConfirm: "Clique de novo para zerar",
    },
    // a clue per bug, shown once the visitor has been stuck for a while
    clues: {
      logo: "Tem algo torto lá no topo da página.",
      typo: "Leia o título com calma: tem letra trocada.",
      clock: "Esse relógio marca uma hora que não existe.",
      nan: "Um dos números da ficha não é número.",
      undefined: "O subtítulo termina de um jeito estranho.",
      flip: "Uma das capas está de cabeça pra baixo.",
      dot: "Um ponto escapou da linha do tempo.",
      lorem: "Texto de exemplo esquecido no formulário. Clique no campo.",
      year: "Confira o ano lá no rodapé.",
      crawler: "Passa pela parte de baixo da tela de vez em quando. Fique de olho.",
    },
    // the secret achievement's hints (levels 1-3)
    secretHints: [
      "Dica: um código clássico de videogame funciona em qualquer lugar da página.",
      "Dica: começa com ↑ ↑ ↓ ↓ no teclado.",
      "Dica: ↑ ↑ ↓ ↓ ← → ← → B A",
    ],
    // when every bug is fixed: a control-room terminal comes back online
    finale: {
      label: "Todos os bugs corrigidos",
      title: "sala de controle",
      run: "npm run test:site",
      passed: "{n} testes passando ({time})",
      reboot: "religando os sistemas do site…",
      systems: ["cercas elétricas", "portões", "relógio", "contador de missões", "formulário de contato"],
      on: "ON",
      online: "TODOS OS SISTEMAS ONLINE",
      level: "Nível",
      xp: "XP",
      close: "Fechar",
      panel: "Ver conquistas",
      secret: "psst… ainda existe uma conquista secreta.",
    },
    bugLabel: "Bug: {title}. Corrigir",
    bugs: {
      logo: "Logo torto",
      typo: "Erro de digitação",
      clock: "Hora impossível",
      nan: "Número quebrado",
      undefined: "Texto undefined",
      flip: "Capa de cabeça pra baixo",
      dot: "Ponto fora da linha",
      lorem: "Lorem ipsum esquecido",
      year: "Ano de 1970",
      crawler: "Um bug de verdade",
    },
    achievements: {
      explorer: { title: "Explorador", desc: "Passou por todas as seções." },
      summoner: { title: "Invocador", desc: "Invocou os {n} personagens." },
      stylist: { title: "Troca de visual", desc: "Trocou o visual na ficha do jogador." },
      composer: { title: "Compositor", desc: "Tocou 20 notas na teia." },
      maestro: { title: "Maestro", desc: "Ouviu um tema da teia até o fim." },
      curious: { title: "Curioso", desc: "Abriu 3 projetos." },
      marathon: { title: "Maratonista", desc: "Abriu todos os projetos." },
      reader: { title: "Leitor", desc: "Leu um case até o fim." },
      bilingual: { title: "Bilíngue", desc: "Trocou de idioma." },
      twoSides: { title: "Dois lados", desc: "Trocou de tema." },
      shortcut: { title: "Atalho", desc: "Abriu a busca pelo teclado." },
      messenger: { title: "Mensageiro", desc: "Mandou uma mensagem." },
      firstBug: { title: "Primeiro bug", desc: "Corrigiu o primeiro bug." },
      hunter: { title: "Caçador de bugs", desc: "Corrigiu os 10 bugs." },
      speedrun: { title: "Speedrun", desc: "Corrigiu os 10 bugs em menos de 3 minutos." },
      konami: { title: "Código secreto", desc: "↑ ↑ ↓ ↓ ← → ← → B A" },
    },
  },

  // a calm summary for recruiters (src/lib/recruiter.js)
  recruiter: {
    heroLink: "Recrutando? Veja o resumo em 10 segundos",
    title: "Resumo em 10 segundos",
    badge: "Modo recrutador",
    note: "Efeitos, sons e jogo desligados.",
    exit: "Sair do modo recrutador",
    roleLabel: "Perfil",
    stackLabel: "Stack principal",
    projectsLabel: "Projetos em destaque",
    availabilityLabel: "Disponibilidade",
    contactLabel: "Contato",
    openProject: "Abrir o case de {name}",
  },

  footer: {
    built: "Feito com React e Motion",
    top: "Voltar ao topo",
    seal: {
      label: "Selo de qualidade do site",
      tests: "{p}/{t} testes e2e passando",
      lighthouse: "Lighthouse (desktop)",
      mobile: "Celular",
      scores: {
        performance: "Performance",
        accessibility: "Acessibilidade",
        bestPractices: "Boas práticas",
        seo: "SEO",
      },
      load: "Esta visita carregou em {s} s",
      measured: "Medido no deploy · {d}",
    },
  },
};
