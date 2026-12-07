/** Guardado depois que a pessoa termina (ou pula) o tutorial. */
export const CHAVE_TUTORIAL = 'wolf-study.tutorial-visto'

/**
 * Versão do tour. Quando ele muda bastante, subir o número faz quem já tinha
 * visto a versão antiga ver a nova uma vez.
 */
export const VERSAO_DO_TUTORIAL = '4'

/** Abre o tutorial de novo (pelas Configurações). */
export const EVENTO_TUTORIAL = 'wolf-study:tutorial'

/** O passo do alto do menu muda conforme o que a pessoa escolheu ter lá. */
const CANTINHO = {
  gatinho: {
    alvo: '.tamagotchi, .mascote-cantinho, .layout-mascote-celular',
    titulo: 'Este é o seu gatinho',
    texto:
      'Ele fica feliz quando você entrega tudo em dia e chateado com atrasos e faltas. Os botões embaixo da tela dão comida, brincadeira e carinho.',
  },
  relogio: {
    alvo: '.relogio, .relogio-compacto',
    titulo: 'Relógio de estudo',
    texto:
      '25 minutos de foco e 5 de pausa; a cada 4 focos, uma pausa longa. Aperte o play: o tempo aparece até na aba do navegador.',
  },
  hoje: {
    alvo: '.hoje, .hoje-compacto',
    titulo: 'Hoje',
    texto:
      'A data e a próxima entrega, com quanto falta. Se alguma atrasar, ela aparece aqui em vermelho.',
  },
  lembrete: {
    alvo: '.lembrete, .lembrete-compacto',
    titulo: 'Lembrete',
    texto:
      'Escreva aqui o que não pode esquecer: até 5 bilhetes, cada um do tamanho do papel. Para jogar um fora, toque na lixeira. Tudo fica salvo sozinho.',
  },
}

/**
 * Os passos do tour: `alvo` é o que fica em destaque (sem alvo, o cartão
 * aparece no meio da tela). Passos cujo alvo não está na tela (no celular,
 * por exemplo) são pulados. As boas-vindas e o passo do alto do menu
 * dependem do que a pessoa escolheu ter lá (`cantinho`).
 */
export function passosDoTutorial(cantinho = 'gatinho') {
  const comGatinho = cantinho === 'gatinho'

  return [
    {
      titulo: 'Bem-vindo ao My Study!',
      texto: comGatinho
        ? 'Seu caderno do semestre: matérias, provas, faltas, notas e um gatinho que torce por você. Bora dar uma volta rápida?'
        : 'Seu caderno do semestre: matérias, provas, faltas, notas e tudo o que vence na semana. Bora dar uma volta rápida?',
      gatinho: true,
    },
    CANTINHO[cantinho] ?? CANTINHO.gatinho,
    {
      alvo: '.layout-links a[href$="adicionar-materia"]',
      titulo: 'Comece pelas matérias',
      texto:
        'Cadastre as matérias com a carga horária (é ela que conta o limite de faltas). Ou cole o atestado de matrícula do SIGAA: horários, sala e professor entram sozinhos.',
    },
    {
      alvo: '.layout-links a[href$="adicionar-materia"]',
      titulo: 'Fluxograma e formatura',
      texto:
        'Na mesma tela, cole o histórico do SIGAA para ver o fluxograma marcado, e monte o plano de formatura semestre por semestre (com verão ☀️, se quiser). Dá para ocultar os dois quando não estiver usando.',
    },
    {
      alvo: '.layout-links a[href$="agenda"]',
      titulo: 'Agenda',
      texto:
        'Lance provas, listas e trabalhos e veja por mês, semana, lista ou só as aulas. Antes de cada prova, o app monta um plano de revisão e mostra aqui, no calendário. Embaixo, o gráfico das entregas do semestre.',
    },
    {
      alvo: '.layout-links a[href$="post-it"]',
      titulo: 'Post it',
      texto:
        'Um mural por matéria: arraste entre A fazer, Concluídas e Não realizadas. O "!" pisca no que vence amanhã, hoje ou já atrasou.',
    },
    {
      alvo: '.layout-links a[href$="dashboard"]',
      titulo: 'Dashboard',
      texto:
        'O resumo do dia: faltas e notas, próxima prova, entregas da semana e o seu progresso. Clique num cartão para abrir os detalhes. Ali também fica a ✨ Retrospectiva do mês e do semestre, pronta para os stories.',
    },
    {
      alvo: '.layout-links a[href$="comunidade"]',
      titulo: 'Comunidade',
      texto:
        'Para trabalhos em grupo: crie um grupo e mande o código para a turma. A bolinha vermelha aqui avisa quando alguém mexeu nas suas tarefas ou respondeu um recado seu.',
    },
    {
      alvo: '.layout-links a[href$="comunidade"]',
      titulo: 'Dentro do grupo',
      texto:
        'Backlog com o projeto, as regras e o organograma; Quadro de post-its por sprint (suas tarefas com prazo entram na Agenda); e o Gantt, com relatório. No topo ficam os 📌 recados e a 🗓️ sua disponibilidade, que acha o melhor horário de reunião. Os líderes editam o Backlog, e o Gantt só se edita pelo computador.',
    },
    {
      alvo: '.semana',
      titulo: 'Esta semana',
      texto:
        'O que vence até domingo fica sempre à vista aqui. Clique num post-it para ir direto a ele.',
    },
    {
      alvo: '.layout-semestre',
      titulo: 'Semestre',
      texto:
        'Troque de semestre aqui. No fim, finalize cada matéria na página dela e lance a menção quando sair: as aprovadas entram no fluxograma.',
    },
    {
      alvo: '.layout-config',
      titulo: 'Configurações',
      texto: comGatinho
        ? 'Tema e modo escuro, tamanho do texto, o gatinho (ou um relógio de estudo, o cartão Hoje ou um lembrete), o plano de revisão e os avisos do navegador, a sincronização entre aparelhos e as cópias de segurança.'
        : 'Tema e modo escuro, tamanho do texto, o que fica no alto do menu (tem até um gatinho para cuidar), o plano de revisão e os avisos do navegador, a sincronização entre aparelhos e as cópias de segurança.',
    },
    {
      titulo: 'Tudo pronto!',
      texto:
        'Que tal começar cadastrando as matérias (ou colando o atestado do SIGAA)? Dá para rever este tour quando quiser, nas Configurações.',
      gatinho: true,
      final: true,
    },
  ]
}
